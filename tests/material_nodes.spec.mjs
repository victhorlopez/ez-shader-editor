// Graphs used as nodes of other graphs.
import fs from 'node:fs';
import { test, expect, waitForMaterial } from './editor.mjs';

const folder = new URL('../graphs/', import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(new URL(`${name}.json`, folder), 'utf8'));
const MATERIAL = 'materials/Material';

// Drops a Material node, and chooses its graph
async function addFromPalette(editor, page, name) {
    await editor.dragFromPalette(MATERIAL, 250, 200);
    await expect.poll(() => page.evaluate(() => testGraph.findNodesByType('materials/Material').length)).toBe(1);
    await editor.property('graph').locator('button').click();
    await page.locator(`#popup-list #${name}`).click();
    await expect(editor.property('graph').locator('button')).toHaveText(name.replace(/_/g, ' '));
}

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

// The variables that the code calculates, without their names
function getValues({ vertex, fragment }) {
    return [vertex, fragment].map((code) => code.split('\n').map((line) => line.trim())
        .filter((line) => /^(const|float|vec[234]) [a-zA-Z]\w*_\w+ = /.test(line) && !/^const material_/.test(line))
        .map((line) => line.replace(/\b[a-zA-Z]\w*_\w+\b/g, (name) => (/^(u|v|gl|view|light|half|reflect|refraction|specular|diffuse|ambient|spec)_/.test(name)
            ? name.replace(/^(specular|normal)_of_.*/, '$1') : name.replace(/_.*/, '')))).sort());
}

for (const name of ['lava', 'material', 'stylized_water', 'grass', 'wobbly_ball', 'fake_volume', 'hologram']) {
    test(`a material calculates the same as its own graph, in a function: ${name}`, async ({ editor, page }) => {
        const data = read(name);
        await editor.open(`${name}.json`);
        const original = getValues(await editor.expectCompiled());
        const shader = await useAsMaterial(editor, page, data);
        const used = getValues(shader);
        original.forEach((lines, i) => {
            const mentions_output = (line) => /specular_|refraction_|diffuse_/.test(line); // these read what the function returns
            expect(used[i].filter((line) => !mentions_output(line)), name).toEqual(expect.arrayContaining(lines.filter((line) => !mentions_output(line))));
        });
        expect(shader.fragment, name).toMatch(/material_Inside\w*( = )?\(/);
    });
}

test('a material looks the same as its own graph', async ({ editor, page }) => {
    // it does not move, to compare the pictures
    const still = (data) => {
        data.nodes.forEach((node) => { if (/inner speed|outter speed/.test(node.properties.global_name)) node.properties.value = 0; });
        return data;
    };
    const picture = () => page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
        vik.app.preview.render(); // it can only be read just after it is drawn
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
    await waitForMaterial(page);
    const original = await picture();
    await useAsMaterial(editor, page, lava);
    await waitForMaterial(page);
    const used = await picture();
    const difference = original.reduce((sum, value, i) => sum + Math.abs(value - used[i]), 0) / original.length;
    expect(Math.max(...original.filter((value, i) => i % 4 === 0))).toBeGreaterThan(60); // something is seen
    expect(difference).toBeLessThan(0.5);
});

test('there is one Material node, and its graph is chosen in it', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    expect(await page.locator('#palette [id^="material"]').evaluateAll((items) => items.map(({ id }) => id))).toEqual([MATERIAL, 'materials/MaterialMix']);
    await addFromPalette(editor, page, 'Lava');
    const describe = () => page.evaluate(() => {
        const node = testGraph.findNodesByType('materials/Material')[0];
        return { title: node.title, outputs: node.outputs.map(({ name }) => name), inputs: node.inputs.map(({ name }) => name) };
    });
    expect(await describe()).toEqual({ title: 'Lava', outputs: ['material', 'albedo', 'specular'], inputs: ['UVs'] });
    for (const name of ['inner speed', 'outter speed', 'lava texture']) await expect(editor.property(name)).toBeVisible();

    // another graph: what both have stays connected, and the values of the first one are forgotten
    await page.evaluate(() => {
        const node = testGraph.findNodesByType('materials/Material')[0];
        node.properties['inner speed'] = 0.9;
        node.connect(0, testGraph.findNodesByType('core/Output')[0], 19);
        node.connect(1, testGraph.findNodesByType('core/Output')[0], 0);
    });
    await editor.property('graph').locator('button').click();
    await page.locator('#popup-list #Wobbly_ball').click();
    await expect(editor.property('graph').locator('button')).toHaveText('Wobbly ball');
    const ball = await describe();
    expect(ball.title).toBe('Wobbly ball');
    expect(ball.outputs).toContain('vertex offset');
    await expect(editor.property('inner speed')).toHaveCount(0);
    expect(await page.evaluate(() => {
        const node = testGraph.findNodesByType('materials/Material')[0];
        return [node.outputs[0].links.length, 'inner speed' in node.properties, Object.keys(testGraph.serialize().materials)];
    })).toEqual([1, false, ['Wobbly ball']]);
    await editor.apply();
    await editor.expectCompiled();
});

test('a double click on the node also chooses the graph', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await editor.dragFromPalette(MATERIAL, 250, 200);
    await expect.poll(() => page.evaluate(() => testGraph.findNodesByType('materials/Material').length)).toBe(1);
    await waitForMaterial(page); // both clicks have to be seen in less than 300 ms, and it is compiling
    const { x, y } = await editor.graphPoint({ type: MATERIAL });
    await page.mouse.dblclick(x, y + 20);
    await expect(page.getByRole('dialog', { name: 'Choose Material' })).toBeVisible();
});

test('a Material node without a graph gives nothing', async ({ editor, page }) => {
    await buildGraph(editor, page, { Lava: read('lava') }, ({ output, add, addMaterial, slot }) => {
        const mix = add('materials/MaterialMix');
        add('materials/Material').connect(0, mix, 0);
        addMaterial('Lava').connect(0, mix, 1);
        mix.connect(0, output, slot('material'));
    });
    await buildGraph(editor, page, {}, ({ output, add, slot }) => { add('materials/Material').connect(0, output, slot('material')); });
});

// A saved graph, made with the nodes that `build` adds
function makeGraph(page, build) {
    return page.evaluate((source) => {
        const graph = new vik.lib.ShaderGraph();
        graph.is_temporary = true;
        const output = LiteGraph.createNode('core/Output');
        graph.add(output);
        const add = (type, properties = {}) => {
            const node = LiteGraph.createNode(type);
            graph.add(node);
            Object.assign(node.properties, properties);
            return node;
        };
        (0, eval)(`(${source})`)({ output, add });
        return JSON.parse(JSON.stringify(graph.serialize()));
    }, build.toString());
}

const count = (text, pattern) => (text.match(pattern) || []).length;

test('each material has a function in the code', async ({ editor, page, renderer }) => {
    const { fragment } = await buildGraph(editor, page, { Lava: read('lava') }, ({ output, add, addMaterial, slot }) => {
        const mix = add('materials/MaterialMix');
        addMaterial('Lava').connect(0, mix, 0);
        const other = addMaterial('Lava');
        add('coordinates/TextureCoords', { UTiling: 7 }).connect(0, other, 0);
        other.connect(0, mix, 1);
        mix.connect(0, output, slot('material'));
    });
    const is_js = renderer === 'three-nodes';
    for (const name of ['Lava', 'Lava2']) {
        expect(count(fragment, new RegExp(is_js ? `const material_${name} = ` : `void material_${name}\\(`, 'g')), name).toBe(1);
        expect(count(fragment, new RegExp(is_js ? `} = material_${name}\\(` : `^ +material_${name}\\(`, 'gm')), name).toBe(1);
    }
    expect(fragment).toMatch(is_js ? /const material_Lava2 = \(uvs\)/ : /void material_Lava2\(vec2 uvs/);
});

test('a material with a normal that the rest of it reads has two functions', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    const data = await makeGraph(page, ({ output, add }) => {
        const image = add('texture/TextureSample', { name: 'ancientbrick_normal', texture_url: 'assets/textures/texture/ancientbrick_normal.jpg', texture_type: 'Tangent space' });
        image.connect(1, output, 1);
        const fresnel = add('math/Fresnel');
        fresnel.connect(0, output, 3);
        const mul = add('math/Mul');
        fresnel.connect(0, mul, 0);
        image.connect(1, mul, 1);
        mul.connect(0, output, 0);
    });
    const { fragment } = await buildGraph(editor, page, { Shiny: data }, ({ output, addMaterial, slot }) => {
        addMaterial('Shiny').connect(0, output, slot('material'));
    });
    const calls = fragment.slice(renderer === 'three-nodes' ? 0 : fragment.indexOf('void main'));
    const first = calls.search(/material_Shiny_normal\([^)]*\);/), change = calls.indexOf('normal = normalize(normal_of_Shiny'), second = calls.search(/material_Shiny\([^)]*\);/);
    expect(first).toBeGreaterThan(-1);
    expect(change).toBeGreaterThan(first);
    expect(second).toBeGreaterThan(change);
});

test('the outputs of a material can be used by any node', async ({ editor, page }) => {
    for (const use of ['height', 'height with UVs', 'branch', 'nested height', 'vertex']) {
        const inner = await (async () => {
            if (use !== 'nested height') return null;
            await editor.open('empty_graph.json');
            return page.evaluate((lava) => {
                const graph = new vik.lib.ShaderGraph();
                graph.is_temporary = true;
                const output = LiteGraph.createNode('core/Output'), node = LiteGraph.createNode('materials/Material'), bump = LiteGraph.createNode('procedural/HeightToNormal');
                const x = LiteGraph.createNode('gl/Vec3ToComps') || LiteGraph.createNode('math/Dot');
                [output, node, bump, x].forEach((other) => graph.add(other));
                node.setMaterial(graph.addMaterial('Lava', lava));
                node.connect(1, x, 0);
                if (x.inputs.length > 1) node.connect(1, x, 1);
                x.connect(0, bump, 0);
                x.connect(0, output, 3);
                bump.connect(0, output, 1);
                node.connect(1, output, 0);
                return JSON.parse(JSON.stringify(graph.serialize()));
            }, read('lava'));
        })();
        await buildGraph(editor, page, { Lava: read('lava'), Bumpy: inner || read('lava') }, ({ output, add, addMaterial, slot, argument: use }) => {
            const node = addMaterial(use === 'nested height' ? 'Bumpy' : 'Lava');
            if (use !== 'height') add('coordinates/TextureCoords', { UTiling: 7 }).connect(0, node, 0);
            node.connect(0, output, slot('material'));
            if (use === 'nested height') {
                const outside = add('procedural/HeightToNormal');
                node.connect(node.findOutputSlot('specular'), outside, 0); // the next pixel of the next pixel
                outside.connect(0, output, 1);
                return;
            }
            const dot = add('math/Dot');
            node.connect(1, dot, 0);
            node.connect(1, dot, 1);
            if (use.startsWith('height')) {
                const bump = add('procedural/HeightToNormal');
                dot.connect(0, bump, 0);
                bump.connect(0, output, 1);
            } else if (use === 'branch') {
                const choose = add('math/If');
                dot.connect(0, choose, 0);
                node.connect(1, choose, 2);
                const other = addMaterial('Lava');
                other.connect(1, choose, 3);
                choose.connect(0, output, 2);
            } else {
                dot.connect(0, output, 8);
            }
        }, use);
    }
});

test('the names of the functions can not be mistaken or break the code', async ({ editor, page }) => {
    const titles = ['Lava', 'Lava normal', 'Lava nx', 'mix', 'class', '\u65e5\u672c', 'a\n} alert(1); {', 'Lava', 'MaterialCall'];
    const { fragment } = await buildGraph(editor, page, { Lava: read('lava') }, ({ output, add, addMaterial, slot, argument }) => {
        let last = null;
        for (const title of argument) {
            const node = addMaterial('Lava');
            node.title = title;
            const mix = add('materials/MaterialMix');
            if (last) last.connect(0, mix, 0);
            node.connect(0, mix, 1);
            last = mix;
        }
        last.connect(0, output, slot('material'));
    }, titles);
    expect(fragment).not.toContain('alert(1)');
    expect(new Set(fragment.match(/material_\w+(?= = \(|\([a-z ]*\b(?:vec|out|mat|float))/g)).size).toBe(titles.length);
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
        .filter(({ name }) => /inner_speed/i.test(name)).map((global) => vik.lib.EZShaderLib.getGlobalValue(global)).sort());
    expect(await values()).toEqual([0.25, 0.5]);

    const before = await page.evaluate(() => {
        window.before = testGraph.shader_output;
        const node = testGraph.findNodesByType('materials/Material')[0];
        const row = { name: 'inner speed' };
        vik.app.inspector.setNodeProperty(node, row, 0.75);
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

const pairs = [['Lava', 'Material'], ['Material', 'Lava'], ['Ball', 'Lava'], ['Grass', 'Ball'], ['Water', 'Material'], ['Lava', null], [null, null]];
for (const pair of pairs) {
    test(`materials with different outputs are mixed: ${pair.join(' and ')}`, async ({ editor, page }) => {
        const materials = { Lava: read('lava'), Material: read('material'), Ball: read('wobbly_ball'), Grass: read('grass'), Water: read('stylized_water') };
        await buildGraph(editor, page, materials, ({ output, add, addMaterial, slot, argument }) => {
            const mix = add('materials/MaterialMix');
            argument.forEach((name, i) => { if (name) addMaterial(name).connect(0, mix, i); });
            const noise = add('procedural/Noise');
            noise.connect(0, mix, 2);
            mix.connect(0, output, slot('material'));
        }, pair);
    });
}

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
        await waitForMaterial(page);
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
    await addFromPalette(editor, page, 'Lava');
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
    await page.evaluate(() => vik.lib.LGraphMaterial.actions.update(testGraph.findNodesByType('materials/Material')[0]));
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
    const add = () => page.evaluate(() => { // without a graph yet
        const node = LiteGraph.createNode('materials/Material');
        testGraph.add(node);
        vik.lib.LGraphMaterial.actions.chooseGraph(node);
    });
    const open = () => page.locator('#material_file').click();
    const titles = () => page.evaluate(() => testGraph.findNodesByType('materials/Material').map(({ title }) => title));
    await add();
    await choose(open, file('mine.json', JSON.stringify(read('lava'))));
    await expect.poll(titles).toEqual(['mine']);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await add();
    await choose(open, file('mine.json', JSON.stringify(read('checkers')))); // another one with the same name
    await expect.poll(titles).toEqual(['mine', 'mine 2']);
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // it asks for the file again
    await choose(() => page.evaluate(() => { vik.lib.LGraphMaterial.actions.update(testGraph.findNodesByType('materials/Material')[0]); }),
        file('mine.json', JSON.stringify(read('wobbly_ball'))));
    await expect.poll(() => page.evaluate(() => testGraph.findNodesByType('materials/Material')[0].outputs.map(({ name }) => name))).toContain('vertex offset');

    await add();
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
    await page.evaluate(() => vik.lib.LGraphMaterial.actions.turnIntoNodes(testGraph.findNodesByType('materials/Material')[0]));
    await editor.apply();
    const after = await editor.expectCompiled();
    const count_values = (shader) => getValues(shader).map((lines) => lines.length);
    expect(count_values(after)).toEqual(count_values(before));
    expect(await page.evaluate(() => ({
        materials: testGraph.findNodesByType('materials/Material').map(({ title }) => title),
        mixes: testGraph.findNodesByType('materials/MaterialMix').length,
        groups: testGraph._groups.map(({ title }) => title),
        speed: Object.values(testGraph.shader_output.globals).filter(({ name }) => /inner_speed/i.test(name)).map((global) => vik.lib.EZShaderLib.getGlobalValue(global)),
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
            const graph = new vik.lib.ShaderGraph();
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
        const graph = vik.lib.ShaderGraph.createTemporary(data);
        try {
            graph.generateShader(vik.lib.EZShaderLib.targets.three);
        } catch (error) {
            return error.message;
        }
        return null;
    }, read('lava'));
    expect(message).toContain('too many nodes');
});
