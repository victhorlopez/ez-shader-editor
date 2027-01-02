import fs from 'node:fs';
import { test, expect, canDraw, only_node_materials, useMenu } from './editor.mjs';

// The images inside the nodes.
// Adds nodes, {name: [type, properties]}, and links, [from, slot, to, slot]. Returns their ids by name.
function build(page, nodes, links) {
    return page.evaluate(([nodes, links]) => {
        const made = {};
        let x = 0;
        for (const [name, [type, properties]] of Object.entries(nodes)) {
            made[name] = LiteGraph.createNode(type);
            Object.assign(made[name].properties, properties);
            made[name].pos = [20 + 170 * x++, 60];
            testGraph.add(made[name]);
        }
        for (const [from, slot, to, input] of links) made[from].connect(slot, made[to], input);
        vik.app.compiler.compile(true, true);
        return Object.fromEntries(Object.entries(made).map(([name, node]) => [name, node.id]));
    }, [nodes, links]);
}

// Color in the middle of the image of a node, or null without an image
function getColor(page, id) {
    return page.evaluate((id) => {
        const image = vik.app.previews.getImage(testGraph.getNodeById(id));
        return image && [...image.getContext('2d').getImageData(image.width / 2, image.height / 2, 1, 1).data].slice(0, 3);
    }, id);
}

const isNear = (color, expected) => !!color && color.every((value, i) => Math.abs(value - expected[i]) < 12);
const expectColor = (page, id, expected) => expect.poll(async () => isNear(await getColor(page, id), expected), { message: `${expected}` }).toBe(true);

const mix = [{ red: ['constants/Color', { color: '#ff0000' }], blue: ['constants/Color', { color: '#0000ff' }], mix: ['math/Mix', { alpha: 0.5 }],
    double: ['math/Mul', { B: 0 }] }, [['red', 0, 'mix', 0], ['blue', 0, 'mix', 1], ['mix', 0, 'double', 0]]];

test('a mix shows its color, without being connected to Output', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    const ids = await build(page, ...mix);
    const half = renderer === 'three' ? 128 : 188; // the node materials mix linear colors
    await expectColor(page, ids.mix, [half, 0, half]);
    await expectColor(page, ids.double, [0, 0, 0]);
    expect(await getColor(page, ids.red)).toBe(null); // the node already has the color

    // the nodes after the one that changes also change
    await page.evaluate((ids) => {
        testGraph.getNodeById(ids.mix).properties.alpha = 0;
        testGraph.getNodeById(ids.double).properties.B = 1;
        vik.app.compiler.compile(true, true);
    }, ids);
    await expectColor(page, ids.mix, [255, 0, 0]);
    await expectColor(page, ids.double, [255, 0, 0]);
});

test('the preview of the material does not change', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const before = await editor.previewColor();
    const ids = await build(page, ...mix);
    await expect.poll(() => getColor(page, ids.mix)).not.toBe(null);
    expect(isNear(await editor.previewColor(), before)).toBe(true);
});

test('each node can hide its preview, and it is saved', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const ids = await build(page, ...mix);
    await expect.poll(() => getColor(page, ids.mix)).not.toBe(null);
    const getState = () => page.evaluate((id) => {
        const node = testGraph.getNodeById(id);
        const saved = node.serialize();
        return { height: node.size[1], saved: saved.size[1], hidden: !!saved.flags.hide_preview };
    }, ids.mix);
    const shown = await getState();
    expect(shown.hidden).toBe(false);
    expect(shown.height).toBeGreaterThan(shown.saved + 100);

    // the eye in the title, without the buttons of the graph over it
    await page.evaluate(() => {
        testGraph.list_of_graphcanvas[0].ds.offset[1] += 100;
        vik.app.graph_view.draw();
    });
    const box = await page.locator('canvas#graph').boundingBox();
    const [x, y] = await page.evaluate((id) => {
        const node = testGraph.getNodeById(id);
        return testGraph.list_of_graphcanvas[0].convertOffsetToCanvas([node.pos[0] + node.size[0] - 12, node.pos[1] - 15]);
    }, ids.mix);
    await page.mouse.click(box.x + x, box.y + y);
    await expect.poll(getState).toEqual({ height: shown.saved, saved: shown.saved, hidden: true });
    await expect.poll(() => getColor(page, ids.mix)).toBe(null);
    await expect.poll(() => getColor(page, ids.double)).not.toBe(null); // the others stay

    const opened = await page.evaluate((id) => {
        testGraph.configure(JSON.parse(JSON.stringify(testGraph.serialize())));
        vik.app.graph_view.draw();
        return !!testGraph.getNodeById(id).flags.hide_preview;
    }, ids.mix);
    expect(opened).toBe(true);
    expect((await getState()).height).toBe(shown.saved);

    await page.evaluate((id) => testGraph.list_of_graphcanvas[0].getNodeMenuOptions(testGraph.getNodeById(id))
        .find((option) => option?.content === 'Show preview').callback(), ids.mix);
    await expect.poll(getState).toEqual(shown);
    await expect.poll(() => getColor(page, ids.mix)).not.toBe(null);
});

test('the button hides all of them, and it is remembered', async ({ editor, page }) => {
    await editor.open('checkers.json');
    const count = () => page.evaluate(() => testGraph._nodes.filter((node) => vik.app.previews.getImage(node)).length);
    await expect.poll(count).toBeGreaterThan(3);
    await useMenu(page, 'node_previews');
    await expect.poll(count).toBe(0);
    expect(await page.evaluate(() => testGraph._nodes.every((node) => !node.preview_height))).toBe(true);
    await editor.open('checkers.json');
    expect(await count()).toBe(0);
    await useMenu(page, 'node_previews');
    await expect.poll(count).toBeGreaterThan(3);
});

test('only what depends on the time is drawn again', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const ids = await build(page, { time: ['constants/Time', {}], wave: ['math/Sin', {}], uvs: ['coordinates/TextureCoords', {}], floor: ['math/Floor', {}] },
        [['time', 0, 'wave', 0], ['uvs', 0, 'floor', 0]]);
    await expect.poll(() => getColor(page, ids.wave)).not.toBe(null);
    await expect.poll(() => getColor(page, ids.floor)).not.toBe(null);
    const first = await getColor(page, ids.wave);
    await expect.poll(async () => isNear(await getColor(page, ids.wave), first)).toBe(false);
});

const addMaterial = (page, graph, title) => page.evaluate(([graph, title]) => {
    const node = LiteGraph.createNode('materials/Material');
    testGraph.add(node);
    node.setMaterial(testGraph.addMaterial(title, graph));
    node.title = title;
    node.pos = [20 + 200 * testGraph._nodes.length, 60];
    vik.app.compiler.compile(true, true);
    return node.id;
}, [graph, title]);

// A graph with only a global color
async function getPlainGraph(page, color) {
    return page.evaluate((color) => {
        testGraph.clear();
        const [output, node] = ['core/Output', 'constants/Color'].map((type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        });
        Object.assign(node.properties, { color, is_global: true, global_name: 'tint' });
        node.callbackIsGlobal();
        node.connect(0, output, 0);
        const data = JSON.parse(JSON.stringify(testGraph.serialize()));
        testGraph.clear();
        testGraph.add(LiteGraph.createNode('core/Output'));
        return data;
    }, color);
}

test('the materials show what they are, with light', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const [red, blue] = [await getPlainGraph(page, '#ff0000'), await getPlainGraph(page, '#0000ff')];
    const ids = [await addMaterial(page, red, 'Red'), await addMaterial(page, blue, 'Blue')];
    const mix = await page.evaluate((ids) => {
        const mix = LiteGraph.createNode('materials/MaterialMix');
        testGraph.add(mix);
        mix.pos = [820, 60];
        const was_visible = mix.hasPreview();
        ids.forEach((id, i) => testGraph.getNodeById(id).connect(0, mix, i));
        mix.properties.alpha = 0;
        vik.app.compiler.compile(true, true);
        return { id: mix.id, was_visible };
    }, ids);
    expect(mix.was_visible, 'there is nothing to mix').toBe(false);
    await page.evaluate(() => vik.app.graph_view.zoomToFit());
    const getMain = async (id) => {
        const color = await getColor(page, id);
        return color && ['red', 'green', 'blue'][color.indexOf(Math.max(...color))];
    };
    await expect.poll(() => getMain(ids[0])).toBe('red');
    await expect.poll(() => getMain(ids[1])).toBe('blue');
    await expect.poll(() => getMain(mix.id)).toBe('red');

    // the light comes from the right: a value would be the same everywhere
    const getSides = () => page.evaluate((id) => {
        const image = vik.app.previews.getImage(testGraph.getNodeById(id));
        return [0.3, 0.7].map((x) => image.getContext('2d').getImageData(image.width * x, image.height / 2, 1, 1).data[0]);
    }, ids[0]);
    const [left, right] = await getSides();
    expect(right).toBeGreaterThan(left + 10);
    await page.evaluate(() => { vik.app.graph.scene_properties.light_dir_x = -1; vik.app.compiler.compile(true, true); });
    await expect.poll(async () => { const [left, right] = await getSides(); return left > right + 10; }).toBe(true);

    await page.evaluate(([id, mix]) => {
        testGraph.getNodeById(id).properties.tint = '#00ff00';
        testGraph.getNodeById(mix).properties.alpha = 1;
        vik.app.compiler.compile(true, true);
    }, [ids[0], mix.id]);
    await expect.poll(() => getMain(ids[0])).toBe('green');
    await expect.poll(() => getMain(mix.id)).toBe('blue');
});

test('a node stays in its group when its image makes it taller', async ({ editor, page }) => {
    await editor.open('lava_rock.json'); // its groups were made without the images of the materials
    const groups = await page.evaluate(() => vik.app.graph._groups.map(({ title, _bounding: [x, y, width, height] }) => [title, vik.app.graph._nodes
        .filter(({ pos, size }) => pos[0] >= x && pos[1] >= y && pos[0] + size[0] <= x + width && pos[1] + size[1] <= y + height).map(({ title }) => title).sort()]));
    expect(Object.fromEntries(groups)).toMatchObject({ Materials: ['Lava', 'Stones'], Mix: ['MaterialMix'] });
});

// SceneDepth and a Mul, so the value fits in a color
async function buildDepth(page, mode, factor) {
    await page.evaluate(() => { vik.app.preview.view.mesh = 'pool'; });
    return build(page, { depth: ['coordinates/SceneDepth', { mode }], mul: ['math/Mul', { B: factor }] }, [['depth', 0, 'mul', 0]]);
}

const toLinear = (value) => value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4;

test('SceneDepth shows the depth of the scene, seen by its camera', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes', 'the raw shader can not read the scene');
    await editor.open('empty_graph.json');
    for (const [mode, factor, near, far] of [['From camera', 0.1, 3.5, 6.5], ['Camera 0-1', 100, 0.0034, 0.0064], ['Behind surface', 0.5, 0.53, 0.55]]) {
        await page.evaluate(() => testGraph.clear());
        const { depth, mul } = await buildDepth(page, mode, factor);
        const read = async () => toLinear((await getColor(page, mul))?.[0] ?? 0) / factor;
        const move = (k) => page.evaluate((k) => { vik.app.preview.view.camera = [0, 0.5 + 1.5 * k, 2.6 * k]; }, k);
        await expect.poll(() => getColor(page, depth)).not.toBe(null);
        // the point that is seen is the same, from 3 and from 6. What is between the surface and the sand does not change
        for (const [k, expected] of [[1, near], [2, far]]) {
            await move(k);
            await expect.poll(async () => Math.abs(await read() - expected) / expected, `${mode}, ${expected}`).toBeLessThan(0.07);
        }
    }
});

test('the depth is seen in a graph that was just opened', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes', 'the raw shader can not read the scene');
    // without editor.open, that compiles again
    await page.goto(`/?renderer=three-nodes${editor.backend ? `&backend=${editor.backend}` : ''}&graph=stylized_water.json`);
    // how many different greys the image has: it is empty without the mesh
    const count = () => page.evaluate(() => {
        const node = vik.app.graph?.findNodesByType('coordinates/SceneDepth')[0];
        const image = node && vik.app.previews.getImage(node);
        if (!image) return 0;
        const { data } = image.getContext('2d').getImageData(0, 0, image.width, image.height);
        return new Set(data.filter((value, i) => i % 4 === 0)).size;
    });
    // the nodes are compiled one after another, with about 20 before it: without a cache it can be more than 5 seconds
    await expect.poll(count, { timeout: 20000 }).toBeGreaterThan(20);
});

test('SceneDepth is only far in the raw shader, and has no image', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three');
    await editor.open('empty_graph.json');
    const { depth, mul } = await buildDepth(page, 'Camera 0-1', 0.5);
    await expectColor(page, mul, [128, 128, 128]);
    expect(await getColor(page, depth)).toBe(null);
});

test('the modes of SceneDepth compile in both shaders, and the older graphs have the first one', async ({ editor, page }) => {
    await editor.open('stylized_water.json');
    expect(await page.evaluate(() => testGraph.findNodesByType('coordinates/SceneDepth').map((node) => [node.properties.mode, node.options.mode.multichoice.length])))
        .toEqual([['Behind surface', 3]]);
    await editor.open('empty_graph.json');
    for (const mode of ['Behind surface', 'From camera', 'Camera 0-1']) {
        await page.evaluate((mode) => {
            testGraph.clear();
            const [output, depth] = ['core/Output', 'coordinates/SceneDepth'].map((type) => {
                const node = LiteGraph.createNode(type);
                testGraph.add(node);
                return node;
            });
            depth.properties.mode = mode;
            depth.connect(0, output, output.inputs.findIndex((input) => input.name === 'emission'));
            depth.connect(0, output, output.inputs.findIndex((input) => input.name === 'vertex offset'));
            vik.app.compiler.compile(true, true);
        }, mode);
        await editor.expectCompiled();
    }
});

test('the preview of every palette node compiles', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    const missing = await page.evaluate(async () => {
        const types = Object.keys(LiteGraph.registered_node_types).filter((type) => !LiteGraph.registered_node_types[type].skip_list && vik.lib.ShaderGraph.acceptsNode('material', type));
        const nodes = [];
        types.forEach((type) => {
            const node = LiteGraph.createNode(type);
            if (!node.hasPreview) return;
            node.pos = [20, 60];
            testGraph.add(node);
            if (!node.hasPreview()) return;
            nodes.push(node);
            // something that it accepts in each input
            (node.inputs || []).forEach((input, slot) => {
                for (const source of ['coordinates/TextureCoords', 'coordinates/PixelNormalWS', 'constants/Color', 'constants/Number']) {
                    const other = LiteGraph.createNode(source);
                    testGraph.add(other);
                    if (other.connect(0, node, slot)) return;
                    testGraph.remove(other);
                }
            });
        });
        vik.app.compiler.compile(true, true);
        for (let i = 0; i < 200 && nodes.some((node) => !vik.app.previews.getImage(node)); ++i) await new Promise((resolve) => setTimeout(resolve, 50));
        return nodes.filter((node) => !vik.app.previews.getImage(node)).map((node) => node.type);
    });
    expect(missing).toEqual(renderer === 'three-nodes' ? [] : only_node_materials);
});

for (const file of fs.readdirSync('graphs').filter((name) => name.endsWith('.json'))) {
    test(`there is space for the previews: ${file}`, async ({ editor, page, renderer }) => {
        test.skip(!canDraw(renderer, file), 'only the node materials can draw it');
        await editor.open(file);
        const overlaps = await page.evaluate(() => {
            vik.app.graph_view.draw();
            const boxes = vik.app.graph._nodes.map(({ id, pos, size }) => ({ id, left: pos[0], top: pos[1] - 30, right: pos[0] + size[0], bottom: pos[1] + size[1] }));
            return boxes.flatMap((a, i) => boxes.slice(i + 1)
                .filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom).map((b) => `${a.id} ${b.id}`));
        });
        expect(overlaps).toEqual([]);
    });
}

// three.js makes only one program for all of them, and they are compiled at the same time
test('nodes with the same code have their own image', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    const names = ['one', 'two', 'three', 'four'];
    const nodes = Object.fromEntries(names.flatMap((name, i) => [[name, ['constants/Number', { value: i / 4 }]], [`${name}_copy`, ['math/Max', { B: 0 }]]]));
    const ids = await build(page, nodes, names.map((name) => [name, 0, `${name}_copy`, 0]));
    await page.evaluate(() => vik.app.graph_view.zoomToFit());
    for (const [i, name] of names.entries()) {
        const value = renderer === 'three' ? 255 * i / 4 : [0, 137, 188, 225][i];
        await expectColor(page, ids[`${name}_copy`], [value, value, value]);
    }
});
