// The graphs that change the image of the whole scene, and the ones that go over a material
import { test, expect, waitForHistory, waitForPreviews } from './editor.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer !== 'three-nodes', 'only the node materials can draw them'));

const EFFECTS = ['Vignette', 'Pixelate', 'Chromatic_aberration', 'Outline'];
const content = (page) => page.evaluate(() => JSON.parse(JSON.stringify(vik.app.document.getContent())));
const names = (page) => page.evaluate(() => vik.app.effects.list.map(({ name, is_on }) => `${name} ${is_on}`));

// All the pixels of the preview, kept in the page. The time does not move
async function look(page, name) {
    await page.evaluate(async (name) => {
        await vik.app.settle();
        for (let i = 0; i < 3; ++i) await new Promise(requestAnimationFrame);
        const source = document.getElementById('preview_canvas');
        const copy = document.createElement('canvas');
        copy.width = source.width;
        copy.height = source.height;
        const context = copy.getContext('2d', { willReadFrequently: true });
        await new Promise((resolve) => requestAnimationFrame(() => {
            context.drawImage(source, 0, 0);
            resolve();
        }));
        (window.looks ||= {})[name] = context.getImageData(0, 0, copy.width, copy.height).data;
    }, name);
}

// The mean difference, from 0 to 255
const compare = (page, a, b) => page.evaluate(([a, b]) => looks[a].reduce((sum, value, i) => sum + Math.abs(value - looks[b][i]), 0) / looks[a].length, [a, b]);

async function connectToOutput(page, type, slot = 0) {
    await page.evaluate(([type, slot]) => {
        const node = LiteGraph.createNode(type);
        vik.app.graph.add(node);
        node.connect(slot, vik.app.graph.getOutputNode(), 0);
    }, [type, slot]);
}

test('New makes a post-process, with its own nodes, that does not change the image', async ({ editor, page }) => {
    await editor.open('lee.json');
    await look(page, 'material');
    await page.locator('#clean_graph').click();
    await page.locator('#new_postprocess').click();
    await expect.poll(() => editor.nodeTypes()).toEqual(['postprocess/SceneColor', 'postprocess/ScreenOutput']);
    await expect(page.locator('#palette [id="postprocess/SceneColor"]')).toHaveCount(1);
    await expect(page.locator('#palette [id="math/Mix"]')).toHaveCount(1);
    for (const type of ['math/Fresnel', 'coordinates/PixelNormalWS', 'materials/Material', 'postprocess/ScreenOutput']) await expect(page.locator(`#palette [id="${type}"]`)).toHaveCount(0);

    await page.evaluate(() => vik.app.effects.chooseSubject('Lee'));
    await look(page, 'scene');
    expect(await compare(page, 'material', 'scene')).toBeLessThan(0.05);
    await editor.expectCompiled();

    await editor.open('empty_graph.json');
    await expect(page.locator('#palette [id="postprocess/SceneColor"]')).toHaveCount(0);
    await expect(page.locator('#palette [id="math/Fresnel"]')).toHaveCount(1);
});

test('the image is the one of the scene, and not upside down', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    await page.evaluate(() => {
        const [uv, color] = ['coordinates/TextureCoords', 'coordinates/VecToVec'].map((type) => LiteGraph.createNode(type));
        for (const node of [uv, color]) vik.app.graph.add(node);
        uv.connect(0, color, 0);
        color.connect(2, vik.app.graph.getOutputNode(), 0);
    });
    await page.evaluate(() => vik.app.settle());
    const corner = (x, y) => page.evaluate(([x, y]) => new Promise((resolve) => requestAnimationFrame(() => {
        const source = document.getElementById('preview_canvas');
        const copy = document.createElement('canvas');
        copy.width = copy.height = 1;
        const context = copy.getContext('2d');
        context.drawImage(source, x * (source.width - 1), y * (source.height - 1), 1, 1, 0, 0, 1, 1);
        resolve([...context.getImageData(0, 0, 1, 1).data].slice(0, 2).map((value) => Math.round(value / 255)));
    })), [x, y]);
    await expect.poll(() => corner(0, 1), 'the bottom left is 0, 0').toEqual([0, 0]);
    expect(await corner(1, 1)).toEqual([1, 0]);
    expect(await corner(0, 0)).toEqual([0, 1]);
});

test('each example changes the image, and can be turned off', async ({ editor, page }) => {
    await editor.open('lee.json');
    await look(page, 'material');
    for (const name of EFFECTS) {
        await editor.page.evaluate((name) => vik.app.files.openGraph(`${name.toLowerCase()}.json`), name);
        await editor.expectCompiled();
        await look(page, name);
        expect(await compare(page, 'material', name), name).toBeGreaterThan(0.2);
        await page.locator('#postprocess').click();
        await look(page, 'off');
        expect(await compare(page, 'material', 'off'), `${name} without it`).toBeLessThan(0.05);
        await page.locator('#postprocess').click();
    }
});

test('the distance is the one to the camera', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    await page.evaluate(async () => {
        vik.app.preview.setMesh('box'); // from -0.5 to 0.5, seen from 2
        vik.app.preview.view.show_grid = vik.app.preview.view.show_skybox = false;
        const [distance, number, step] = ['postprocess/SceneDistance', 'constants/Number', 'math/If'].map((type) => LiteGraph.createNode(type));
        const colors = [1, 0].map((value) => Object.assign(LiteGraph.createNode('constants/Number'), { title: `Color ${value}` }));
        for (const node of [distance, number, step, ...colors]) vik.app.graph.add(node);
        colors[1].properties.value = 0;
        number.properties.value = 1.55;
        distance.connect(0, step, 0);
        number.connect(0, step, 1);
        colors[0].connect(0, step, 2);
        colors[1].connect(0, step, 3);
        colors[1].connect(0, step, 4);
        step.connect(0, vik.app.graph.getOutputNode(), 0);
        window.limit = number;
    });
    await editor.expectCompiled();
    await expect.poll(() => editor.previewColor()).toEqual([0, 0, 0]);
    await page.evaluate(() => { limit.properties.value = 1.45; vik.app.compiler.compile(true, true); });
    await expect.poll(() => editor.previewColor()).toEqual([255, 255, 255]);
});

test('a material has a list of post-processes, in order', async ({ editor, page }) => {
    await editor.open('lee.json');
    await look(page, 'material');
    await page.getByText('Properties', { exact: true }).first().click();
    for (const name of ['Pixelate', 'Outline']) {
        await page.locator('#add_postprocess').click();
        await page.locator(`#popup-list #${name}`).click();
        await expect.poll(() => names(page)).toContain(`${name} true`);
        await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    }
    await look(page, 'pixelate, outline');
    expect(await compare(page, 'material', 'pixelate, outline')).toBeGreaterThan(0.2);
    await page.getByRole('button', { name: 'Draw Outline before' }).click();
    expect(await names(page)).toEqual(['Outline true', 'Pixelate true']);
    await look(page, 'outline, pixelate');
    expect(await compare(page, 'pixelate, outline', 'outline, pixelate'), 'the order matters').toBeGreaterThan(0.1);

    // the shader of the material is the same as without them
    const { vertex } = await editor.expectCompiled();
    expect(vertex).not.toContain('screenColor');

    await page.locator('#Properties .effect input').first().uncheck();
    await page.locator('#Properties .effect input').last().uncheck();
    expect(await names(page)).toEqual(['Outline false', 'Pixelate false']);
    await look(page, 'off');
    expect(await compare(page, 'material', 'off')).toBeLessThan(0.05);
    await page.getByRole('button', { name: 'Remove Outline' }).click();
    expect(await names(page)).toEqual(['Pixelate false']);
});

test('what goes with a graph is in its file, its link and Undo', async ({ editor, page }) => {
    await editor.open('lee.json');
    await waitForHistory(page);
    await page.evaluate(() => vik.app.effects.add('Vignette'));
    await waitForHistory(page);
    await page.evaluate(() => vik.app.effects.add('Pixelate'));
    await waitForHistory(page);
    const two = ['Vignette true', 'Pixelate true'];
    await page.evaluate(() => vik.app.history.undo());
    expect(await names(page)).toEqual(two.slice(0, 1));
    await page.evaluate(() => vik.app.history.redo());
    expect(await names(page)).toEqual(two);
    const saved = await content(page);

    const { url } = await page.evaluate(() => vik.app.files.createLink());
    await page.evaluate(() => vik.app.files.openGraph('outline.json'));
    expect(await names(page)).toEqual([]);
    const effect = await content(page);
    expect(effect).toMatchObject({ kind: 'postprocess', subject: { name: 'Lee' } });
    expect(await page.evaluate((url) => vik.app.files.openLink(url), url)).toBe(true);
    expect(await names(page)).toEqual(two);
    expect((await content(page)).postprocess).toEqual(saved.postprocess);

    await page.evaluate((effect) => vik.app.document.setContent(effect), effect);
    expect((await content(page)).subject).toEqual(effect.subject);
    await editor.expectCompiled();
    await page.evaluate(() => vik.app.history.undo());
    expect(await names(page)).toEqual(two);
});

test('the wrong kind of graph is refused', async ({ editor, page }) => {
    await editor.open('lee.json');
    await page.evaluate(() => vik.app.effects.add('Lava'));
    await expect(page.getByText('it is a material, and not a post-process')).toBeVisible();
    expect(await names(page)).toEqual([]);
    await page.getByRole('button', { name: 'Ok' }).click();
    await page.evaluate(() => vik.app.files.openGraph('empty_postprocess.json'));
    await page.evaluate(() => vik.app.effects.chooseSubject('Outline'));
    await expect(page.getByText('it is a post-process, and not a material')).toBeVisible();
    await page.getByRole('button', { name: 'Ok' }).click();
    const broken = await page.evaluate(() => {
        try {
            vik.app.document.setContent({ ...vik.app.document.getContent(), kind: 'material', postprocess: [{ graph: { nodes: 'x' } }] });
        } catch (error) {
            return error.message;
        }
    });
    expect(broken).toBe('It is not a graph');
});

test('a node that needs a mesh says it', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    await connectToOutput(page, 'coordinates/PixelNormalWS');
    await expect(page.locator('#material_error')).toContainText('The post-process does not compile');
    await expect(page.locator('#material_error')).toContainText('PixelNormalWS only works in a material');
    editor.errors.length = 0; // it is also in the console
});

test('the numbers change without making it again', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    await page.evaluate(() => {
        const number = window.number = LiteGraph.createNode('constants/Number');
        vik.app.graph.add(number);
        number.properties.value = 0;
        number.connect(0, vik.app.graph.getOutputNode(), 0);
    });
    await expect.poll(() => editor.previewColor()).toEqual([0, 0, 0]);
    const text = await page.evaluate(() => { number.properties.value = 1; vik.app.compiler.compile(true, true); return vik.app.compiler.code.parts[0].title; });
    expect(text).toBe('Post-process Code');
    await expect.poll(() => editor.previewColor()).toEqual([255, 255, 255]);
});

test('the nodes show the image where they are', async ({ editor, page }) => {
    await editor.open('pixelate.json');
    await waitForPreviews(page);
    const has_image = await page.evaluate(() => vik.app.graph._nodes.filter((node) => node.hasPreview()).map((node) => !!vik.app.previews.getImage(node)));
    expect(has_image.length).toBeGreaterThan(5);
    expect(has_image).not.toContain(false);
});

test('every node of its palette works', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    const types = await page.locator('#palette [draggable="true"]').evaluateAll((items) => items.map(({ id }) => id));
    expect(types.length).toBeGreaterThan(50);
    expect(await page.evaluate((types) => types.flatMap((type) => {
        const graph = new vik.lib.ShaderGraph();
        graph.kind = 'postprocess';
        const add = (type) => {
            const node = LiteGraph.createNode(type);
            graph.add(node);
            return node;
        };
        const output = add('postprocess/ScreenOutput'), node = add(type);
        // something that it accepts in each input
        (node.inputs || []).forEach((input, slot) => {
            for (const source of ['constants/Number', 'constants/ConstVec2', 'constants/ConstVec3']) {
                const other = add(source);
                if (other.connect(0, node, slot)) return;
                graph.remove(other);
            }
        });
        node.connect(0, output, 0);
        try {
            return graph.generateShader(vik.app.graph.shader_target).material_code ? [] : [type];
        } catch (error) {
            return [`${type}: ${error.message}`];
        }
    }), types)).toEqual([]);
});

test('an agent gets the nodes of a post-process', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    const run = (name, input = {}) => page.evaluate(async ([name, input]) => (await vik.agent.run(name, input)).result, [name, input]);
    const { nodes, guide } = await run('list_nodes');
    expect(Object.keys(nodes.core)).toEqual(['postprocess/ScreenOutput']);
    expect(nodes.postprocess).toHaveProperty(['postprocess/SceneColor']);
    expect(guide[0]).toContain('post-process');
    expect(await run('edit_graph', { changes: [
        { do: 'add', name: 'Grey', type: 'color/Desaturate', inputs: { color: 'SceneColor.color' } },
        { do: 'set', node: 'Output', inputs: { color: 'Grey.color' } },
    ] })).toMatchObject({ done: true, compiles: true });
    expect((await run('edit_graph', { changes: [{ do: 'add', name: 'Edge', type: 'math/Fresnel' }] })).error).toContain('math/Fresnel');
});

test('it is not exported as a material', async ({ editor, page }) => {
    await editor.open('outline.json');
    await page.locator('#export_code').click();
    await expect(page.getByText('can not be exported yet')).toBeVisible();
    expect(await page.evaluate(() => vik.app.exportShader())).toBeNull();
});
