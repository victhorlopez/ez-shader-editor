// Every palette node, with all its inputs connected, must generate a valid shader.
import { test, expect } from './editor.mjs';

// Builds a graph around one node, connects one of its outputs to Output and compiles it.
// `sources` replaces the node connected to an input, by input position; null leaves it unconnected.
// Returns what went wrong, or null.
function tryNode({ type, slot = 0, sources = {}, rejectedFirst = false }) {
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

    vik.app.compile(true, true);
    if (gl.shaders.current === gl.shaders.phong) return 'the shader does not compile';
    return null;
}

test('every palette node compiles', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const cases = await page.locator('#palette [draggable="true"]').evaluateAll((items) => items.flatMap(({ id }) =>
        (LiteGraph.createNode(id).outputs || []).map((output, slot) => ({ type: id, slot, name: output.name, kind: output.type }))));
    expect(new Set(cases.map(({ type }) => type)).size).toBeGreaterThan(30);

    const failures = [];
    for (const item of cases) {
        if (['Texture', 'Cubemap'].includes(item.name)) continue; // the image itself, not a value
        const problem = await page.evaluate(tryNode, item);
        if (problem) failures.push(`${item.type} "${item.name}": ${problem}`);
    }
    expect(failures).toEqual([]);
});

test('every Output input works on its own', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const inputs = await page.evaluate(() => testGraph.findNodesByType('core/Output')[0].inputs.map(({ name, type }) => ({ name, type })));
    expect(inputs).toHaveLength(9);
    for (const [index, { name, type }] of inputs.entries()) {
        await page.evaluate(({ index, source }) => {
            testGraph.clear();
            const output = LiteGraph.createNode('core/Output');
            const node = LiteGraph.createNode(source);
            testGraph.add(output);
            testGraph.add(node);
            node.connect(0, output, index);
        }, { index, source: type === 'float' ? 'constants/Number' : 'constants/ConstVec3' });
        const { vertex, fragment } = await editor.expectCompiled();
        // The connected constant must be declared, not just mentioned.
        const code = name === 'vertex offset' ? vertex : fragment;
        expect(code, `code for "${name}"`).toMatch(type === 'float' ? /float float_\d+ = / : /vec3 vec3_\d+ = /);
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
                return node.inputs[0].link != null;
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
