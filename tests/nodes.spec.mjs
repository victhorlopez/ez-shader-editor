// Every palette node, with all its inputs connected, must generate a valid shader.
import { test, expect } from './editor.mjs';

// Builds a graph around one node, connects one of its outputs to Output and compiles it.
// `sources` replaces the node connected to an input, by input position.
// Returns what went wrong, or null.
function tryNode({ type, slot = 0, sources = {}, albedo = true, rejectedFirst = false }) {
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
    let used = (albedo && linked(node, slot, output, 0)) || linked(node, slot, output, 5);
    if (!used) {
        const split = create('coordinates/VecToComps');
        used = linked(node, slot, split, 0) && linked(split, 0, output, 5);
    }
    if (!used) return 'the output connects to nothing';
    if (albedo && output.inputs[0].link == null) linked(create(constants.vec4), 0, output, 0);

    vik.app.compile(true, true);
    if (gl.shaders.current === gl.shaders.phong) return 'the shader does not compile';
    return null;
}

test('every palette node compiles', async ({ editor, page }) => {
    editor.allowMissingAlbedo = true;
    await editor.open('empty_graph.json');
    const cases = await page.locator('#palette [draggable="true"]').evaluateAll((items) => items.flatMap(({ id }) =>
        (LiteGraph.createNode(id).outputs || []).map((output, slot) => ({ type: id, slot, name: output.name, kind: output.type }))));
    expect(new Set(cases.map(({ type }) => type)).size).toBeGreaterThan(30);

    const failures = [];
    for (const item of cases) {
        if (['Texture', 'Cubemap'].includes(item.name)) continue; // the image itself, not a value
        if (item.type === 'coordinates/VecToComps' && item.slot === 3) continue; // known issue below
        const problem = await page.evaluate(tryNode, item);
        if (problem) failures.push(`${item.type} "${item.name}": ${problem}`);
    }
    expect(failures).toEqual([]);
});

// Bugs already present in v1.0_tfg. Once one is fixed its test reports it: remove the `test.fail`.
const knownIssues = {
    'only alpha connected, no albedo': { type: 'constants/Number', albedo: false },
    'VecToComps "v" output (writes .v, GLSL has .w)': { type: 'coordinates/VecToComps', slot: 3 },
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
        editor.allowMissingAlbedo = true;
        await editor.open('empty_graph.json');
        const problem = await page.evaluate(tryNode, item);
        expect(problem).toBeNull();
    });
}
