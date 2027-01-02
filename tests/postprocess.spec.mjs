// The graph that changes the image of the whole scene, next to the one of the material
import { test, expect, waitForHistory, waitForPreviews, useMenu, usePreviewSwitch } from './editor.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer !== 'three-nodes', 'only the node materials can draw them'));

const EFFECTS = ['Vignette', 'Pixelate', 'Chromatic_aberration', 'Outline', 'Glow', 'Tilt_shift', 'Cinematic'];
const content = (page) => page.evaluate(() => JSON.parse(JSON.stringify(vik.app.document.getContent())));
const openExample = (page, name) => page.evaluate((name) => vik.app.files.openGraph(name), name);
// The types of the nodes of each graph
const types = (page) => page.evaluate(() => Object.fromEntries(['material', 'postprocess'].map((name) => [name, vik.app.graphs[name]._nodes.map(({ type }) => type).sort()])));
const untouched = ['postprocess/SceneColor', 'postprocess/ScreenOutput'];
const tab = (page, title) => page.locator('#layout').getByText(title, { exact: true });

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
            vik.app.preview.render(); // it can only be read just after it is drawn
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

test('the tabs show the two graphs in the same canvas, each one with its nodes and its place', async ({ editor, page }) => {
    await editor.open('snow.json');
    await look(page, 'before');
    expect((await types(page)).postprocess).toEqual(untouched);
    expect(await page.evaluate(() => vik.app.compiler.has_effect), 'it is not drawn while it changes nothing').toBe(false);
    await page.locator('#preview_menu').click();
    await expect(page.locator('#grid')).toBeVisible();
    await expect(page.locator('#postprocess')).toHaveCount(0);
    await page.keyboard.press('Escape');
    const place = () => page.evaluate(() => {
        const { ds, selected_nodes, graph } = vik.app.graph_view.canvas;
        return [ds.scale, ...ds.offset, Object.keys(selected_nodes), graph === vik.app.graph];
    });
    const title = () => page.evaluate(() => vik.app.inspector.details.node.type);
    await page.evaluate(() => {
        vik.app.showNode(vik.app.graph._nodes.find(({ type }) => type !== 'core/Output'));
        vik.app.graph_view.canvas.ds.offset[0] += 33;
    });
    const [material, selected] = [await place(), await title()];

    await tab(page, 'Post-FX Graph').click();
    await expect(page.locator('canvas#graph')).toHaveCount(1);
    await expect(page.locator('canvas#graph')).toBeVisible();
    expect(await title()).toBe('postprocess/ScreenOutput');
    expect(await page.evaluate(() => vik.app.graph._nodes.map((node) => node.getTitle()))).toEqual(['Scene', 'ScreenOutput']);
    await expect(page.locator('#palette [id="postprocess/SceneColor"]')).toHaveCount(1);
    await expect(page.locator('#palette [id="math/Mix"]')).toHaveCount(1);
    for (const type of ['math/Fresnel', 'coordinates/PixelNormalWS', 'materials/Material', 'postprocess/ScreenOutput']) await expect(page.locator(`#palette [id="${type}"]`)).toHaveCount(0);
    await look(page, 'after');
    expect(await compare(page, 'before', 'after')).toBeLessThan(0.05);

    await tab(page, 'Code').click();
    await expect(page.locator('#code')).toContainText('Post-process Code');
    await tab(page, 'Graph').click();
    expect([await place(), await title()]).toEqual([material, selected]);
    await expect(page.locator('#palette [id="postprocess/SceneColor"]')).toHaveCount(0);
    await expect(page.locator('#palette [id="math/Fresnel"]')).toHaveCount(1);
    await tab(page, 'Code').click();
    await expect(page.locator('#code')).toContainText('Material Code');
});

test('both graphs can be changed, and both are seen', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const number = (value, type = 'constants/Number') => page.evaluate(([value, type]) => {
        const { graph } = vik.app;
        const node = LiteGraph.createNode(type);
        graph.add(node);
        if (type === 'math/OneMinus') {
            const [scene] = graph.findNodesByType('postprocess/SceneColor');
            scene.connect(0, node, 0);
        } else if (type === 'constants/ConstVec3') Object.assign(node.properties, { v1: value, v2: value, v3: value });
        else node.properties.value = value;
        node.connect(0, graph.getOutputNode(), graph.kind === 'material' ? graph.getOutputNode().inputs.findIndex(({ name }) => name === 'emission') : 0);
    }, [value, type]);
    await page.evaluate(() => { vik.app.preview.view.show_grid = vik.app.preview.view.show_skybox = false; });
    await number(4, 'constants/ConstVec3');
    await editor.expectCompiled();
    await expect.poll(() => editor.previewColor()).toEqual([255, 255, 255]);
    await tab(page, 'Post-FX Graph').click();
    await number(0);
    await expect.poll(() => editor.previewColor()).toEqual([0, 0, 0]);
    await page.locator('#preview_menu').click();
    await expect(page.locator('#postprocess')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.evaluate(() => vik.app.graph.remove(vik.app.graph.findNodesByType('constants/Number')[0]));
    await number(0, 'math/OneMinus');
    await expect.poll(() => editor.previewColor()).toEqual([0, 0, 0]);
    // the material changes under it, from the other tab
    await tab(page, 'Graph').click();
    await page.evaluate(() => vik.app.graph.remove(vik.app.graph.findNodesByType('constants/ConstVec3')[0]));
    await expect.poll(async () => (await editor.previewColor())[0]).toBeGreaterThan(20);
    await editor.expectCompiled();
});

test('nodes with the same number in both graphs have their own image', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        for (const [name, type] of [['material', 'coordinates/TextureCoords'], ['postprocess', 'postprocess/SceneColor']]) {
            vik.app.graphs[name].last_node_id = 50;
            vik.app.graphs[name].add(Object.assign(LiteGraph.createNode(type), { pos: [300, 400] }));
        }
    });
    const read = async (title) => {
        await tab(page, title).click();
        await page.evaluate(() => vik.app.graph_view.zoomToFit());
        await expect.poll(() => page.evaluate(() => !!vik.app.previews.getImage(vik.app.graph.getNodeById(51)))).toBe(true);
        await waitForPreviews(page);
        return page.evaluate(() => vik.app.previews.getImage(vik.app.graph.getNodeById(51)).toDataURL());
    };
    const [material, postprocess] = [await read('Graph'), await read('Post-FX Graph')];
    expect(postprocess).not.toBe(material);
    expect(await read('Graph')).toBe(material);
});

test('an error says in which graph it is, also from the other tab', async ({ editor, page }) => {
    await editor.open('snow.json');
    await tab(page, 'Post-FX Graph').click();
    await connectToOutput(page, 'coordinates/PixelNormalWS');
    const mark = page.getByLabel('It has an error');
    await expect(mark).toHaveCount(1);
    await tab(page, 'Graph').click();
    await expect(page.locator('#material_error')).toContainText('The post-process does not compile');
    await expect(page.locator('#material_error')).not.toContainText('The material does not compile');
    await expect(mark).toHaveCount(1);
    await page.evaluate(() => vik.app.history.undo());
    await expect(mark).toHaveCount(0);
    editor.errors.length = 0; // it is also in the console
});

test('New starts everything again, or only the post-process', async ({ editor, page }) => {
    await editor.open('snow.json');
    const { material } = await types(page);
    await openExample(page, 'outline.json');
    await useMenu(page, 'clean_graph');
    await page.locator('#new_postprocess').click();
    await expect.poll(() => types(page)).toEqual({ material, postprocess: untouched });
    await openExample(page, 'outline.json');
    await useMenu(page, 'clean_graph');
    await page.locator('#new_material').click();
    await expect.poll(() => types(page)).toEqual({ material: ['core/Output'], postprocess: untouched });
    expect(await page.evaluate(() => vik.app.document.kind)).toBe('material');
    await editor.expectCompiled();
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
        vik.app.preview.render(); // it can only be read just after it is drawn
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
    await editor.open('snow.json');
    await look(page, 'material');
    for (const name of EFFECTS) {
        await openExample(page, `${name.toLowerCase()}.json`); // over the same material
        await editor.expectCompiled();
        await look(page, name);
        expect(await compare(page, 'material', name), name).toBeGreaterThan(0.2);
        await usePreviewSwitch(page, 'postprocess');
        await look(page, 'off');
        expect(await compare(page, 'material', 'off'), `${name} without it`).toBeLessThan(0.05);
        await usePreviewSwitch(page, 'postprocess');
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

test('an example goes over the material that is open, and a material starts without any', async ({ editor, page }) => {
    await editor.open('lava.json');
    await page.evaluate(() => { vik.app.preview.setMesh('torus'); });
    const before = await content(page);
    await openExample(page, 'outline.json'); // it has the cobbles
    const after = await content(page);
    expect({ ...after, post_process: null }).toEqual({ ...before, post_process: null });
    expect((await types(page)).postprocess).toContain('postprocess/SceneDistance');
    expect(await page.evaluate(() => vik.app.document.kind)).toBe('postprocess');
    await openExample(page, 'snow.json');
    expect((await types(page)).postprocess).toEqual(untouched);
    expect(await page.evaluate(() => vik.app.document.kind)).toBe('material');
    // at the start there is none, so it is the one of the file
    await editor.open('glow.json');
    expect((await types(page)).material.length).toBeGreaterThan(5);
});

test('both graphs are in the file, the link, what is saved in the browser and Undo', async ({ editor, page }) => {
    await editor.open('lava.json');
    await waitForHistory(page);
    await openExample(page, 'vignette.json');
    await waitForHistory(page);
    const saved = await content(page);
    expect(saved).toMatchObject({ format: 2, post_process: { kind: 'postprocess' } });
    expect(saved.kind).toBeUndefined();
    const { url } = await page.evaluate(() => vik.app.files.createLink());
    await openExample(page, 'snow.json');
    expect(await page.evaluate((url) => vik.app.files.openLink(url), url)).toBe(true);
    const getNodes = ({ nodes, post_process }) => [nodes, post_process.nodes].map((nodes) => nodes.map(({ id, type, properties }) => [id, type, properties]).sort(([a], [b]) => a - b));
    expect(getNodes(await content(page))).toEqual(getNodes(saved));
    await editor.expectCompiled();
    for (let i = 0; i < 3; ++i) await page.evaluate(() => vik.app.history.undo());
    expect((await types(page)).postprocess).toEqual(untouched);
    await page.evaluate((saved) => vik.app.files.open('It', () => saved, { keeps_places: true }), saved);
    expect(getNodes(await content(page))).toEqual(getNodes(saved));
    expect(await page.evaluate(() => vik.app.document.kind)).toBe('material');
});

test('Undo has the changes of both graphs, and goes to the one that changes', async ({ editor, page }) => {
    await editor.open('snow.json');
    await waitForHistory(page);
    const add = async () => {
        await page.evaluate(() => { vik.app.graph_view.addNode('math/Mix'); });
        await waitForHistory(page);
    };
    const state = () => page.evaluate(() => [vik.app.document.kind, ...vik.app.graphs.all.map((graph) => graph.findNodesByType('math/Mix').length)]);
    const mixes = (await state())[1];
    await add();
    await tab(page, 'Post-FX Graph').click();
    await add();
    await add();
    expect(await state()).toEqual(['postprocess', mixes + 1, 2]);
    await tab(page, 'Graph').click();
    await waitForHistory(page);
    const step = async (name) => {
        await page.evaluate((name) => vik.app.history[name](), name);
        return state();
    };
    expect(await step('undo')).toEqual(['postprocess', mixes + 1, 1]);
    expect(await step('undo')).toEqual(['postprocess', mixes + 1, 0]);
    expect(await step('undo')).toEqual(['material', mixes, 0]);
    expect(await step('redo')).toEqual(['material', mixes + 1, 0]);
    expect(await step('redo')).toEqual(['postprocess', mixes + 1, 1]);
    expect(await page.evaluate(() => vik.app.graph_view.canvas.graph === vik.app.graphs.postprocess)).toBe(true);
});

test('the files from before have the two graphs now', async ({ editor, page }) => {
    await editor.open('lava.json');
    const old = await page.evaluate(async () => {
        const read = async (name) => (await fetch(`graphs/${name}.json`)).json();
        const [snow, outline, pixelate, vignette] = await Promise.all(['snow', 'outline', 'pixelate', 'vignette'].map(read));
        const copy = (name, { subject, ...graph }, is_on) => ({ name, source: name, graph, is_on });
        return { outline, list: { ...snow, format: 1, postprocess: [copy('Pixelate', pixelate, false), copy('Outline', outline, true), copy('Vignette', vignette, true)] } };
    });
    // a post-process with its material: a file of the person is all of it
    await page.evaluate((data) => vik.app.files.openFile(new File([JSON.stringify(data)], 'outline.json')), old.outline);
    const nodes = (graph) => graph.nodes.map(({ type }) => type).sort();
    expect(await types(page)).toEqual({ material: nodes(old.outline.subject.graph), postprocess: nodes(old.outline) });
    // a list: the first one that is on stays
    await page.evaluate((data) => vik.app.files.openFile(new File([JSON.stringify(data)], 'list.json')), old.list);
    expect(await types(page)).toEqual({ material: nodes(old.list), postprocess: nodes(old.outline) });
    await expect(page.locator('#left_out')).toContainText('Pixelate, Vignette');
    await page.locator('#left_out').getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('#left_out')).toHaveCount(0);
    expect((await content(page)).postprocess).toBeUndefined();
    await editor.expectCompiled();
});

test('a file with a graph that is not valid changes nothing', async ({ editor, page }) => {
    await editor.open('snow.json');
    await openExample(page, 'outline.json');
    const before = await content(page);
    for (const wrong of [{ post_process: { nodes: 'x' } }, { post_process: undefined, postprocess: [{ graph: { nodes: 'x' } }] }, { post_process: null }]) {
        expect(await page.evaluate((wrong) => {
            try {
                vik.app.document.setContent({ ...vik.app.document.getContent(), ...wrong });
            } catch (error) {
                return error.message;
            }
        }, wrong)).toBe('It is not a graph');
    }
    expect(await content(page)).toEqual(before);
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

test('SceneDistance shows what is near and far, and its value is still the distance', async ({ editor, page }) => {
    await editor.open('outline.json');
    await waitForPreviews(page);
    const [tones, exact] = await page.evaluate(async () => {
        const node = vik.app.graph.findNodesByType('postprocess/SceneDistance')[0];
        const count = (image) => new Set(image.getContext('2d').getImageData(0, 0, image.width, image.height).data.filter((value, i) => i % 4 === 0)).size;
        const [capture] = await vik.app.captureNodes([{ node, slot: 0 }]);
        return [count(vik.app.previews.getImage(node)), count(capture.image)];
    });
    expect(tones).toBeGreaterThan(20);
    expect(exact, 'all of it is farther than 1').toBe(1);
});

test('an image from another side, or just after a change, has the scene of that moment', async ({ editor, page }) => {
    await editor.open('black_hole.json');
    await page.evaluate(() => vik.app.settle());
    const [front, top, clean, sky] = await page.evaluate(() => {
        const look = (is_clean, from) => vik.app.preview.capture(64, is_clean, from).toDataURL();
        vik.app.preview.view.show_skybox = true;
        vik.app.preview.render(); // the three are in the same frame as this one
        return [look(true, { position: [0, 0.5, 1.6], zoom: 1, mesh: 'sphere' }), look(true, { position: [0, 2, 0.1], zoom: 1, mesh: 'sphere' }), look(true), look(false)];
    });
    expect(top.length, 'there is something to see').toBeGreaterThan(2000);
    expect(top === front, 'from above it is the same as from the front').toBe(false);
    expect(sky === clean, 'the sky is in the image without it').toBe(false);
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

// SceneColor, and after it some nodes, one after the other: [type, properties, slot of the output that is used]
async function connectChain(page, chain, compiles = true) {
    await page.evaluate(async ([chain, compiles]) => {
        const { graph } = vik.app;
        const output = graph.getOutputNode();
        for (const node of [...graph._nodes]) if (node !== output) graph.remove(node);
        window.chain = [];
        let last = null, last_slot = 0;
        for (const [type, properties, slot = 0] of [['postprocess/SceneColor'], ...chain]) {
            const node = LiteGraph.createNode(type);
            Object.assign(node.properties, properties);
            graph.add(node);
            last?.connect(last_slot, node, 0);
            window.chain.push(last = node);
            last_slot = slot;
        }
        last.connect(last_slot, output, 0);
        if (!compiles) return;
        vik.app.compiler.compile(true, true);
        await vik.app.settle();
    }, [chain, compiles]);
}

test('each effect of three.js changes the image', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await connectChain(page, []);
    await look(page, 'scene');
    for (const [name, properties, slot] of [
        ['Blur', { size: 3 }], ['Blur', { size: 20 }], ['Bloom', { threshold: 0.3 }], ['Bloom', { threshold: 0.3 }, 1], ['AmbientOcclusion', { strength: 3 }], ['AmbientOcclusion', {}, 1],
        ['DepthOfField', { distance: 1, range: 0.5 }], ['ToneMapping', { mode: 'ACES Filmic' }], ['ToneMapping', { mode: 'AgX' }], ['ToneMapping', { mode: 'Reinhard' }],
        ['ToneMapping', { mode: 'Neutral', exposure: 2 }], ['ToneMapping', { mode: 'None', exposure: 2 }], ['Antialiasing', { mode: 'FXAA' }], ['Antialiasing', { mode: 'SMAA' }],
    ]) {
        await connectChain(page, [[`postprocess/${name}`, properties, slot]]);
        await editor.expectCompiled();
        await look(page, 'effect');
        expect(await compare(page, 'scene', 'effect'), `${name} ${JSON.stringify(properties)} ${slot || 0}`).toBeGreaterThan(0.1);
    }
    // and without any strength it is the same
    for (const [name, properties] of [['Bloom', { strength: 0 }], ['ToneMapping', { mode: 'None' }]]) {
        await connectChain(page, [[`postprocess/${name}`, properties]]);
        await look(page, 'effect');
        expect(await compare(page, 'scene', 'effect'), name).toBeLessThan(0.1);
    }
});

test('an effect reads what is connected to it, also other effects', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await connectChain(page, []);
    // everything has the color of the middle, so a blur can't change it
    const readMiddle = () => page.evaluate(async () => {
        const middle = LiteGraph.createNode('constants/ConstVec2');
        Object.assign(middle.properties, { v1: 0.5, v2: 0.5 });
        vik.app.graph.add(middle);
        middle.connect(0, chain[0], 0);
        vik.app.compiler.compile(true, true);
        await vik.app.settle();
    });
    await readMiddle();
    await look(page, 'one color');
    await connectChain(page, [['postprocess/Blur', { size: 4 }], ['postprocess/Blur', { size: 4 }]]);
    await look(page, 'two blurs');
    await readMiddle();
    await look(page, 'blurred color');
    expect(await compare(page, 'one color', 'blurred color')).toBeLessThan(0.5);
    await connectChain(page, [['postprocess/Blur', { size: 4 }]]);
    await look(page, 'one blur');
    expect(await compare(page, 'one blur', 'two blurs')).toBeGreaterThan(0.3);
});

test('the tone mapping of the graph is the only one', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    const setScene = (mode) => page.evaluate((mode) => { vik.app.graph.scene_properties.tone_mapping = mode; }, mode);
    await connectChain(page, [['postprocess/ToneMapping', { mode: 'AgX' }]]);
    await look(page, 'node');
    await setScene('ACES Filmic');
    await look(page, 'node, and the scene has another');
    expect(await compare(page, 'node', 'node, and the scene has another')).toBeLessThan(0.05);
    await connectChain(page, []);
    await setScene('AgX');
    await look(page, 'scene');
    expect(await compare(page, 'node', 'scene'), 'it is the same as the one of the scene').toBeLessThan(0.3);
});

test('the numbers of an effect change without making it again', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await connectChain(page, [['postprocess/Bloom', { strength: 0.2, threshold: 0.3 }]]);
    const [same, other] = await page.evaluate(() => {
        const target = vik.app.graph.shader_target;
        const write = (strength) => {
            chain[1].properties.strength = strength;
            return target.createLive(vik.app.graph.generateShader(target));
        };
        const [a, b] = [write(0.2), write(2)];
        return [a.material_code === b.material_code, a.values.join() !== b.values.join()];
    });
    expect([same, other]).toEqual([true, true]);
    await look(page, 'before');
    await page.evaluate(() => vik.app.compiler.compile(true, true));
    await look(page, 'after');
    expect(await compare(page, 'before', 'after')).toBeGreaterThan(1);
});

test('the values of a file can not make it slow', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await connectChain(page, [['postprocess/Blur', { size: 1e9 }], ['postprocess/Antialiasing', { mode: 'alert(1)' }]]);
    await editor.expectCompiled();
    const { material_code } = await page.evaluate(() => vik.app.graph.shader_output);
    expect(Number(/screenBlur\(.*, ([\d.]+), [\d.]+\);/.exec(material_code)[1])).toBeLessThan(20);
    expect(material_code).not.toContain('alert');
});

test('the images of an effect are freed with it', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await page.evaluate(async () => {
        vik.app.graph.show_previews = false;
        const { RenderPipeline } = await import('three/webgpu');
        const { render } = RenderPipeline.prototype;
        RenderPipeline.prototype.render = function () {
            window.renderer = this.renderer;
            return render.call(this);
        };
    });
    const all = ['AmbientOcclusion', 'DepthOfField', 'Bloom', 'Blur', 'ToneMapping', 'Antialiasing'].map((name) => [`postprocess/${name}`, { mode: name === 'Antialiasing' ? 'SMAA' : 'AgX' }]);
    const count = async (chain) => {
        await connectChain(page, chain);
        await look(page, 'now');
        return page.evaluate(() => renderer.info.memory.textures);
    };
    await count(all);
    const before = [await count([]), await count(all)];
    expect(before[1]).toBeGreaterThan(before[0] + 10);
    for (let i = 0; i < 2; ++i) expect([await count([]), await count(all)]).toEqual(before);
});

test('it says what other engines can not have', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    const check = async (...chain) => {
        await connectChain(page, chain.map((item) => [item].flat()).map(([type, slot]) => [type.includes('/') ? type : `postprocess/${type}`, {}, slot]), false);
        return page.evaluate(() => vik.app.graph.getPortabilityWarnings().map(({ node, reason }) => `${node.title}: ${reason}`));
    };
    const [grey, invert] = ['color/Desaturate', 'math/OneMinus'];
    expect(await check()).toEqual([]);
    expect(await check(grey, 'Blur')).toEqual([]);
    expect(await check(grey, 'AmbientOcclusion', 'DepthOfField', 'Bloom', 'ToneMapping', 'Antialiasing', invert)).toEqual([]);
    expect(await check('Bloom', 'tools/Reroute', 'ToneMapping')).toEqual([]);
    expect(await check('ToneMapping', 'Bloom')).toEqual(['Bloom: it has to be before ToneMapping']);
    expect(await check('Bloom', 'Bloom')).toEqual(['Bloom: there can be only one Bloom']);
    expect(await check('DepthOfField', grey, 'ToneMapping')).toEqual(['ToneMapping: there can not be other nodes between DepthOfField and ToneMapping']);
    expect(await check('Bloom', 'Blur', 'ToneMapping')).toEqual(['ToneMapping: there can not be other nodes between Bloom and ToneMapping']);
    expect(await check(['Bloom', 1])).toEqual(['Bloom: only its color can be used, not "glow"']);
    // the image before it, mixed after it
    await check('Bloom', 'math/Mix');
    await page.evaluate(() => chain[0].connect(0, chain[2], 1));
    expect(await page.evaluate(() => vik.app.graph.getPortabilityWarnings().map(({ node, reason }) => `${node.title}: ${reason}`))).toEqual(['SceneColor: the image before Bloom can not be read after it']);

    await connectChain(page, [['postprocess/ToneMapping'], ['postprocess/Bloom']]);
    await page.evaluate(() => vik.app.inspector.select(chain[2]));
    await expect(page.locator('#portability')).toContainText('only three.js can have it in this place. For engines like Unity or Unreal, it has to be before ToneMapping');
    await page.evaluate(() => vik.app.inspector.select(chain[1]));
    await expect(page.locator('#portability')).toHaveCount(0);
    await editor.expectCompiled(); // it is not an error here
});

test('the settings of an effect are in the file, the link and Undo', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await waitForHistory(page);
    const read = () => page.evaluate(() => vik.app.graphs.postprocess.findNodesByType('postprocess/ToneMapping').map(({ properties }) => [properties.mode, properties.exposure]));
    expect(await read()).toEqual([['ACES Filmic', 1.2]]);
    await page.evaluate(() => {
        const node = vik.app.graph.findNodesByType('postprocess/ToneMapping')[0];
        Object.assign(node.properties, { mode: 'AgX', exposure: 2 });
        vik.app.compiler.compile(true, true);
    });
    await waitForHistory(page);
    const { url } = await page.evaluate(() => vik.app.files.createLink());
    await page.evaluate(() => vik.app.history.undo());
    expect(await read()).toEqual([['ACES Filmic', 1.2]]);
    await page.evaluate((url) => vik.app.files.openLink(url), url);
    expect(await read()).toEqual([['AgX', 2]]);
    await editor.expectCompiled();
});

test('an effect that a target does not have is an error with its name', async ({ editor, page }) => {
    await editor.open('glow.json');
    expect(await page.evaluate(() => {
        const target = { ...vik.app.graph.shader_target, label: 'Another engine', screen_effects: ['tone', 'antialiasing'] };
        try {
            return vik.app.graph.generateShader(target);
        } catch (error) {
            return error.message;
        }
    })).toBe('Bloom does not work in Another engine');
});

test('an agent gets the nodes of a post-process', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    const run = (name, input = {}) => page.evaluate(async ([name, input]) => (await vik.agent.run(name, input)).result, [name, input]);
    const { nodes, guide } = await run('list_nodes');
    expect(Object.keys(nodes.core)).toEqual(['postprocess/ScreenOutput']);
    expect(nodes.postprocess).toHaveProperty(['postprocess/SceneColor']);
    expect(guide[0]).toContain('post-process');
    expect(await run('edit_graph', { changes: [
        { do: 'add', name: 'Grey', type: 'color/Desaturate', inputs: { color: 'Scene.color' } },
        { do: 'set', node: 'Output', inputs: { color: 'Grey.color' } },
    ] })).toMatchObject({ done: true, compiles: true });
    expect((await run('edit_graph', { changes: [{ do: 'add', name: 'Edge', type: 'math/Fresnel' }] })).error).toContain('math/Fresnel');
});

test('the light of the scene is also the one of the grey material', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    // how bright the preview is with the light in front and behind
    const [front, back] = await page.evaluate(async () => {
        Object.assign(vik.app.preview.view, { show_grid: false, show_skybox: false });
        const values = [];
        for (const z of [1, -1]) {
            Object.assign(vik.app.document.scene_properties, { light_dir_x: 0, light_dir_y: 0, light_dir_z: z });
            for (let i = 0; i < 2; ++i) await new Promise(requestAnimationFrame); // the scene is drawn once in each frame
            const { data } = (await vik.app.capturePreview(64, true)).getContext('2d').getImageData(0, 0, 64, 32);
            values.push(data.reduce((sum, value) => sum + value, 0) / data.length);
        }
        return values;
    });
    expect(front).toBeGreaterThan(back + 10);
});

test('an agent can change each graph, also the one that is not seen', async ({ editor, page }) => {
    await editor.open('snow.json');
    const run = (name, input = {}) => page.evaluate(async ([name, input]) => (await vik.agent.run(name, input)).result, [name, input]);
    const graph = 'postprocess';
    const { material } = await types(page);
    expect(await run('get_graph')).toMatchObject({ graph: 'material' });
    expect((await run('get_graph', { graph })).nodes.map(({ type }) => type)).toEqual(untouched);
    expect(await run('edit_graph', { graph, changes: [
        { do: 'add', name: 'Grey', type: 'color/Desaturate', inputs: { color: 'Scene.color' } },
        { do: 'set', node: 'Output', inputs: { color: 'Grey.color' } },
    ] })).toMatchObject({ done: true, graph, compiles: true });
    expect(await types(page)).toEqual({ material, postprocess: ['color/Desaturate', ...untouched] });
    expect(await page.evaluate(() => vik.app.document.kind), 'the person stays where they were').toBe('material');
    expect((await run('look_at_nodes', { graph, nodes: ['Grey'] })).values).toMatchObject([{ node: 'Grey' }]);
    expect((await run('get_code', { graph })).parts[0].title).toBe('Post-process Code');
    expect((await run('get_code')).parts[0].title).toBe('Material Code');
    expect(await run('set_scene', { material: 'physical' })).toMatchObject({ done: true, graph: 'material', compiles: true });
    expect(await run('open_graph', { example: 'Vignette' })).toMatchObject({ done: true, graph });
    expect((await types(page)).material).toEqual(material);
    await editor.expectCompiled();
});

test('only a graph that gives the scene as it is changes nothing', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    expect(await page.evaluate(() => {
        const { graph, compiler } = vik.app;
        const [scene] = graph.findNodesByType('postprocess/SceneColor');
        const uv = LiteGraph.createNode('coordinates/TextureCoords');
        const results = [compiler.has_effect];
        graph.add(uv);
        results.push(compiler.has_effect); // it is not connected
        uv.connect(0, scene, 0);
        results.push(compiler.has_effect); // it reads another place
        scene.disconnectInput(0);
        graph.getOutputNode().disconnectInput(0);
        results.push(compiler.has_effect);
        return results;
    })).toEqual([false, false, true, true]);
});

test('without a graph in the address, Reactor core opens with its glow', async ({ editor, page }) => {
    await editor.open();
    const { mesh, nodes, post_process } = await page.evaluate(() => vik.app.document.getContent());
    expect(mesh).toBe('sphere');
    expect(nodes.map(({ title }) => title)).toContain('Plate mask');
    expect(post_process.nodes.find(({ type }) => type === 'postprocess/Bloom').properties.strength).toBe(0.8);
});

test('a post-process has its own author', async ({ editor, page }) => {
    await editor.open('pixelate.json');
    const sign = (name, author) => page.evaluate(([name, author]) => {
        const node = vik.app.graphs[name].getOutputNode();
        Object.assign(node.properties, { author, license: 'MIT' });
        vik.app.inspector.select(node);
    }, [name, author]);
    await sign('postprocess', 'Bob');
    await expect(page.locator('#credits')).toHaveText('Post-FX by Bob · MIT');
    await sign('material', 'Ana');
    await expect(page.locator('#credits > div')).toHaveText(['by Ana · MIT', 'Post-FX by Bob · MIT']);
    await sign('material', 'Bob'); // as in the gallery, where both have the same
    await expect(page.locator('#credits > div')).toHaveText(['by Bob · MIT']);
    const files = await page.evaluate(async () => (await vik.app.createExport({ format: 'postprocess' })).files.map(({ text }) => text));
    expect(files[0].startsWith('// Post-process. Author: Bob\n// Post-process. License: MIT https://opensource.org/license/mit\n//\n')).toBe(true);
});
