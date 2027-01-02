// The environments with a .hdr, and how strong they are, where they look at and the tone mapping
import { test, expect } from './editor.mjs';

const set = (page, values) => page.evaluate((values) => Object.assign(vik.app.document.scene_properties, values), values);
const choose = (page, name) => page.evaluate(async (name) => {
    vik.app.setEnvironment(`${name}.jpg`);
    await vik.app.settle();
}, name);

// Average color of the preview, and of each quarter from left to right
const look = (page) => page.evaluate(async () => {
    vik.app.preview.view.show_skybox = true; // most of what changes
    const canvas = await vik.app.capturePreview(64, false);
    const { data, width } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    const sums = [0, 0, 0, 0];
    data.forEach((value, i) => { if (i % 4 < 3) sums[Math.floor((i / 4) % width / width * 4)] += value; });
    const quarters = sums.map((sum) => sum / (data.length * 3 / 16));
    return { quarters, mean: quarters.reduce((a, b) => a + b) / 4 };
});
const isOther = (a, b) => Math.max(...a.quarters.map((value, i) => Math.abs(value - b.quarters[i]))) > 4;

test.describe('node materials', () => {
    test.beforeEach(({ renderer }) => test.skip(renderer !== 'three-nodes'));

    test('the .hdr is loaded only when it is chosen, and once', async ({ editor, page }) => {
        const loaded = [];
        page.on('request', (request) => request.url().endsWith('.hdr') && loaded.push(request.url().split('/').pop()));
        await editor.open('wood.json');
        expect(loaded).toEqual([]);
        for (const name of ['studio', 'cloudy', 'studio']) await choose(page, name);
        expect(loaded).toEqual(['studio.hdr']);
    });

    test('the intensity, the rotation and the tone mapping change the preview', async ({ editor, page }) => {
        await editor.open('chrome.json');
        const normal = await look(page);
        await set(page, { environment_intensity: 0.3 });
        expect((await look(page)).mean).toBeLessThan(normal.mean * 0.8);
        await set(page, { environment_intensity: 1, environment_rotation: 90 });
        expect(isOther(await look(page), normal)).toBe(true);
        await set(page, { environment_rotation: 360 });
        expect(isOther(await look(page), normal)).toBe(false);
        await set(page, { environment_rotation: 0, tone_mapping: 'AgX' });
        expect(isOther(await look(page), normal)).toBe(true);
    });

    test('the values of the nodes do not have tone mapping', async ({ editor, page }) => {
        await editor.open('gold.json');
        const read = () => page.evaluate(async () => {
            const node = testGraph.findNodesByType('procedural/Gradient')[0] || testGraph.findNodesByType('procedural/Noise')[0];
            vik.app.previews.update();
            const [{ image }] = await vik.app.captureNodes([{ node, slot: 0 }]);
            return [...image.getContext('2d').getImageData(0, 0, image.width, image.height).data.slice(0, 400)];
        });
        const before = await read();
        await set(page, { tone_mapping: 'ACES Filmic' });
        await look(page);
        expect(await read()).toEqual(before);
    });

    test('if the .hdr does not load the normal image is used', async ({ editor, page }) => {
        await page.route('**/*.hdr', (route) => route.abort());
        await editor.open('wood.json');
        const before = await look(page);
        await choose(page, 'studio');
        await expect.poll(async () => isOther(await look(page), before)).toBe(true);
    });

    test('it is in the properties, in Undo and in the file', async ({ editor, page }) => {
        await editor.open('wood.json');
        await page.getByText('Properties', { exact: true }).first().click();
        await page.locator('#Properties').getByText('tone_mapping').locator('..').locator('select').selectOption('Neutral');
        const get = () => page.evaluate(() => vik.app.document.getContent().scene_properties.tone_mapping);
        expect(await get()).toBe('Neutral');
        const file = await page.evaluate(() => JSON.stringify(vik.app.document.getContent()));
        await page.evaluate(() => vik.app.history.undo());
        await expect.poll(get).toBe('None');
        await page.evaluate((file) => vik.app.document.setContent(JSON.parse(file)), file);
        expect(await get()).toBe('Neutral');
    });
});

test('a graph that does not say it has the normal light, and wrong values are ignored', async ({ editor, page }) => {
    await editor.open('wood.json');
    await set(page, { environment_intensity: 2, environment_rotation: 45, tone_mapping: 'AgX' });
    await page.evaluate(async () => vik.app.document.setContent(await (await fetch('graphs/snow.json')).json()));
    expect(await page.evaluate(() => vik.app.preview.view.environment)).toEqual({ intensity: 1, rotation: 0, tone_mapping: 'None' });
    await set(page, { environment_intensity: -3, environment_rotation: null, tone_mapping: 'Other' });
    expect(await page.evaluate(() => vik.app.preview.view.environment)).toEqual({ intensity: 0, rotation: 0, tone_mapping: 'None' });
});

test('an agent can change it, only with node materials', async ({ editor, page, renderer }) => {
    await editor.open('wood.json');
    const run = (input) => page.evaluate(async (input) => (await vik.agent.run('set_scene', input)).result, input);
    const result = await run({ environment: 'sunset', environment_intensity: 1.5, environment_rotation: 30, tone_mapping: 'Neutral' });
    if (renderer === 'three-nodes') {
        expect(result.scene).toMatchObject({ environment: 'sunset', environment_intensity: 1.5, environment_rotation: 30, tone_mapping: 'Neutral' });
        expect((await run({ environment_intensity: 9 })).error).toContain('from 0 to 3');
    } else {
        expect(result.error).toContain('only for node materials');
        expect((await run({ environment: 'sunset' })).scene.environment).toBe('sunset');
    }
});

test('a graph with a sky or a mesh that was replaced is opened with another one', async ({ editor, page }) => {
    await editor.open('glass.json');
    const result = await page.evaluate(async () => {
        const graph = await (await fetch('graphs/glass.json')).json();
        graph.mesh = 'lee';
        graph.scene_properties.environment_name = 'stormydays_large';
        const image = graph.nodes.find(({ properties }) => properties?.texture_url);
        Object.assign(image.properties, { name: 'violentdays_large', texture_url: 'assets/textures/cubemap/violentdays_large.jpg' });
        vik.app.document.setContent(graph);
        await vik.app.settle();
        const { nodes, mesh } = vik.app.document.getContent();
        return { mesh, url: nodes.find(({ id }) => id === image.id).properties.texture_url, error: vik.app.compiler.material_error };
    });
    expect(result).toEqual({ mesh: 'sphere', url: 'assets/textures/cubemap/sunset.jpg', error: null });
    await expect.poll(() => page.evaluate(() => vik.app.textures.environment)).toBe('cloudy');
});
