// Every palette node, with all its inputs connected, must generate a valid shader.
import { test, expect } from './editor.mjs';

// Builds a graph around one node, connects one of its outputs to Output and compiles it.
// `sources` replaces the node connected to an input, by input position.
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

// Bugs already present in v1.0_tfg. Once one is fixed its test reports it: remove the `test.fail`.
const knownIssues = {
    'Fresnel with a vec4 normal': { type: 'math/Fresnel', sources: { 0: 'vec4' } },
    'Dot of a vector and a float': { type: 'math/Dot', sources: { 1: 'float' } },
    'Pow of a vector and a float': { type: 'math/Pow', sources: { 1: 'float' } },
    'SmoothStep of a vector and floats': { type: 'math/SmoothStep', sources: { 1: 'float', 2: 'float' } },
    'If comparing vectors': { type: 'math/If', sources: { 0: 'vec4', 1: 'vec4' } },
    'CompsToVec after refusing a connection': { type: 'coordinates/CompsToVec', rejectedFirst: true },
};

for (const [name, item] of Object.entries(knownIssues)) {
    test(`known issue: ${name}`, async ({ editor, page }) => {
        test.fail();
        await editor.open('empty_graph.json');
        const problem = await page.evaluate(tryNode, item);
        expect(problem).toBeNull();
    });
}
