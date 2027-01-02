// A graph as a link, and what is opened from one. Also what is only to look at it: the exact colors and the lights.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { test, expect, canDraw, inParts, useExport, useMenu, usePreviewSwitch } from './editor.mjs';

const listed = JSON.parse(fs.readFileSync(new URL('../graphs/catalog/list.json', import.meta.url), 'utf8')).map(({ name }) => `${name.toLowerCase()}.json`);
const empty = JSON.parse(fs.readFileSync(new URL('../graphs/empty_graph.json', import.meta.url), 'utf8'));
const pack = (content) => zlib.deflateRawSync(typeof content === 'string' ? content : JSON.stringify(content)).toString('base64url');
const unpack = (url) => JSON.parse(zlib.inflateRawSync(Buffer.from(url.split('#graph=')[1], 'base64url')));

// A graph with one node connected to Output. `image` is the name and the address of its texture
const withImage = (image) => ({ ...empty, format: 1, mesh: 'sphere', nodes: [
    { id: 1, type: 'core/Output', pos: [500, 100] },
    { id: 2, type: 'texture/TextureSample', pos: [100, 100], properties: image },
], links: [[1, 2, 1, 1, 0, 'vec4']] });

const getImages = (page) => page.evaluate(() => testGraph._nodes.filter(({ properties }) => 'texture_url' in properties)
    .map(({ properties: { name, texture_url } }) => ({ name, texture_url })));
const open = (page, text) => page.evaluate((text) => vik.app.files.openLink(text), text);
const alert = (page) => page.getByRole('dialog', { name: 'Notification' });

for (const [part, files] of inParts(listed, 4)) {
    test(`every example goes to a link and back with the same shader, part ${part}`, async ({ editor, page, renderer }) => {
        test.slow();
        await editor.open('empty_graph.json');
        for (const file of files.filter((file) => canDraw(renderer, file))) {
            const result = await page.evaluate(async (file) => {
                const { app } = vik;
                const getCode = () => app.graphs.all.filter(({ kind, shader_target }) => kind === 'material' || shader_target.createPostProcess).map((graph) => {
                    const shader = graph.generateShader(graph.shader_target);
                    return shader.material_code || shader.vertex_code + shader.fragment_code;
                }).join('\n');
                await app.files.openGraph(file);
                const before = { code: getCode(), mesh: app.preview.view.mesh, scene: JSON.stringify(app.document.scene_properties), flags: JSON.stringify(app.preview.view.flags) };
                const link = await app.files.createLink();
                await app.files.clear();
                if (getCode() === before.code) throw new Error('nothing was cleared');
                const is_open = await app.files.openLink(link.url);
                const after = { code: getCode(), mesh: app.preview.view.mesh, scene: JSON.stringify(app.document.scene_properties), flags: JSON.stringify(app.preview.view.flags) };
                return { before, after, is_open, length: link.url.length, missing: link.missing, missing_images: app.files.missing_images };
            }, file);
            expect(result.is_open, file).toBe(true);
            expect(result.after, file).toEqual(result.before);
            expect([result.missing, result.missing_images], file).toEqual([[], []]);
            expect(result.length, file).toBeLessThan(12000);
        }
    });
}

test('Share copies the link, and it opens the graph in another page', async ({ editor, page, context, renderer, backend }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await editor.open('checkers.json');
    await useExport(page, 'share');
    await expect(page.locator('#link_copied')).toBeVisible();
    const url = await page.evaluate(() => navigator.clipboard.readText());
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/#graph=[\w-]+$/);
    expect(unpack(url).format).toBe(2);

    const query = `?renderer=${renderer}${backend ? `&backend=${backend}` : ''}`;
    const other = await context.newPage();
    await other.goto(url.replace('/#', `/${query}#`));
    await expect.poll(() => other.evaluate(() => window.vik?.app.graph._nodes.length)).toBe(12);
    await expect.poll(() => other.evaluate(() => vik.app.preview.view.mesh)).toBe('box');
    // the same page with another link
    await other.evaluate((hash) => { location.hash = hash; }, `#graph=${pack(withImage({ name: 'lava' }))}`);
    await expect.poll(() => other.evaluate(() => vik.app.graph._nodes.length)).toBe(2);
    expect(await other.evaluate(() => location.hash)).not.toBe('');
    // the address does not say something that is not there
    await other.evaluate(() => vik.app.files.openGraph('checkers.json'));
    expect(await other.evaluate(() => location.hash)).toBe('');
    await other.close();
});

test('the Load window opens a link, or only its snippet', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const [text, count] of [[`https://example.com/editor/?a=1#graph=${pack(withImage({ name: 'lava' }))}`, 2], [pack({ ...empty, format: 1 }), empty.nodes.length]]) {
        await useMenu(page, 'load_graph');
        await page.locator('#graph_link input').fill(text);
        await page.locator('#graph_link button').click();
        await expect.poll(() => page.evaluate(() => testGraph._nodes.length)).toBe(count);
        await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    }
    await page.evaluate(() => vik.app.history.undo()); // it is a step of the history, like any other graph
    await expect.poll(() => page.evaluate(() => testGraph._nodes.length)).toBe(2);
});

const good = pack({ ...empty, format: 1 });
const broken = [
    ['hello world!', /not the link of a graph/],
    ['abcd', /not complete/],
    [good.slice(0, good.length / 2), /not complete/],
    [pack('{"nodes": ['), /not complete/],
    [pack('null'), /not a graph/],
    [pack({ a: 1 }), /not a graph/],
    [pack({ ...empty, format: 99 }), /newer version/],
    [pack({ ...empty, format: 1, nodes: [{ id: 1, type: 'future/Node' }] }), /future\/Node/],
    [pack(' '.repeat(6e6)), /too big/], // it has only some thousands of characters
    ['a'.repeat(1.1e6), /too big/],
];

for (const [part, cases] of inParts(broken, 5)) {
    test(`a link that is broken, too big or newer does not change the graph, part ${part}`, async ({ editor, page }) => {
        await editor.open('checkers.json');
        const before = await page.evaluate(() => JSON.stringify(vik.app.document.getContent()));
        for (const [text, message] of cases) {
            expect(await open(page, text)).toBe(false);
            await expect(alert(page)).toContainText(message);
            await alert(page).getByRole('button', { name: 'Ok' }).dispatchEvent('click');
            await expect(alert(page)).toHaveCount(0);
        }
        expect(await page.evaluate(() => JSON.stringify(vik.app.document.getContent()))).toBe(before);
    });
}

test('a broken link in the window says it, and the message stays', async ({ editor, page }) => {
    await editor.open('checkers.json');
    // the window closes at the same time that the message appears
    await useMenu(page, 'load_graph');
    await page.locator('#graph_link input').fill('hello world!');
    await page.keyboard.press('Enter');
    await expect(alert(page)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(alert(page)).toBeVisible();
});

test('a broken link in the address shows an error over the first graph', async ({ page, renderer, backend }) => {
    await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
    await page.goto(`/?renderer=${renderer}${backend ? `&backend=${backend}` : ''}#graph=abcd`);
    await expect(alert(page)).toContainText('not complete');
    await expect.poll(() => page.evaluate(() => vik.app.graph._nodes.length)).toBeGreaterThan(1);
});

test('the addresses inside a link are never used', async ({ editor, page, shared }) => {
    shared.must_load = true; // an image that another test used would not be asked for
    await editor.open('empty_graph.json');
    const asked = [];
    page.on('request', (request) => asked.push(request.url()));
    const outside = 'https://example.com/image.png';
    const material = withImage({ name: 'inside', texture_url: outside });
    const graph = withImage({ name: 'lava', texture_url: outside });
    graph.nodes.push({ id: 3, type: 'texture/TextureSample', pos: [100, 300], properties: { name: 'mine', texture_url: outside } },
        { id: 4, type: 'texture/TextureSampleCube', pos: [100, 500], properties: { name: '../../secret', texture_url: '/graphs/catalog/list.json' } },
        { id: 5, type: 'materials/Material', pos: [100, 700], properties: { material: 'M', images: { 'color texture': { name: 'value', texture_url: outside } } } });
    graph.materials = { M: { source: '', graph: material } };
    expect(await open(page, pack(graph))).toBe(true);
    expect(await getImages(page)).toEqual([{ name: 'lava', texture_url: 'assets/textures/texture/lava.jpg' }, { name: 'mine', texture_url: '' }, { name: '../../secret', texture_url: '' }]);
    await expect(page.locator('#missing_images')).toContainText('mine');
    expect(await page.evaluate(() => vik.app.files.missing_images.toSorted())).toEqual(['../../secret', 'inside', 'mine', 'value']);
    await editor.apply();
    await page.waitForTimeout(500);
    expect(asked.filter((url) => url.includes('example.com') || url.includes('list.json'))).toEqual([]);
    expect(asked.filter((url) => url.endsWith('/lava.jpg'))).toHaveLength(1);

    await page.locator('#missing_images button[title="Close"]').click();
    await expect(page.locator('#missing_images')).toHaveCount(0);
    await open(page, pack(graph));
    await expect(page.locator('#missing_images')).toBeVisible();
    await page.evaluate(() => vik.app.files.openGraph('checkers.json')); // it has all of its images
    await expect(page.locator('#missing_images')).toHaveCount(0);
});

test('Share says what is not in the link before copying it', async ({ editor, page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await editor.open('empty_graph.json');
    await page.evaluate(() => navigator.clipboard.writeText('before'));
    await open(page, pack(withImage({ name: 'lava' })));
    // two images of the person: one is called like one of the editor
    await page.evaluate(() => {
        const [first] = testGraph.findNodesByType('texture/TextureSample');
        const second = LiteGraph.createNode('texture/TextureSample');
        testGraph.add(second);
        const file = (name) => new File([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))], name, { type: 'image/png' });
        first.onDropFile(file('lava.png'));
        second.onDropFile(file('my photo.png'));
        vik.app.preview.view.mesh = 'drop_mesh';
    });
    await useExport(page, 'share');
    const share = page.getByRole('dialog', { name: 'Share' });
    await expect(share.locator('li')).toHaveText(['lava', 'my photo']);
    await expect(share).toContainText('Lee');
    await share.getByRole('button', { name: 'Cancel' }).click();
    await expect(share).toHaveCount(0);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('before');

    await useExport(page, 'share');
    await share.getByRole('button', { name: 'Copy Link' }).click();
    await expect(page.locator('#link_copied')).toBeVisible();
    const content = unpack(await page.evaluate(() => navigator.clipboard.readText()));
    expect(content.mesh).toBe('lee');
    // the one of the editor would be seen instead of it
    expect(content.nodes.filter(({ type }) => type.startsWith('texture/')).map(({ properties }) => [properties.name, properties.texture_url])).toEqual([['lava_2', ''], ['my photo', '']]);
    expect(await page.evaluate(() => [vik.app.preview.view.mesh, testGraph.findNodesByType('texture/TextureSample')[0].properties.name])).toEqual(['drop_mesh', 'lava']); // here it is the same
});

test('the link can be copied by hand if the browser does not let the page do it', async ({ editor, page }) => {
    await editor.open('checkers.json');
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
    await useExport(page, 'share');
    await expect(page.locator('#share_link')).toHaveValue(/#graph=[\w-]+$/);
    await expect(page.locator('#link_copied')).toHaveCount(0);
});

test('the mouse over a preview says its exact color', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const id = await page.evaluate(() => {
        const color = LiteGraph.createNode('constants/Color'), copy = LiteGraph.createNode('math/Mul');
        color.properties.color = '#ff8000';
        copy.properties.B = 1;
        testGraph.add(color);
        testGraph.add(copy);
        copy.pos = [200, 300];
        color.connect(0, copy, 0);
        vik.app.compiler.compile(true, true);
        return copy.id;
    });
    await expect.poll(() => page.evaluate((id) => !!vik.app.previews.getImage(testGraph.getNodeById(id)), id)).toBe(true);
    const point = (x, y) => page.evaluate(([id, x, y]) => {
        const node = testGraph.getNodeById(id);
        const [left, top, side] = node.getPreviewArea();
        const canvas = testGraph.list_of_graphcanvas[0];
        const box = canvas.canvas.getBoundingClientRect();
        const [px, py] = canvas.convertCanvasToOffset([node.pos[0] + left + side * x, node.pos[1] + top + side * y]);
        return [box.left + px, box.top + py];
    }, [id, x, y]);
    await page.mouse.move(...await point(0.5, 0.5));
    await expect(page.locator('#pixel_value')).toHaveText(/^255, 12[789], 0$/);
    await page.mouse.move(...await point(0.97, 0.97)); // near the corner it is still the image
    await expect(page.locator('#pixel_value')).toHaveText(/^255, 12[789], 0$/);
    await page.mouse.move(...await point(0.5, -0.1)); // the slots
    await expect(page.locator('#pixel_value')).toHaveCount(0);

    // another value, without moving the mouse
    await page.mouse.move(...await point(0.5, 0.5));
    await page.evaluate((id) => {
        testGraph.getNodeById(id).properties.B = 0;
        vik.app.compiler.compile(true, true);
    }, id);
    await expect(page.locator('#pixel_value')).toHaveText('0, 0, 0');
    await page.mouse.down();
    await expect(page.locator('#pixel_value')).toHaveCount(0);
    await page.mouse.up();
});

test('the light and the environment can be turned off, only in the preview', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    if (renderer !== 'three-nodes') { // the raw shaders have their own light
        await page.locator('#preview_menu').click();
        await expect(page.locator('#grid')).toBeVisible();
        await expect(page.locator('#light')).toHaveCount(0);
        await expect(page.locator('#environment')).toHaveCount(0);
        return;
    }
    await page.evaluate(() => {
        vik.app.preview.setMesh('sphere');
        vik.app.preview.toggle('show_grid');
        vik.app.preview.toggle('show_skybox');
    });
    const getState = () => page.evaluate(() => [decodeURIComponent(vik.app.exportShader().url), JSON.stringify(vik.app.document.getContent())]);
    const isBlack = async () => (await editor.previewColor()).every((value) => value < 3);
    for (const material of ['standard', 'phong']) {
        await page.locator('#material_select').selectOption(material);
        await editor.expectCompiled();
        const before = await getState();
        const both = await editor.previewColor();
        await usePreviewSwitch(page, 'light');
        expect(await page.evaluate(() => vik.app.preview.view.show_light)).toBe(false);
        // the environment gives no light to phong
        await expect.poll(isBlack).toBe(material === 'phong');
        const only_environment = await editor.previewColor();
        expect(only_environment).not.toEqual(both);
        await usePreviewSwitch(page, 'environment');
        await expect.poll(isBlack).toBe(true);
        await usePreviewSwitch(page, 'light');
        await expect.poll(isBlack).toBe(false);
        if (material === 'standard') expect(await editor.previewColor()).not.toEqual(both);
        expect(await getState()).toEqual(before);
        await usePreviewSwitch(page, 'environment');
        await expect.poll(() => editor.previewColor()).toEqual(both);
    }
});
