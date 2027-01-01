// Every palette node, with all its inputs connected, must generate a valid shader.
import { test, expect, only_node_materials } from './editor.mjs';

// Builds a graph around one node, connects one of its outputs to Output and compiles it.
// `sources` replaces the node connected to an input, by input position; null leaves it unconnected.
// Returns what went wrong, or null.
async function tryNode({ type, slot = 0, sources = {}, rejectedFirst = false }) {
    const constants = { float: 'constants/Number', vec2: 'constants/ConstVec2', vec3: 'constants/ConstVec3', vec4: 'constants/ConstVec4' };
    const create = (type) => {
        const node = LiteGraph.createNode(type);
        testGraph.add(node);
        return node;
    };
    const linked = (from, output, to, input) => {
        from.connect(output, to, input);
        return to.inputs[input].link != null;
    };

    testGraph.clear();
    const output = create('core/Output');
    const node = create(type);
    if (rejectedFirst) linked(create(constants.vec4), 0, node, 0);
    for (const [index, input] of (node.inputs || []).entries()) {
        // The type the input asks for; inputs that take several get a vec4.
        if (sources[index] === null) continue;
        const types = Object.keys(input.types || {});
        const wanted = sources[index] || input.type || (types.length === 1 ? types[0] : 'vec4');
        if (!linked(create(constants[wanted]), 0, node, index)) return `input "${input.name}" refuses ${wanted}`;
    }
    // Try albedo (vectors), then alpha (floats), then alpha through VecToComps (vec2).
    let used = linked(node, slot, output, 0) || linked(node, slot, output, 5);
    if (!used) {
        const split = create('coordinates/VecToComps');
        used = linked(node, slot, split, 0) && linked(split, 0, output, 5);
    }
    if (!used) return 'the output connects to nothing';

    vik.app.compiler.compile(true, true);
    await vik.app.compiler.ready;
    if (vik.app.compiler.material_error !== null) return `the shader does not compile: ${vik.app.compiler.material_error}`;
    // node materials are built when they are drawn
    if (testGraph.shader_output.material_code) await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return null;
}

for (const part of [0, 1, 2, 3, 4]) {
    test(`every palette node compiles, part ${part + 1}`, async ({ editor, page, renderer }) => {
        await editor.open('empty_graph.json');
        const cases = await page.locator('#palette [draggable="true"]:not([id^="material"])').evaluateAll((items) => items.flatMap(({ id }) =>
            (LiteGraph.createNode(id).outputs || []).map((output, slot) => ({ type: id, slot, name: output.name, kind: output.type }))));
        expect(new Set(cases.map(({ type }) => type)).size).toBeGreaterThan(30);

        const failures = [];
        for (const item of cases.filter((item, i) => i % 5 === part)) {
            if (['Texture', 'Cubemap'].includes(item.name)) continue; // the image itself, not a value
            if (renderer !== 'three-nodes' && only_node_materials.includes(item.type)) continue;
            const problem = await page.evaluate(tryNode, item);
            if (problem) failures.push(`${item.type} "${item.name}": ${problem}`);
        }
        expect(failures).toEqual([]);
    });
}

test('every Output input works on its own', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    const inputs = await page.evaluate(() => testGraph.findNodesByType('core/Output')[0].inputs.map(({ name, type }) => ({ name, type })));
    expect(inputs).toHaveLength(26);
    for (const [index, { name, type }] of inputs.entries()) {
        if (name === 'material') continue; // see material_nodes.spec.mjs
        if (renderer !== 'three-nodes' && index > 8) break; // the ones after `vertex offset` are only for node materials
        await page.evaluate(({ index, source }) => {
            testGraph.clear();
            testGraph.material = 'subsurface'; // the one with most inputs
            const output = LiteGraph.createNode('core/Output');
            const node = LiteGraph.createNode(source);
            testGraph.add(output);
            testGraph.add(node);
            node.connect(0, output, index);
        }, { index, source: type === 'float' ? 'constants/Number' : 'constants/ConstVec3' });
        const { vertex, fragment } = await editor.expectCompiled();
        // The connected constant must be declared, not just mentioned.
        const code = name === 'vertex offset' ? vertex : fragment;
        if (renderer === 'three-nodes' && name === 'gloss') expect(code).not.toMatch(/float_\d+ = /); // not in this material
        else expect(code, `code for "${name}"`).toMatch(type === 'float' ? /(float|const) float_\d+ = / : /(vec3|const) vec3_\d+ = /);
    }
});

const mixes = {
    'Dot of a vector and a float': { type: 'math/Dot', sources: { 1: 'float' } },
    'Dot of a float and a vector': { type: 'math/Dot', sources: { 0: 'float', 1: 'vec3' } },
    'Dot with an unconnected input': { type: 'math/Dot', sources: { 1: null } },
    'Pow of a vector and a float': { type: 'math/Pow', sources: { 1: 'float' } },
    'Pow of a float and a vector': { type: 'math/Pow', sources: { 0: 'float', 1: 'vec3' } },
    'Pow with an unconnected exponent': { type: 'math/Pow', sources: { 1: null } },
    'SmoothStep of a vector and floats': { type: 'math/SmoothStep', sources: { 1: 'float', 2: 'float' } },
    'SmoothStep with vector edges and a float': { type: 'math/SmoothStep', sources: { 2: 'float' } },
    'SmoothStep with unconnected edges': { type: 'math/SmoothStep', sources: { 0: null, 1: null } },
    'SmoothStep with one unconnected edge': { type: 'math/SmoothStep', sources: { 1: null } },
    'Fresnel with a vec4 normal': { type: 'math/Fresnel', sources: { 0: 'vec4' } },
    'Fresnel with nothing connected': { type: 'math/Fresnel', sources: { 0: null, 1: null } },
    'If with A unconnected': { type: 'math/If', sources: { 0: null } },
    'If with B unconnected': { type: 'math/If', sources: { 1: null } },
    'CompsToVec after refusing a connection': { type: 'coordinates/CompsToVec', rejectedFirst: true },
};

test('nodes accept any mix of types they can be wired with', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const failures = [];
    for (const [name, item] of Object.entries(mixes)) {
        const problem = await page.evaluate(tryNode, item);
        if (problem) failures.push(`${name}: ${problem}`);
    }
    expect(failures).toEqual([]);
});

for (const part of [0, 1, 2, 3, 4]) {
    test(`nodes compile with inputs left unconnected, part ${part + 1}`, async ({ editor, page, renderer }) => {
        await editor.open('empty_graph.json');
        const cases = await page.locator('#palette [draggable="true"]:not([id^="material"])').evaluateAll((items) => items.flatMap(({ id }) => {
            const node = LiteGraph.createNode(id);
            const inputs = (node.inputs || []).map((input, index) => index);
            const slot = id.startsWith('texture/') ? 1 : 0; // slot 0 is the image itself
            const without = (list) => ({ type: id, slot, sources: Object.fromEntries(list.map((index) => [index, null])) });
            return id === 'core/Output' || !inputs.length ? [] : [...inputs.map((index) => without([index])), without(inputs)];
        }));
        const failures = [];
        for (const item of cases.filter((item, i) => i % 5 === part)) {
            // With no inputs CompsToVec has no type, so it can't be connected to anything.
            if (item.type === 'coordinates/CompsToVec' && Object.keys(item.sources).length === 4) continue;
            if (renderer !== 'three-nodes' && only_node_materials.includes(item.type)) continue;
            const problem = await page.evaluate(tryNode, item);
            if (problem) failures.push(`${item.type} without ${Object.keys(item.sources)}: ${problem}`);
        }
        expect(failures).toEqual([]);
    });
}

test('a texture without image can feed any node', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const failures = await page.evaluate(async () => {
        const failures = [];
        for (const type of ['math/Mul', 'math/Dot', 'math/Pow', 'math/Mix', 'math/Clamp', 'math/SmoothStep', 'math/Sin', 'coordinates/VecToComps', 'coordinates/VecToVec']) {
            testGraph.clear();
            const [output, node, texture] = ['core/Output', type, 'texture/TextureSample'].map((type) => {
                const node = LiteGraph.createNode(type);
                testGraph.add(node);
                return node;
            });
            texture.connect(1, node, 0);
            node.connect(0, output, 0);
            if (output.inputs[0].link == null) node.connect(0, output, 5);
            vik.app.compiler.compile(true, true);
            await vik.app.compiler.ready;
            if (vik.app.compiler.material_error !== null) failures.push(type);
        }
        return failures;
    });
    expect(failures).toEqual([]);
});

test('unplugging an input removes its code', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        const [sin, color] = ['math/Sin', 'constants/Color'].map((type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        });
        color.connect(0, sin, 0);
        sin.connect(0, testGraph.findNodesByType('core/Output')[0], 0);
    });
    expect((await editor.expectCompiled()).fragment).toContain('sin(');
    await page.evaluate(() => testGraph.findNodesByType('math/Sin')[0].disconnectInput(0));
    expect((await editor.expectCompiled()).fragment).not.toContain('sin(');
});

test('CompsToVec fills the gaps with 0', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    expect(await page.evaluate(tryNode, { type: 'coordinates/CompsToVec', sources: { 1: null, 3: null } })).toBeNull();
    expect((await editor.shader()).fragment).toMatch(/(vec3|const) vec3_\d+ = vec3\(float_\d+, ?0\.0, ?float_\d+\);/);
});

// The type of these nodes is not known until their inputs are connected.
for (const type of ['math/Clamp', 'math/SmoothStep', 'math/Mix', 'math/If', 'math/Mul', 'math/Sin', 'coordinates/CompsToVec']) {
    test(`${type} can be connected to Output first`, async ({ editor, page }) => {
        await editor.open('empty_graph.json');
        const failures = await page.evaluate(async (type) => {
            const failures = [];
            const create = (type) => {
                const node = LiteGraph.createNode(type);
                testGraph.add(node);
                return node;
            };
            for (const [name, slot] of [['albedo', 0], ['alpha', 5]]) {
                for (const source of ['constants/Number', 'constants/ConstVec2', 'constants/ConstVec4']) {
                    testGraph.clear();
                    const output = create('core/Output');
                    const node = create(type);
                    const check = async (step) => {
                        vik.app.compiler.compile(true, true);
                        await vik.app.compiler.ready;
                        if (vik.app.compiler.material_error !== null) failures.push(`${name}, ${source}, ${step}`);
                    };
                    node.connect(0, output, slot);
                    await check('nothing connected');
                    for (const index of node.inputs.keys()) {
                        create(source).connect(0, node, index);
                        await check(`input ${index} connected`);
                    }
                    for (const index of node.inputs.keys()) {
                        if (node.inputs[index].link != null) node.disconnectInput(index);
                        await check(`input ${index} unplugged`);
                    }
                }
            }
            return failures;
        }, type);
        expect(failures).toEqual([]);
    });
}

// GLSL can't compare vectors.
for (const file of ['empty_graph.json', 'lava.json']) {
    test(`If only compares floats, ${file}`, async ({ editor, page }) => {
        await editor.open(file);
        const accepted = await page.evaluate(() => {
            let node = testGraph.findNodesByType('math/If')[0];
            if (!node) testGraph.add(node = LiteGraph.createNode('math/If'));
            return ['constants/ConstVec4', 'constants/ConstVec3', 'constants/ConstVec2', 'constants/Number'].filter((type) => {
                const source = LiteGraph.createNode(type);
                testGraph.add(source);
                source.connect(0, node, 0);
                const link = testGraph.links[node.inputs[0].link];
                return !!link && link.origin_id === source.id;
            });
        });
        expect(accepted).toEqual(['constants/Number']);
    });
}

test('CompsToVec follows its connections', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const types = await page.evaluate(() => {
        const node = LiteGraph.createNode('coordinates/CompsToVec');
        testGraph.add(node);
        const type = () => Object.keys(testGraph.findNodesByType(node.type)[0].outputs[0].types).join();
        const seen = [];
        const add = (index) => {
            const source = LiteGraph.createNode('constants/Number');
            testGraph.add(source);
            source.connect(0, testGraph.findNodesByType(node.type)[0], index);
            seen.push(type());
            return source;
        };
        add(0); add(1);
        testGraph.remove(add(2)); // deleting the source disconnects it
        seen.push(type());
        testGraph.configure(JSON.parse(JSON.stringify(testGraph.serialize())));
        add(2); add(3);
        return seen;
    });
    expect(types).toEqual(['float', 'vec2', 'vec3', 'vec2', 'vec3', 'vec4']);
});

// A node keeps the type of what is still connected, and forgets it once nothing is.
test('Mul keeps its type after unplugging a float', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        const [mul, vector, number] = ['math/Mul', 'constants/ConstVec4', 'constants/Number'].map((type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        });
        vector.connect(0, mul, 0);
        number.connect(0, mul, 1);
        mul.connect(0, testGraph.findNodesByType('core/Output')[0], 0);
        mul.disconnectInput(1);
    });
    await editor.expectCompiled();
});
test('Mix takes another type after unplugging', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const linked = await page.evaluate(() => {
        const [mix, a, b] = ['math/Mix', 'constants/ConstVec4', 'constants/ConstVec3'].map((type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        });
        a.connect(0, mix, 0);
        mix.disconnectInput(0);
        b.connect(0, mix, 0);
        return mix.inputs[0].link != null;
    });
    expect(linked).toBe(true);
});

test('HeightToNormal has a slope for each pixel, with any height', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const height of ['noise', 'panner and texture', 'if', 'depth', 'local position']) {
        await page.evaluate((height) => {
            testGraph.clear();
            const add = (type) => {
                const node = LiteGraph.createNode(type);
                testGraph.add(node);
                return node;
            };
            const [output, bump] = ['core/Output', 'procedural/HeightToNormal'].map(add);
            if (height === 'noise') {
                add('procedural/Noise').connect(0, bump, 0);
            } else if (height === 'depth') {
                add('coordinates/SceneDepth').connect(0, bump, 0); // it can't be calculated for another pixel
            } else if (height === 'local position') {
                const split = add('coordinates/VecToComps');
                add('coordinates/VertexPositionLocal').connect(0, split, 0);
                split.connect(1, bump, 0);
            } else if (height === 'if') {
                const node = add('math/If');
                const noise = add('procedural/Noise');
                node.inputs.forEach((input, i) => (i === 1 ? add('constants/Number') : noise).connect(0, node, i));
                node.connect(0, bump, 0);
            } else {
                const texture = add('texture/TextureSample');
                add('math/Panner').connect(0, texture, 0);
                texture.connect(2, bump, 0);
            }
            bump.connect(0, output, 1);
            if (output.inputs[1].link == null || bump.inputs[0].link == null) throw new Error(`${height} is not connected`);
            vik.app.compiler.compile(true, true);
        }, height);
        const { fragment } = await editor.expectCompiled();
        if (height === 'depth') expect(fragment).toMatch(/dFdx\(scene_depth_\d+\)/);
        else if (height === 'local position') expect(fragment).toMatch(/v_local_pos_nx[^]*v_local_pos_ny|v_local_pos_ny[^]*v_local_pos_nx/);
        else expect(fragment, height).toMatch(/v_coord_nx[^]*v_coord_ny|v_coord_ny[^]*v_coord_nx/);
    }
});

test('the vertex offset can use the position and the direction of the camera', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const [type, variable] of [['VertexPositionLocal', 'v_local_pos'], ['VertexPositionWS', 'v_pos'], ['CameraToPixelWS', 'view_dir']]) {
        await page.evaluate((type) => {
            testGraph.clear();
            const [output, split, node] = ['core/Output', 'coordinates/VecToComps', `coordinates/${type}`].map((type) => {
                const node = LiteGraph.createNode(type);
                testGraph.add(node);
                return node;
            });
            node.connect(0, split, 0);
            split.connect(1, output, 8);
            if (output.inputs[8].link == null) throw new Error(`${type} is not connected`);
            vik.app.compiler.compile(true, true);
        }, type);
        const { vertex } = await editor.expectCompiled();
        expect(vertex, type).toMatch(new RegExp(`${variable} = [^]*(pos \\+=|positionNode =)[^;]*${variable}\\.y`));
    }
});

// Connects the nodes in a row, from [type, output, input of the next one], to an input of Output
function connectChain({ chain, input, properties = {} }) {
    testGraph.clear();
    const output = LiteGraph.createNode('core/Output');
    Object.assign(output.properties, properties);
    testGraph.add(output);
    const nodes = chain.map(([type]) => {
        const node = LiteGraph.createNode(type);
        testGraph.add(node);
        return node;
    });
    nodes.forEach((node, i) => {
        const [type, slot, target] = chain[i];
        const next = nodes[i + 1] || output;
        const position = nodes[i + 1] ? target : input;
        node.connect(slot, next, position);
        if (next.inputs[position].link == null) throw new Error(`${type} is not connected`);
    });
    vik.app.compiler.compile(true, true);
}

test('the vertex offset is along the normal with a float, and in any direction with a vec3', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(connectChain, { chain: [['constants/ConstVec3', 0]], input: 8 });
    expect((await editor.expectCompiled()).vertex).toMatch(/pos \+= vec3_\d+;|positionNode = add\(positionLocal, vec3_\d+\);/);
    await page.evaluate(connectChain, { chain: [['constants/Number', 0]], input: 8 });
    expect((await editor.expectCompiled()).vertex).toMatch(/pos \+= \w*normal \* float_\d+;|positionNode = add\(positionLocal, mul\(normalLocal, float_\d+\)\);/);
});

test('functions of two inputs compile in the vertex shader', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const name of ['Distance', 'Max', 'Min', 'Mod', 'Step', 'Pow', 'Dot', 'FWidth', 'Floor', 'Length']) {
        await page.evaluate(connectChain, { chain: [['coordinates/VertexPositionLocal', 0, 0], ['coordinates/VecToComps', 1, 0], [`math/${name}`, 0]], input: 8 });
        await editor.expectCompiled();
    }
});

test('the patterns are solid with a position', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const [name, code] of [['Noise', /noise_\d+ = fractalNoise\((v_local_pos \*|add\(mul\(v_local_pos)/], ['Voronoi', /voronoi_\d+ = voronoi3\(/]]) {
        for (const input of [5, 8]) { // in both shaders
            await page.evaluate(connectChain, { chain: [['coordinates/VertexPositionLocal', 0, 0], [`procedural/${name}`, 0]], input });
            const { vertex, fragment } = await editor.expectCompiled();
            expect(input === 8 ? vertex : fragment, name).toMatch(code);
        }
    }
});

test('the instances are drawn and exported', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    const getExported = () => page.evaluate(() => decodeURIComponent(vik.app.exportShader().url));
    await page.evaluate(connectChain, { chain: [['constants/InstanceID', 0]], input: 8, properties: { instances: 25 } });
    await editor.expectCompiled();
    expect(await page.evaluate(() => testGraph.shader_output.instances)).toBe(25);
    if (renderer !== 'ez') expect(await getExported()).toContain('new THREE.InstancedMesh(geometry, material, 25)');
    for (const [written, instances] of [[1, 1], [-3, 1], ['x', 1], [1e9, 10000]]) {
        await page.evaluate(connectChain, { chain: [['constants/InstanceID', 0]], input: 8, properties: { instances: written } });
        expect(await page.evaluate(() => testGraph.shader_output.instances), String(written)).toBe(instances);
    }
    await page.evaluate(connectChain, { chain: [['constants/Number', 0]], input: 8 });
    expect(await getExported()).not.toContain('InstancedMesh');
    await editor.expectCompiled();
});

test('the infinite floor has no holes and goes with the camera', async ({ editor, page, renderer }) => {
    test.skip(renderer === 'ez', 'it has no instances');
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        testGraph.clear();
        testGraph.material = 'basic';
        const add = (type, properties) => {
            const node = LiteGraph.createNode(type);
            Object.assign(node.properties, properties);
            testGraph.add(node);
            return node;
        };
        const output = add('core/Output', { instances: 25 });
        const floor = add('coordinates/InfiniteFloor');
        add('constants/Color', { color: '#ffffff' }).connect(0, output, testGraph.shader_target.materials ? 0 : 2);
        if (!floor.connect(1, output, 8)) throw new Error('not connected');
        Object.assign(vik.app.preview.view, { mesh: 'floor', show_grid: false, show_skybox: false });
        vik.app.compiler.compile(true, true);
    });
    await editor.expectCompiled();
    // from above the floor is all that is seen, also where the mesh alone does not reach
    for (const camera of [[0, 9, 0.01], [3, 4, 3], [60, 90, 60]]) {
        const darkest = await page.evaluate((camera) => new Promise((resolve) => {
            vik.app.preview.view.camera = camera;
            requestAnimationFrame(() => {
                vik.app.preview.render();
                const source = document.getElementById('preview_canvas');
                const copy = document.createElement('canvas');
                copy.width = source.width;
                copy.height = source.height;
                const context = copy.getContext('2d');
                context.drawImage(source, 0, 0);
                const { data } = context.getImageData(0, 0, copy.width, copy.height);
                resolve(data.reduce((darkest, value, i) => (i % 4 === 0 ? Math.min(darkest, value) : darkest), 255));
            });
        }), camera);
        expect(darkest, String(camera)).toBeGreaterThan(240);
    }
});

test('the small calculations compile in both shaders', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const type of ['math/OneMinus', 'math/Remap', 'math/PingPong', 'math/Random', 'procedural/Lines']) {
        for (const input of [5, 8]) {
            await page.evaluate(connectChain, { chain: [['constants/Time', 0, 0], [type, 0]], input });
            const { vertex, fragment } = await editor.expectCompiled();
            expect(input === 8 ? vertex : fragment, type).toContain(`${type.split('/')[1].toLowerCase()}_`);
        }
    }
});

test('the normals can move the vertices', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const type of ['NormalLocal', 'PixelNormalWS', 'InstanceGrid', 'InfiniteFloor']) {
        await page.evaluate(connectChain, { chain: [[`coordinates/${type}`, 0]], input: 8 });
        await editor.expectCompiled();
    }
    await page.evaluate(connectChain, { chain: [['coordinates/NormalLocal', 0]], input: 0 });
    await editor.expectCompiled();
});

test('the gradient has the colors of its stops', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const stops of [2, 6]) {
        for (const [slot, input] of [[0, 0], [1, 5], [1, 8]]) {
            await page.evaluate(connectChain, { chain: [['constants/Time', 0, 0], ['procedural/Gradient', slot]], input });
            const shown = await page.evaluate((stops) => {
                const node = testGraph.findNodesByType('procedural/Gradient')[0];
                node.properties.stops = stops;
                node.updateStops();
                vik.app.compiler.compile(true, true);
                return Object.keys(node.options).filter((name) => name.startsWith('color_') && !node.options[name].hidden).length;
            }, stops);
            expect(shown).toBe(stops);
            await editor.expectCompiled();
        }
    }
});

test('the colors over the limit compile with vec3 and vec4, in both shaders', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const type of ['constants/Color', 'constants/ConstVec3']) {
        for (const input of [0, 8]) {
            await page.evaluate(connectChain, { chain: [[type, 0, 0], ['math/ColorOverflow', 0]], input });
            const { vertex, fragment } = await editor.expectCompiled();
            expect(input === 8 ? vertex : fragment, type).toMatch(/coloroverflow_\d+ = vec3\(/);
        }
    }
});

test('the noises of older graphs are smooth, and they can have another type', async ({ editor, page }) => {
    await editor.open('wood.json');
    const before = (await editor.expectCompiled()).fragment;
    await page.evaluate(() => vik.app.inspector.select(testGraph.findNodesByType('procedural/Noise')[0]));
    await editor.property('Type').locator('select').selectOption('Ridged');
    expect(before).not.toContain('ridgedNoise');
    await expect.poll(async () => (await editor.expectCompiled()).fragment).toContain('ridgedNoise');
    expect((await editor.expectCompiled()).fragment).toContain('fractalNoise('); // the other one
});

test('Shape only shows the properties of its shape', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        const node = LiteGraph.createNode('procedural/Shape');
        testGraph.add(node);
        vik.app.inspector.select(node);
    });
    await expect(editor.property('sides')).toHaveCount(0);
    await editor.property('shape').locator('select').selectOption('Polygon');
    await expect(editor.property('sides')).toBeVisible();
    await expect(editor.property('roundness')).toHaveCount(0);
});
