// Uses the editor the way a person does: mouse, keyboard and panels.
import fs from 'node:fs';
import { test, expect, useExport, useMenu, usePreviewSwitch } from './editor.mjs';

const color = 'constants/Color';
const output = 'core/Output';

// Drops a Color node next to Output and wires it to the albedo input.
async function buildColorGraph(editor) {
    await editor.open('empty_graph.json');
    await editor.page.evaluate(() => {
        testGraph.findNodesByType('core/Output')[0].pos = [450, 150];
        testGraph.list_of_graphcanvas[0].draw(true, true);
    });
    await editor.dragFromPalette(color, 120, 200);
    expect(await editor.nodeTypes()).toEqual([color, output]);
    await editor.dragOnGraph({ type: color, output: 0 }, { type: output, input: 0 });
}

async function setProperty(editor, name, value) {
    const input = editor.property(name).locator('input').first();
    await input.fill(value);
    await input.press('Enter');
}

test('opens the default graph and draws the preview', async ({ editor, page }) => {
    await editor.open();
    expect(await editor.nodeTypes()).toHaveLength(11);
    await editor.expectCompiled();
    const [red, green, blue] = await editor.previewColor(200);
    expect(blue > Math.max(red, green) * 1.1, `blue energy expected, got ${[red, green, blue]}`).toBe(true);
});

test('draws the textures of Lee', async ({ editor, page }) => {
    await editor.open('lee.json');
    expect(await editor.nodeTypes()).toHaveLength(14);
    await editor.expectCompiled();
    await usePreviewSwitch(page, 'cubemap'); // hide the skybox, leaving a grey background
    const [red, green, blue] = await editor.previewColor();
    expect(red > Math.max(green, blue) * 1.2, `skin tone expected, got ${[red, green, blue]}`).toBe(true);
});

test('building a graph by hand changes the shader and the preview', async ({ editor }) => {
    await buildColorGraph(editor);
    const white = await editor.expectCompiled();
    expect(white.fragment).toMatch(/vec4\(1\.0+, ?1\.0+, ?1\.0+, 1\.0+\)/);

    await editor.select(color);
    await setProperty(editor, 'color', '#ff0000');
    const red = await editor.expectCompiled();
    expect(red.fragment).toMatch(/vec4\(1\.0+, ?0\.0+, ?0\.0+, 1\.0+\)/);
    await expect.poll(async () => {
        const [r, g, b] = await editor.previewColor();
        return r - Math.max(g, b);
    }).toBeGreaterThan(30);
});

test('a global property becomes a uniform', async ({ editor }) => {
    await buildColorGraph(editor);
    await editor.select(color);
    await editor.property('is_global').locator('input').click();
    const { fragment } = await editor.expectCompiled();
    expect(fragment).toMatch(/uniform vec4 vec4_\d+;|vec4_\d+ = uniform\(/);
});

test('the bar says that Live Update is off, and turning it on compiles', async ({ editor, page }) => {
    await buildColorGraph(editor);
    const before = await editor.expectCompiled();
    await useMenu(page, 'live_update');
    await editor.select(color);
    await setProperty(editor, 'color', '#00ff00');
    expect(await editor.shader()).toEqual(before);
    await page.locator('#live_update_off').click();
    await expect(page.locator('#live_update_off')).toHaveCount(0);
    expect((await editor.expectCompiled()).fragment).toMatch(/vec4\(0\.0+, ?1\.0+, ?0\.0+, 1\.0+\)/);
});

test('Live Update off also applies to connections', async ({ editor, page }) => {
    await buildColorGraph(editor);
    const before = await editor.expectCompiled();
    await useMenu(page, 'live_update');
    await editor.dragOnGraph({ type: color, output: 0 }, { type: output, input: 2 });
    expect(await editor.shader()).toEqual(before);
    await editor.apply();
    expect((await editor.expectCompiled()).fragment).toMatch(/(vec3 emission|emissiveNode) = vec4_\d+\.xyz;/);
});

test('opening a graph with Live Update off still shows it', async ({ editor, page }) => {
    await editor.open();
    await useMenu(page, 'live_update');
    await useMenu(page, 'load_graph');
    await page.locator('#popup-list #Reflection').click();
    await expect.poll(async () => (await editor.shader()).fragment).toMatch(/(texture(Cube)?|cubeTexture)\(u_\w+, reflected_vector\)/);
    await editor.expectCompiled();
});

test('Delete removes the selected node', async ({ editor, page }) => {
    await buildColorGraph(editor);
    await editor.select(color);
    await page.keyboard.press('Delete');
    expect(await editor.nodeTypes()).toEqual([output]);
    await editor.expectCompiled();
});

test('Load menu opens a graph', async ({ editor, page }) => {
    await editor.open();
    await useMenu(page, 'load_graph');
    await page.locator('#popup-list #Reflection').click();
    await expect.poll(() => editor.nodeTypes()).toContain('texture/TextureSampleCube');
    await editor.expectCompiled();
});

test('Load menu shows an image of each graph', async ({ editor, page }) => {
    const names = JSON.parse(fs.readFileSync(new URL('../graphs/catalog/list.json', import.meta.url), 'utf8')).map(({ name }) => name);
    for (const name of names) {
        for (const file of [`${name}.json`, `thumbs/${name}.webp`]) {
            expect(fs.existsSync(new URL(`../graphs/${file.toLowerCase()}`, import.meta.url)), `graphs/${file.toLowerCase()} should exist`).toBe(true);
        }
    }
    await editor.open();
    await useMenu(page, 'load_graph');
    const images = page.locator('#popup-list img');
    await expect(images).toHaveCount(names.length);
    const widths = await images.evaluateAll(async (images) => {
        const widths = [];
        for (const image of images) {
            image.scrollIntoView(); // they are loaded when they are seen
            await image.decode();
            widths.push(image.naturalWidth);
        }
        return widths;
    });
    expect(widths).toEqual(names.map(() => 256));
    await images.nth(names.indexOf('Reflection')).click();
    await expect.poll(() => editor.nodeTypes()).toContain('texture/TextureSampleCube');
    await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    await editor.expectCompiled();
});

test('Load menu works without the image of a graph', async ({ editor, page }) => {
    await editor.open();
    await page.route('**/thumbs/reflection.webp', (route) => route.abort());
    await useMenu(page, 'load_graph');
    const entry = page.locator('#popup-list #Reflection');
    await expect(entry.locator('img')).toHaveCount(0);
    const [square, name, card] = await Promise.all([entry.locator('.graph-image'), entry.getByText('Reflection'), entry].map((part) => part.boundingBox()));
    expect(Math.abs(square.width - square.height)).toBeLessThan(1);
    expect(name.y + name.height, 'the name should be inside the card').toBeLessThanOrEqual(card.y + card.height);
    await entry.click();
    await expect.poll(() => editor.nodeTypes()).toContain('texture/TextureSampleCube');
});

test('New starts an empty material', async ({ editor, page }) => {
    await editor.open();
    await useMenu(page, 'clean_graph');
    await page.locator('#new_material').click();
    await expect.poll(() => editor.nodeTypes()).toEqual([output]);
    await editor.expectCompiled();
});

test('the window to export saves the graph', async ({ editor, page }) => {
    await editor.open('reflection.json');
    const [download] = await Promise.all([page.waitForEvent('download'), useExport(page, 'save_file')]);
    const saved = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(saved.nodes.map((node) => node.type).sort()).toEqual(await editor.nodeTypes());
    expect(saved.mesh).toBe('sphere');
});

test('Code tab shows the generated shader', async ({ editor, page }) => {
    await editor.open('reflection.json');
    await page.getByText('Code', { exact: true }).click();
    const code = page.locator('#fragment_code, #material_code');
    await expect(code).toBeVisible();
    expect(await code.textContent()).toBe((await editor.shader()).fragment);
});

test('palette search filters the nodes', async ({ editor, page }) => {
    await editor.open();
    await page.locator('.search').fill('fresnel');
    await expect(page.locator('#palette [id="math/Fresnel"]')).toBeVisible();
    await expect(page.locator('#palette [id="constants/Color"]')).toBeHidden();
});

// Position of the nodes of a type and what each input is connected to, as "type:slot".
function describe(editor, type) {
    return editor.page.evaluate((type) => testGraph.findNodesByType(type).map((node) => (node.inputs || []).map((input) => {
        const link = testGraph.links[input.link];
        return link ? `${testGraph.getNodeById(link.origin_id).type}:${link.origin_slot}` : null;
    })), type);
}

// Color -> Sin -> Output, away from each other.
async function buildSinGraph(editor) {
    await editor.open('empty_graph.json');
    await editor.page.evaluate(() => {
        const add = (type, x, y) => {
            const node = LiteGraph.createNode(type);
            node.pos = [x, y];
            testGraph.add(node);
            return node;
        };
        const output = testGraph.findNodesByType('core/Output')[0];
        output.pos = [450, 60];
        const sin = add('math/Sin', 230, 60);
        add('constants/Color', 20, 60).connect(0, sin, 0);
        sin.connect(0, output, 0);
        testGraph.list_of_graphcanvas[0].draw(true, true);
    });
}

async function openMenu(editor, type) {
    const { x, y } = await editor.graphPoint({ type });
    await editor.page.mouse.click(x, y, { button: 'right' });
}

function menuEntry(page, name) {
    return page.locator('.litecontextmenu .litemenu-entry').filter({ hasText: new RegExp(`^${name}$`) });
}

test('Clone keeps the inputs connected', async ({ editor, page }) => {
    await buildSinGraph(editor);
    await openMenu(editor, 'math/Sin');
    await expect(menuEntry(page, 'Properties')).toHaveCount(0); // they are edited in Node Details
    await menuEntry(page, 'Clone').click();
    expect(await describe(editor, 'math/Sin')).toEqual([[`${color}:0`], [`${color}:0`]]);
    await editor.expectCompiled();
});

test('Remove in the menu connects its neighbours', async ({ editor, page }) => {
    await buildSinGraph(editor);
    await openMenu(editor, 'math/Sin');
    await menuEntry(page, 'Remove').click();
    expect(await editor.nodeTypes()).toEqual([color, output]);
    expect((await editor.expectCompiled()).fragment).not.toContain('sin(');
});

async function rename(editor, type, title) {
    await openMenu(editor, type);
    await menuEntry(editor.page, 'Title').click();
    const input = editor.page.locator('.graphdialog input');
    await input.fill(title);
    await input.press('Enter');
    await expect(input).toHaveCount(0);
}

test('the title of a node is in the name of its variable', async ({ editor }) => {
    await buildSinGraph(editor);
    expect((await editor.expectCompiled()).fragment).toMatch(/\bsin_\d+ = /);
    await rename(editor, 'math/Sin', ' Ola  r\u00e1pida (\u6c34) #2 ');
    expect((await editor.expectCompiled()).fragment).toMatch(/\bsin_Ola_rapida_2 = /);
    await rename(editor, 'math/Sin', '\u6c34'); // nothing that can be used
    expect((await editor.expectCompiled()).fragment).toMatch(/\bsin_\d+ = /);
    await rename(editor, 'math/Sin', 'wave');
    expect((await editor.expectCompiled()).fragment).toMatch(/\bsin_wave = /);
    await rename(editor, 'math/Sin', '');
    expect(await editor.page.evaluate(() => testGraph.findNodesByType('math/Sin')[0].title)).toBe('Sin');
    expect((await editor.expectCompiled()).fragment).toMatch(/\bsin_\d+ = /);
});

test('nodes with similar titles have different variables', async ({ editor }) => {
    await buildSinGraph(editor);
    const names = await editor.page.evaluate(() => {
        const titles = [['Mul', 'a'], ['Mul', 'a'], ['Mul', 'a x'], ['Mul', 'a b'], ['Mul', '7'], ['Mul', 'dir'], ['Add', 'a 1'], ['Mul', 'a 1']];
        const nodes = titles.map(([type, title]) => {
            const node = LiteGraph.createNode('math/' + type);
            testGraph.add(node);
            node.title = title;
            return node;
        });
        testGraph.updateVarNames();
        return nodes.map((node) => node.var_name.replace(new RegExp('_id' + node.id + '$'), '_ID'));
    });
    expect(names).toEqual(['a', 'a_ID', 'a_x_ID', 'a_b', '7_ID', 'dir_ID', 'a_1', 'a_1_ID']);
});

test('the uniform of a global node follows its title', async ({ editor, page }) => {
    await buildSinGraph(editor);
    await editor.select('constants/Color');
    await editor.property('is_global').locator('input').click();
    await rename(editor, 'constants/Color', 'Main color');
    expect((await editor.expectCompiled()).fragment).toMatch(/\bvec4_Main_color\b/);
    expect(await page.evaluate(() => testGraph.shader_output.globals[testGraph.findNodesByType('constants/Color')[0].id].name)).toBe('vec4_Main_color');
});

// Also the nodes that make several variables
for (const graph of ['lava.json', 'stylized_water.json', 'rainy_window.json', 'material.json', 'wobbly_ball.json', 'instancing_grid.json', 'hologram.json', 'fake_volume.json']) {
    test('all the nodes can have the same title: ' + graph, async ({ editor, page }) => {
        await editor.open(graph);
        await page.evaluate(() => testGraph._nodes.forEach((node) => { node.title = 'My node'; }));
        await editor.apply();
        expect((await editor.expectCompiled()).fragment).toContain('_My_node');
    });
}

test('the menu of the background adds nodes', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const { x, y } = await editor.graphPoint([60, 400]);
    await page.mouse.click(x, y, { button: 'right' });
    await menuEntry(page, 'Add Node').click();
    await expect(menuEntry(page, 'core')).toHaveCount(0);
    await menuEntry(page, 'constants').click();
    await menuEntry(page, 'Color').click();
    expect(await editor.nodeTypes()).toEqual([color, output]);
});

test('double click searches a node', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const { x, y } = await editor.graphPoint([60, 400]);
    await page.mouse.dblclick(x, y);
    const results = page.locator('.litesearchbox .lite-search-item');
    await expect(results.filter({ hasText: 'math/Sin' })).toBeVisible();
    await expect(results.filter({ hasText: output })).toHaveCount(0);
    await page.keyboard.type('fresnel');
    await expect(results).toHaveText(['math/Fresnel']);
    await page.keyboard.press('Enter');
    expect(await editor.nodeTypes()).toEqual([output, 'math/Fresnel']);
});

test('copy and paste keeps the connections between the copied nodes', async ({ editor, page }) => {
    await buildSinGraph(editor);
    await editor.select('math/Sin');
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Control+c');
    const { x, y } = await editor.graphPoint([60, 400]);
    await page.mouse.move(x, y);
    await page.keyboard.press('Control+v');
    expect(await describe(editor, 'math/Sin')).toEqual([[`${color}:0`], [`${color}:0`]]);
    expect(await editor.nodeTypes()).toEqual([color, color, output, 'math/Sin', 'math/Sin']); // there is only one Output
    await editor.expectCompiled();
});

test('a link dropped on a node takes the first input that accepts it', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        testGraph.findNodesByType('core/Output')[0].pos = [450, 60];
        const number = LiteGraph.createNode('constants/Number');
        number.pos = [20, 60];
        testGraph.add(number);
        testGraph.list_of_graphcanvas[0].draw(true, true);
    });
    await editor.dragOnGraph({ type: 'constants/Number', output: 0 }, { type: output });
    // specular, or alpha in the Standard material, that does not have specular and gloss
    const links = (await describe(editor, output))[0];
    expect(links.findIndex(Boolean)).toBe(renderer === 'three-nodes' ? 5 : 3);
    expect(links.filter(Boolean)).toEqual(['constants/Number:0']);
});

test('a link can be dragged from an input to an output', async ({ editor }) => {
    await buildColorGraph(editor);
    await editor.dragOnGraph({ type: output, input: 2 }, { type: color, output: 0 });
    expect((await describe(editor, output))[0].slice(0, 3)).toEqual([`${color}:0`, null, `${color}:0`]);
});

test('an input that refuses a node keeps its connection', async ({ editor, page }) => {
    await buildSinGraph(editor);
    const linked = await page.evaluate(() => {
        const [mix, vector, other, float] = ['math/Mix', 'constants/ConstVec4', 'constants/ConstVec3', 'constants/Number'].map((type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        });
        vector.connect(0, mix, 0);
        vector.connect(0, mix, 1);
        float.connect(0, mix, 2);
        const refused = other.connect(0, mix, 0); // B is a vec4
        return { refused, a: testGraph.links[mix.inputs[0].link].origin_id === vector.id, types: Object.keys(mix.T_out_types) };
    });
    expect(linked).toEqual({ refused: null, a: true, types: ['vec4'] });
});

test('incompatible inputs are dimmed while dragging a link', async ({ editor, page }) => {
    await buildColorGraph(editor);
    const alphas = () => page.evaluate(() => {
        const canvas = testGraph.list_of_graphcanvas[0];
        const seen = {};
        const fillText = canvas.ctx.fillText;
        canvas.ctx.fillText = function (text) { seen[text] = this.globalAlpha; return fillText.apply(this, arguments); };
        canvas.draw(true, true);
        delete canvas.ctx.fillText;
        return [seen.albedo, seen.gloss].map((alpha) => Math.round(alpha * 10) / 10);
    });
    expect(await alphas()).toEqual([1, 1]);
    const start = await editor.graphPoint({ type: color, output: 0 });
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y + 60, { steps: 3 });
    expect(await alphas()).toEqual([1, 0.4]);
    await page.mouse.up();
    expect(await alphas()).toEqual([1, 1]);
});

// Drops a file made in the page, at a point of the graph.
async function dropFile(editor, target, name, type, base64) {
    const { x, y } = await editor.graphPoint(target);
    await editor.page.evaluate(({ x, y, name, type, base64 }) => {
        const data = new DataTransfer();
        data.items.add(new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], name, { type }));
        document.querySelector('canvas#graph').dispatchEvent(new DragEvent('drop',
            { dataTransfer: data, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    }, { x, y, name, type, base64 });
}

test('an image dropped on a texture is used in the shader', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        const output = testGraph.findNodesByType('core/Output')[0];
        output.pos = [450, 60];
        const texture = LiteGraph.createNode('texture/TextureSample');
        texture.pos = [100, 100];
        testGraph.add(texture);
        texture.connect(1, output, 0);
    });
    const image = fs.readFileSync(new URL('../assets/textures/texture/leaf.png', import.meta.url)).toString('base64');
    await dropFile(editor, { type: 'texture/TextureSample' }, 'mine.png', 'image/png', image);
    await expect.poll(async () => (await editor.shader()).fragment).toContain('u_mine_texture');
    await editor.expectCompiled();
});

test('a graph dropped on the canvas is opened', async ({ editor }) => {
    await editor.open('empty_graph.json');
    const graph = fs.readFileSync(new URL('../graphs/reflection.json', import.meta.url)).toString('base64');
    await dropFile(editor, [60, 400], 'reflection.json', 'application/json', graph);
    await expect.poll(() => editor.nodeTypes()).toContain('texture/TextureSampleCube');
    await editor.expectCompiled();
});

test.describe('on a screen with scaling', () => {
    test.use({ deviceScaleFactor: 1.5 });
    test('the graph fills its canvas and follows the mouse', async ({ editor, page }) => {
        await buildColorGraph(editor); // connects with the mouse
        await editor.expectCompiled();
        const size = () => page.evaluate(() => {
            const canvas = document.querySelector('canvas#graph');
            return [canvas.width / canvas.clientWidth, canvas.height / canvas.clientHeight].map((ratio) => Math.round(ratio * 10) / 10);
        });
        expect(await size()).toEqual([1.5, 1.5]);
        await page.setViewportSize({ width: 1500, height: 900 });
        await expect.poll(size).toEqual([1.5, 1.5]);
        await editor.select(color);
        await expect(editor.property('color')).toBeVisible();
    });
});

test('the preview uses all the pixels of the screen', async ({ browser, baseURL, renderer }) => {
    const page = await browser.newPage({ baseURL, deviceScaleFactor: 2 });
    await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
    await page.goto(`/?renderer=${renderer}&graph=empty_graph.json`);
    await expect(page.locator('#preview_canvas')).toBeVisible();
    await expect.poll(() => page.locator('#preview_canvas').evaluate((canvas) => canvas.width / canvas.clientWidth)).toBe(2);
    await page.close();
});
