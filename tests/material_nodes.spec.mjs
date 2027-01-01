// Graphs used as nodes of other graphs.
import fs from 'node:fs';
import { test, expect } from './editor.mjs';

const folder = new URL('../graphs/', import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(new URL(`${name}.json`, folder), 'utf8'));
const LAVA = 'material:Lava';

// A graph with only the nodes of `build`, that gets the output node. It is saved and opened again, like a file.
async function buildGraph(editor, page, materials, build, argument) {
    await editor.open('empty_graph.json');
    await page.evaluate(({ materials, source, argument }) => {
        for (const node of [...testGraph._nodes]) if (node.type !== 'core/Output') testGraph.remove(node);
        const output = testGraph.findNodesByType('core/Output')[0];
        const add = (type, properties = {}) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            Object.assign(node.properties, properties);
            return node;
        };
        const addMaterial = (name) => {
            const node = add('materials/Material');
            node.setMaterial(testGraph.addMaterial(name, materials[name]));
            return node;
        };
        const slot = (name) => output.inputs.findIndex((input) => input.name === name);
        (0, eval)(`(${source})`)({ output, add, addMaterial, slot, argument });
        testGraph.updateExecutionOrder();
    }, { materials, source: build.toString(), argument });
    await editor.apply();
    return editor.expectCompiled();
}

// Changes the open graph for a node with `data`, connected to Output
async function useAsMaterial(editor, page, data) {
    await page.evaluate((data) => {
        const output = testGraph.findNodesByType('core/Output')[0];
        testGraph.removing = true; // only once, at the end
        for (const node of [...testGraph._nodes]) if (node !== output) testGraph.remove(node);
        const node = LiteGraph.createNode('materials/Material');
        testGraph.add(node);
        node.setMaterial(testGraph.addMaterial('Inside', data));
        node.connect(0, output, output.inputs.findIndex((input) => input.name === 'material'));
        testGraph.removing = false;
        testGraph.updateExecutionOrder();
    }, data);
    await editor.apply();
    return editor.expectCompiled();
}

// The lines of the code without the names of its variables. Their order can be another one.
function getShape({ vertex, fragment }) {
    return [vertex, fragment].map((code) => code.split('\n').map((line) => line.trim().replace(/\b[a-zA-Z]\w*_\w+\b/g, (name) =>
        (/^(u|v|gl|view|light|half|reflect|refraction|specular|diffuse|ambient|spec)_/.test(name) ? name : name.replace(/_.*/, '')))).filter(Boolean).sort());
}

test('a material gives the same shader as its own graph', async ({ editor, page }) => {
    for (const name of ['lava', 'material', 'stylized_water', 'grass', 'wobbly_ball', 'fake_volume', 'hologram']) {
        const data = read(name);
        await editor.open(`${name}.json`);
        const original = await editor.expectCompiled();
        expect(getShape(await useAsMaterial(editor, page, data)), name).toEqual(getShape(original));
    }
});

test('a material looks the same as its own graph', async ({ editor, page }) => {
    // it does not move, to compare the pictures
    const still = (data) => {
        data.nodes.forEach((node) => { if (/inner speed|outter speed/.test(node.properties.global_name)) node.properties.value = 0; });
        return data;
    };
    const picture = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const source = document.getElementById('preview_canvas');
        const copy = document.createElement('canvas');
        copy.width = copy.height = 64;
        const context = copy.getContext('2d');
        context.drawImage(source, 0, 0, 64, 64);
        resolve([...context.getImageData(0, 0, 64, 64).data]);
    }))));
    const lava = still(read('lava'));
    await page.route('**/graphs/lava.json', (route) => route.fulfill({ json: lava }));
    await editor.open('lava.json');
    await editor.expectCompiled();
    await page.waitForTimeout(300);
    const original = await picture();
    await useAsMaterial(editor, page, lava);
    await page.waitForTimeout(300);
    const used = await picture();
    const difference = original.reduce((sum, value, i) => sum + Math.abs(value - used[i]), 0) / original.length;
    expect(Math.max(...original.filter((value, i) => i % 4 === 0))).toBeGreaterThan(60); // something is seen
    expect(difference).toBeLessThan(0.5);
});

test('a material is dragged from the palette', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await editor.dragFromPalette(LAVA, 250, 200);
    await expect.poll(() => page.evaluate(() => testGraph.findNodesByType('materials/Material').length)).toBe(1);
    expect(await page.evaluate(() => {
        const node = testGraph.findNodesByType('materials/Material')[0];
        return { title: node.title, outputs: node.outputs.map(({ name }) => name), inputs: node.inputs.map(({ name }) => name) };
    })).toEqual({ title: 'Lava', outputs: ['material', 'albedo', 'specular'], inputs: ['UVs'] });
    for (const name of ['inner speed', 'outter speed', 'lava texture']) await expect(editor.property(name)).toBeVisible();
    // the search also finds them
    await page.locator('#palette .search').fill('lava b');
    await expect(page.locator('#palette [id="material:Lava_blocks"]')).toBeVisible();
    await expect(page.locator(`#palette [id="${LAVA}"]`)).toBeHidden();
    await expect(page.locator('#palette [id="materials/MeshNormal"]')).toHaveCount(0);
});

test('each node has its own values, that change without compiling', async ({ editor, page }) => {
    await buildGraph(editor, page, { Lava: read('lava') }, ({ output, add, addMaterial, slot }) => {
        const a = addMaterial('Lava');
        const b = addMaterial('Lava');
        a.properties['inner speed'] = 0.25;
        b.properties['inner speed'] = 0.5;
        const mix = add('materials/MaterialMix');
        a.connect(0, mix, 0);
        b.connect(0, mix, 1);
        mix.connect(0, output, slot('material'));
    });
    const values = () => page.evaluate(() => Object.values(testGraph.shader_output.globals)
        .filter(({ name }) => /inner_speed/i.test(name)).map((global) => EZShaderLib.getGlobalValue(global)).sort());
    expect(await values()).toEqual([0.25, 0.5]);

    const before = await page.evaluate(() => {
        window.before = testGraph.shader_output;
        const node = testGraph.findNodesByType('materials/Material')[0];
        const row = { name: 'inner speed' };
        vik.app.setNodeProperty(node, row, 0.75);
        return window.before === testGraph.shader_output;
    });
    expect(before).toBe(true);
    expect(await values()).toEqual([0.5, 0.75]);
});

test('UVs move the whole material', async ({ editor, page, renderer }) => {
    for (const name of ['Lava', 'Checkers', 'Stylized_water']) {
        const { fragment } = await buildGraph(editor, page, { [name]: read(name.toLowerCase()) }, ({ output, add, addMaterial, slot, argument }) => {
            const node = addMaterial(argument);
            const uvs = add('coordinates/TextureCoords', { UTiling: 7 });
            uvs.connect(0, node, 0);
            node.connect(0, output, slot('material'));
        }, name);
        // nothing else reads the ones of the mesh
        const body = fragment.slice(fragment.indexOf(renderer === 'three-nodes' ? 'const v_coord' : 'void main'));
        const reads = body.split('\n').filter((line) => /\bv_coord\b/.test(line) && !/const v_coord|vec2 v_coord|duv[12]/.test(line));
        expect(reads.length, name).toBeGreaterThan(0);
        expect(reads.filter((line) => !line.includes('7.000')), name).toEqual([]);
    }
});

test('materials with different outputs are mixed', async ({ editor, page }) => {
    const materials = { Lava: read('lava'), Material: read('material'), Ball: read('wobbly_ball'), Grass: read('grass'), Water: read('stylized_water') };
    const pairs = [['Lava', 'Material'], ['Material', 'Lava'], ['Ball', 'Lava'], ['Grass', 'Ball'], ['Water', 'Material'], ['Lava', null], [null, null]];
    for (const pair of pairs) {
        await buildGraph(editor, page, materials, ({ output, add, addMaterial, slot, argument }) => {
            const mix = add('materials/MaterialMix');
            argument.forEach((name, i) => { if (name) addMaterial(name).connect(0, mix, i); });
            const noise = add('procedural/Noise');
            noise.connect(0, mix, 2);
            mix.connect(0, output, slot('material'));
        }, pair);
    }
});

test('the two ends of the mix are the two materials', async ({ editor, page }) => {
    const plain = (color) => {
        const data = read('empty_graph');
        const output = data.nodes.find(({ type }) => type === 'core/Output');
        data.nodes = [output, { id: 900, type: 'constants/Color', pos: [0, 0], size: [100, 30], flags: {}, properties: { color, is_global: true, global_name: 'tint' },
            outputs: [{ name: 'color', type: 'vec4', types: { vec4: 1 }, links: [1] }] }];
        output.inputs.forEach((input) => { input.link = null; });
        output.inputs[0].link = 1;
        data.links = [[1, 900, 0, output.id, 0, 'vec4']];
        return data;
    };
    for (const [alpha, channel] of [[0, 0], [1, 2]]) {
        await buildGraph(editor, page, { Red: plain('#ff0000'), Blue: plain('#0000ff') }, ({ output, add, addMaterial, slot, argument }) => {
            const mix = add('materials/MaterialMix', { alpha: argument });
            addMaterial('Red').connect(0, mix, 0);
            addMaterial('Blue').connect(0, mix, 1);
            mix.connect(0, output, slot('material'));
        }, alpha);
        await page.waitForTimeout(200);
        const color = await editor.previewColor();
        expect(color[channel], `${color}`).toBeGreaterThan(color[2 - channel] + 30);
    }
});

test('a single output can replace the one of the material', async ({ editor, page, renderer }) => {
    const { fragment } = await buildGraph(editor, page, { Lava: read('lava') }, ({ output, add, addMaterial, slot }) => {
        const node = addMaterial('Lava');
        node.connect(0, output, slot('material'));
        const color = add('constants/Color', { color: '#00ff00' });
        color.connect(0, output, 0);
        const mix = add('math/Mix');
        node.connect(1, mix, 0); // it can also be used alone
        color.connect(0, mix, 1);
        mix.connect(0, output, 2);
    });
    expect(fragment).toMatch(renderer === 'three-nodes' ? /colorNode = vec4_\d+\.xyz/ : /diffuse_color = vec4_\d+\.xyz/);
});

test('a material can be inside another, and it is saved with the graph', async ({ editor, page }) => {
    const build = ({ output, add, addMaterial, slot, argument }) => {
        const mix = add('materials/MaterialMix');
        addMaterial(argument[0]).connect(0, mix, 0);
        addMaterial(argument[1]).connect(0, mix, 1);
        mix.connect(0, output, slot('material'));
    };
    await buildGraph(editor, page, { Lava: read('lava'), Material: read('material') }, build, ['Lava', 'Material']);
    const inner = await page.evaluate(() => JSON.parse(JSON.stringify(testGraph.serialize())));
    expect(Object.keys(inner.materials).sort()).toEqual(['Lava', 'Material']);

    const shader = await buildGraph(editor, page, { Both: inner, Checkers: read('checkers') }, build, ['Both', 'Checkers']);
    await page.evaluate(() => testGraph.configure(JSON.parse(JSON.stringify(testGraph.serialize()))));
    await editor.apply();
    expect(await editor.expectCompiled()).toEqual(shader);

    // the ones that are not used are not saved
    expect(await page.evaluate(() => {
        testGraph.findNodesByType('materials/Material').forEach((node) => testGraph.remove(node));
        return testGraph.serialize().materials;
    })).toBeUndefined();
});

test('Update keeps the links and the values that were changed', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await editor.dragFromPalette(LAVA, 250, 200);
    await expect.poll(() => page.evaluate(() => testGraph.findNodesByType('materials/Material').length)).toBe(1);
    await page.evaluate(() => {
        const node = testGraph.findNodesByType('materials/Material')[0];
        node.connect(1, testGraph.findNodesByType('core/Output')[0], 0);
        node.properties['outter speed'] = 0.5;
    });
    const changed = read('lava');
    changed.nodes.forEach(({ properties }) => {
        if (properties.global_name === 'inner speed') properties.value = 0.33;
        if (properties.global_name === 'outter speed') properties.value = 0.44;
    });
    await page.route('**/graphs/lava.json', (route) => route.fulfill({ json: changed }));
    await page.evaluate(() => LGraphMaterial.actions.update(testGraph.findNodesByType('materials/Material')[0]));
    await expect.poll(() => page.evaluate(() => testGraph.findNodesByType('materials/Material')[0].properties['inner speed'])).toBe(0.33);
    expect(await page.evaluate(() => {
        const node = testGraph.findNodesByType('materials/Material')[0];
        return [node.properties['outter speed'], node.outputs[1].links.length];
    })).toEqual([0.5, 1]);
    await editor.apply();
    await editor.expectCompiled();
});

test('a material comes from a file', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const file = (name, content) => ({ name, mimeType: 'application/json', buffer: Buffer.from(content) });
    const choose = async (action, chosen) => {
        const [chooser] = await Promise.all([page.waitForEvent('filechooser'), action()]);
        await chooser.setFiles(chosen);
    };
    const open = () => page.locator('#material_file').click();
    await choose(open, file('mine.json', JSON.stringify(read('lava'))));
    const titles = () => page.evaluate(() => testGraph.findNodesByType('materials/Material').map(({ title }) => title));
    await expect.poll(titles).toEqual(['mine']);
    await choose(open, file('mine.json', JSON.stringify(read('checkers')))); // another one with the same name
    await expect.poll(titles).toEqual(['mine', 'mine 2']);

    // it asks for the file again
    await choose(() => page.evaluate(() => { LGraphMaterial.actions.update(testGraph.findNodesByType('materials/Material')[0]); }),
        file('mine.json', JSON.stringify(read('wobbly_ball'))));
    await expect.poll(() => page.evaluate(() => testGraph.findNodesByType('materials/Material')[0].outputs.map(({ name }) => name))).toContain('vertex offset');

    await choose(open, file('wrong.json', '{"nodes": []}'));
    await expect(page.getByText('wrong.json could not be used as a material')).toBeVisible();
});

test('Turn into nodes does not change the shader', async ({ editor, page }) => {
    const materials = { Lava: read('lava'), Material: read('material') };
    const before = await buildGraph(editor, page, materials, ({ output, add, addMaterial, slot }) => {
        const mix = add('materials/MaterialMix');
        const lava = addMaterial('Lava');
        lava.properties['inner speed'] = 0.25;
        lava.connect(0, mix, 0);
        addMaterial('Material').connect(0, mix, 1);
        mix.connect(0, output, slot('material'));
    });
    await page.evaluate(() => LGraphMaterial.actions.turnIntoNodes(testGraph.findNodesByType('materials/Material')[0]));
    await editor.apply();
    const after = await editor.expectCompiled();
    expect(after.fragment.split('\n').length).toBe(before.fragment.split('\n').length);
    expect(await page.evaluate(() => ({
        materials: testGraph.findNodesByType('materials/Material').map(({ title }) => title),
        mixes: testGraph.findNodesByType('materials/MaterialMix').length,
        groups: testGraph._groups.map(({ title }) => title),
        speed: Object.values(testGraph.shader_output.globals).filter(({ name }) => /inner_speed/i.test(name)).map((global) => EZShaderLib.getGlobalValue(global)),
    }))).toEqual({ materials: ['Material'], mixes: 0, groups: ['Lava'], speed: [0.25] });
});

test('a material is not a value', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    expect(await page.evaluate((lava) => {
        const node = LiteGraph.createNode('materials/Material');
        testGraph.add(node);
        node.setMaterial(testGraph.addMaterial('Lava', lava));
        const mix = LiteGraph.createNode('math/Mix');
        testGraph.add(mix);
        node.connect(0, mix, 0);
        node.connect(0, testGraph.findNodesByType('core/Output')[0], 0);
        return [mix.inputs[0].link, node.outputs[0].links?.length || 0];
    }, read('lava'))).toEqual([null, 0]);
});

test('a file can not fill the memory with materials inside of materials', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const message = await page.evaluate((lava) => {
        let data = lava;
        for (let i = 0; i < 12; ++i) {
            const graph = new ShaderGraph();
            graph.is_temporary = true;
            const output = LiteGraph.createNode('core/Output');
            const mix = LiteGraph.createNode('materials/MaterialMix');
            graph.add(output);
            graph.add(mix);
            const key = graph.addMaterial('Level', data);
            for (const slot of [0, 1]) {
                const node = LiteGraph.createNode('materials/Material');
                graph.add(node);
                node.setMaterial(key);
                node.connect(0, mix, slot);
            }
            mix.connect(0, output, 19);
            data = JSON.parse(JSON.stringify(graph.serialize()));
        }
        const graph = ShaderGraph.createTemporary(data);
        try {
            graph.generateShader(EZShaderLib.targets.three);
        } catch (error) {
            return error.message;
        }
        return null;
    }, read('lava'));
    expect(message).toContain('too many nodes');
});
