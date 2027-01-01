import { test, expect } from '@playwright/test';

// ez-node-shaderlib in a page with only litegraph.js: it has to work without the editor, and not to affect other graphs.
// scene.html is an empty page, and the modules need an address to import each other.
const lib = '/js/external/ez-node-shaderlib';

async function load(page, litegraph) {
    const errors = [];
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto('/tests/scene.html');
    await page.evaluate(() => { document.body.innerHTML = '<canvas id="canvas" width="400" height="300"></canvas>'; });
    await page.addScriptTag({ path: litegraph });
    await page.evaluate(() => {
        window.Sum = function () {
            this.addInput('A', 'number');
            this.addInput('B', 'number');
            this.addOutput('R', 'number');
            this.properties = { extra: 1 };
        };
        Sum.title = 'Sum';
        Sum.prototype.onExecute = function () {
            this.setOutputData(0, (this.getInputData(0) || 0) + (this.getInputData(1) || 0) + this.properties.extra);
        };
        LiteGraph.registerNodeType('my/sum', Sum);
        const copy = (object) => new Map(Object.getOwnPropertyNames(object).map((key) => [key, object[key]]));
        window.originals = [LiteGraph, LGraph, LGraph.prototype, LGraphNode, LGraphNode.prototype, LGraphCanvas,
            LGraphCanvas.prototype, LiteGraph.LLink.prototype, LiteGraph.LGraphGroup.prototype].map((object) => [object, copy(object)]);
        window.types = copy(LiteGraph.registered_node_types);
    });
    await page.evaluate(async (lib) => {
        const { EZShaderLib } = await import(`${lib}.core.js`);
        const { ShaderGraph, ShaderGraphCanvas } = await import(`${lib}.litegraph.js`);
        Object.assign(window, { EZShaderLib, ShaderGraph, ShaderGraphCanvas }); // for the tests
    }, lib);
    return errors;
}

for (const file of ['src', 'build']) {
    test(`litegraph is not changed (${file})`, async ({ page }) => {
        const errors = await load(page, `libs/litegraph.js/${file}/litegraph.js`);
        const result = await page.evaluate(() => {
            const changed = [], added = [];
            const compare = () => originals.forEach(([object, before], i) => {
                before.forEach((value, key) => { if (object[key] !== value) changed.push(`${i}.${key}`); });
                Object.getOwnPropertyNames(object).forEach((key) => { if (!before.has(key)) added.push(`${i}.${key}`); });
            });
            types.forEach((value, key) => { if (LiteGraph.registered_node_types[key] !== value) changed.push(key); });
            // using it does not change litegraph either
            const graph = new ShaderGraph();
            const canvas = new ShaderGraphCanvas('#canvas', graph);
            const [a, b] = ['constants/Color', 'math/Sin'].map((type) => LiteGraph.createNode(type));
            graph.add(a);
            graph.add(b);
            a.connect(0, b, 0);
            canvas.draw(true, true);
            canvas.connecting_node = a;
            canvas.connecting_output = a.outputs[0];
            canvas.draw(true, true);
            compare();
            return { changed: changed.filter((key) => key !== '5.active_canvas' && key !== '5.active_node'), added: added.sort() };
        });
        expect(errors).toEqual([]);
        expect(result.changed).toEqual([]);
        expect(result.added).toEqual(['dispatchEvent', 'extendNodeTypeProperties', 'getOtputTypeFromMap', 'hexToColor',
            'registerShaderNodeType', 'removeExtension', 'shader_textures'].map((key) => `0.${key}`));
    });
}

test('other nodes work the same, also next to shader nodes', async ({ page }) => {
    const errors = await load(page, 'libs/litegraph.js/src/litegraph.js');
    const result = await page.evaluate(() => [LGraph, ShaderGraph].map((Graph) => {
        const graph = new Graph();
        const Canvas = Graph === LGraph ? LGraphCanvas : ShaderGraphCanvas;
        const canvas = new Canvas('#canvas', graph);
        const add = (type) => { const node = LiteGraph.createNode(type); graph.add(node); return node; };
        const [a, b, sin, color] = ['my/sum', 'my/sum', 'math/Sin', 'constants/Color'].map(add);
        const connected = !!a.connect(0, b, 0);
        const by_type = !!a.connectByType(0, b, 'number');
        const mixed = [!!a.connect(0, sin, 0), !!color.connect(0, a, 0)];
        graph.runStep(1);
        const value = b.getOutputData(0); // it is lost when the graph is saved
        canvas.connecting_node = color;
        canvas.connecting_output = color.outputs[0];
        canvas.draw(true, true);
        const copy = new Graph();
        copy.configure(JSON.parse(JSON.stringify(graph.serialize())));
        return {
            connected, by_type, mixed, value, copied: copy._nodes.length,
            properties: a.properties, cloned: a.clone().properties,
            saved: Object.keys(a.serialize()).filter((key) => /shader|T_|options/.test(key)),
        };
    }));
    expect(errors).toEqual([]);
    for (const graph of result) {
        expect(graph).toEqual({ connected: true, by_type: true, mixed: [false, false], value: 2, copied: 4,
            properties: { extra: 1 }, cloned: { extra: 1 }, saved: [] });
    }
});

test('generates shaders without the editor', async ({ page }) => {
    const errors = await load(page, 'libs/litegraph.js/src/litegraph.js');
    const linked = await page.evaluate(() => {
        const graph = new ShaderGraph();
        const [color, sin, output, other] = ['constants/Color', 'math/Sin', 'core/Output', 'my/sum'].map((type) => {
            const node = LiteGraph.createNode(type);
            graph.add(node);
            return node;
        });
        color.connect(0, sin, 0);
        sin.connect(0, output, 0);
        return [['webgl', 'webgl', ''], ['three', 'webgl2', '#version 300 es\n']].map(([target, context, header]) => {
            const shader = graph.generateShader(EZShaderLib.targets[target]);
            const gl = document.createElement('canvas').getContext(context);
            gl.getExtension('OES_standard_derivatives');
            const program = gl.createProgram();
            for (const [type, code] of [[gl.VERTEX_SHADER, shader.vertex_code], [gl.FRAGMENT_SHADER, shader.fragment_code]]) {
                const part = gl.createShader(type);
                gl.shaderSource(part, header + code);
                gl.compileShader(part);
                gl.attachShader(program, part);
            }
            gl.linkProgram(program);
            return gl.getProgramParameter(program, gl.LINK_STATUS) && shader.fragment_code.includes('sin(');
        });
    });
    expect(errors).toEqual([]);
    expect(linked).toEqual([true, true]);
});
