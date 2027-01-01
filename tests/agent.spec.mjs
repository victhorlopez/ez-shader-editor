// What an agent can do in the editor: src/agent
import { test, expect } from './editor.mjs';

const run = (page, name, input = {}) => page.evaluate(async ([name, input]) => (await vik.agent.run(name, input)).result, [name, input]);
const getContent = (page) => page.evaluate(() => JSON.stringify(vik.app.document.getContent().nodes.map(({ id, type, properties, title, inputs }) => [id, type, properties, title, inputs])));

const STONE = [
    { do: 'add', name: 'Stains', type: 'procedural/Noise', properties: { Scale: 6 } },
    { do: 'add', name: 'Mask', type: 'math/SmoothStep', properties: { lower: 0.45, upper: 0.55 }, inputs: { C: 'Stains' } },
    { do: 'add', name: 'Dark', type: 'constants/Color', properties: { color: '#402010' } },
    { do: 'add', name: 'Bright', type: 'constants/Color', properties: { color: '#fc8' } },
    { do: 'add', name: 'Surface', type: 'math/Mix', inputs: { A: 'Dark', B: 'Bright.color', alpha: 'Mask.Result' } },
    { do: 'connect', from: 'Surface', to: 'Output.albedo' },
];

test('every node of the palette is explained', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const problems = await page.evaluate(() => [...document.querySelectorAll('#palette [draggable="true"]')].map(({ id }) => id).concat('core/Output').flatMap((type) => {
        const { help } = LiteGraph.registered_node_types[type];
        if (!help?.use) return [`${type} has no help`];
        const node = LiteGraph.createNode(type);
        if (type === 'tools/Reroute') return []; // it has its slots when it is in a graph
        const count = (kind) => ((node[kind] || []).length === help[kind].length ? [] : [`${type} has other ${kind}`]);
        const properties = Object.keys(help.properties).filter((name) => !(name in node.properties)).map((name) => `${type} has no ${name}`);
        // the ones of TextureSample are data, and color_2 is explained with color_1
        const missing = Object.keys(node.properties).filter((name) => !(name in help.properties) && typeof node.properties[name] !== 'object'
            && !['is_global', 'global_name', 'texture_url', 'Texture', 'Cubemap'].includes(name) && !/_[2-6]$/.test(name)).map((name) => `${type} does not explain ${name}`);
        return [...count('inputs'), ...count('outputs'), ...properties, ...missing];
    }));
    expect(problems).toEqual([]);
});

test('the explanation is in Node Details', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => vik.app.inspector.select(vik.app.graph.findNodesByType('core/Output')[0]));
    await expect(page.locator('#node_help')).toContainText('metalness');
});

test('the nodes can be read', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const { nodes } = await run(page, 'list_nodes');
    expect(Object.keys(nodes.math).length).toBeGreaterThan(20);
    const types = Object.values(nodes).flatMap((category) => Object.keys(category));
    const described = await run(page, 'describe_nodes', { types });
    expect(described.nodes.map(({ type }) => type)).toEqual(types);
    expect(described.nodes.flatMap(({ type, inputs, outputs }) => [...inputs, ...outputs].filter(({ about }) => !about).map(({ name }) => `${type}.${name}`))).toEqual([]);
    expect(described.nodes.find(({ type }) => type === 'math/Mix').inputs[0]).toMatchObject({ name: 'A', required: true });
    expect((await run(page, 'describe_nodes', { types: ['math/Nope'] })).error).toContain('math/Nope');
});

test('a material is made in one step', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const before = await getContent(page);
    // in another order, the types of Mix depend on its inputs
    expect(await run(page, 'edit_graph', { changes: STONE.toReversed() })).toEqual({ done: true, graph: 'material', compiles: true, warnings: [] });
    await editor.expectCompiled();
    const { nodes } = await run(page, 'get_graph');
    expect(nodes.find(({ name }) => name === 'Surface').inputs).toEqual({ A: 'Dark.color', B: 'Bright.color', alpha: 'Mask.Result' });
    expect(nodes.find(({ name }) => name === 'Bright').properties).toEqual({ color: '#ffcc88' });
    expect(nodes.find(({ name }) => name === 'Output').inputs).toEqual({ albedo: 'Surface.Result' });

    await run(page, 'undo');
    expect(await getContent(page)).toBe(before);
    expect(await page.evaluate(() => vik.app.history.can_undo)).toBe(false);
});

test('a node can have the name of its type', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const changes = [
        { do: 'add', name: 'Color', type: 'constants/Color', properties: { color: '#ff8800' } },
        { do: 'connect', from: 'Color', to: 'Output.albedo' },
    ];
    expect(await run(page, 'edit_graph', { changes })).toEqual({ done: true, graph: 'material', compiles: true, warnings: [] });
    expect((await run(page, 'edit_graph', { changes: changes.slice(0, 1) })).error).toContain('already');
    await editor.expectCompiled();
});

test('if a change is not valid nothing is changed', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await run(page, 'edit_graph', { changes: STONE });
    const before = await getContent(page);
    const cases = [
        [{ do: 'add', name: 'X', type: 'math/Nope' }, 'math/Nope'],
        [{ do: 'add', name: 'Mask', type: 'math/Add' }, 'already'],
        [{ do: 'add', name: '12', type: 'math/Add' }, 'number'],
        [{ do: 'set', node: 'Nobody', properties: {} }, 'Stains'], // says the ones that there are
        [{ do: 'set', node: 'Stains', properties: { Size: 3 } }, '"Scale"'],
        [{ do: 'set', node: 'Stains', properties: { Scale: 'big' } }, 'a number'],
        [{ do: 'set', node: 'Stains', properties: { Octaves: 90 } }, 'from 1 to 6'],
        [{ do: 'set', node: 'Dark', properties: { color: 'red' } }, '#ff8800'],
        [{ do: 'set', node: 'Mask', inputs: { D: 'Stains' } }, '"lower"'],
        [{ do: 'set', node: 'Mask', inputs: { C: 0.5 } }, 'constants/Number'],
        [{ do: 'connect', from: 'Surface', to: 'Output.roughness' }, 'VecToComps'],
        [{ do: 'connect', from: 'Surface', to: 'Stains.coordinate' }, 'loop'],
        [{ do: 'connect', from: 'Mask.Nope', to: 'Output.alpha' }, '"Result"'],
        [{ do: 'remove', node: 'Output' }, 'Output'],
        [{ do: 'explode' }, 'one of'],
    ];
    for (const [change, text] of cases) {
        // the first one is valid
        const { error } = await run(page, 'edit_graph', { changes: [{ do: 'set', node: 'Stains', properties: { Scale: 20 } }, change] });
        expect(error, JSON.stringify(change)).toContain(text);
        expect(await getContent(page), JSON.stringify(change)).toBe(before);
    }
    await editor.expectCompiled();
    await run(page, 'undo');
    expect(await page.evaluate(() => vik.app.graph._nodes.length)).toBe(1); // the failed ones are not steps
});

test('nodes are changed, renamed and removed', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await run(page, 'edit_graph', { changes: STONE });
    const result = await run(page, 'edit_graph', { changes: [
        { do: 'set', node: 'Surface', inputs: { alpha: null }, properties: { alpha: 0.25 } },
        { do: 'remove', node: 'Mask' },
        { do: 'rename', node: 'Dark', name: 'Shade' },
    ] });
    expect(result.warnings).toEqual(['Not connected to Output, so they do nothing: Stains']);
    const { nodes } = await run(page, 'get_graph');
    expect(nodes.map(({ name }) => name).sort()).toEqual(['Bright', 'Output', 'Shade', 'Stains', 'Surface']);
    expect(nodes.find(({ name }) => name === 'Surface')).toMatchObject({ properties: { alpha: 0.25 }, inputs: { A: 'Shade.color' } });
});

test('images and examples are used by name', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const { textures, examples } = await run(page, 'list_assets');
    expect(textures).toContain('lava');
    expect(examples).toContain('Lava');
    expect(await run(page, 'edit_graph', { changes: [
        { do: 'add', name: 'Photo', type: 'texture/TextureSample', properties: { name: 'lava' } },
        { do: 'connect', from: 'Photo', to: 'Output.emission' },
    ] })).toMatchObject({ compiles: true });
    expect(await page.evaluate(() => vik.app.graph.shader_output.samplers.map(({ name }) => name))).toContain('lava');
    expect((await run(page, 'edit_graph', { changes: [{ do: 'set', node: 'Photo', properties: { name: '../x' } }] })).error).toContain('"lava"');
    expect((await run(page, 'get_graph', { example: 'Lava' })).nodes.length).toBeGreaterThan(10);
    expect((await run(page, 'open_graph', { example: 'https://example.com/x' })).error).toContain('There is no example');
    expect((await run(page, 'open_graph', { example: 'Checkers' })).compiles).toBe(true);
    expect(await run(page, 'edit_graph', { changes: [{ do: 'add', name: 'Layer', type: 'materials/Material', properties: { material: 'Lava' } }] })).toMatchObject({ done: true });
    await editor.expectCompiled();
});

test('the scene is changed', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    const { scene } = await run(page, 'set_scene', { mesh: 'box', light_color: '#ff0000', light_direction: [0, 1, 0], environment: 'stormydays_large', show_grid: false, blending: true });
    expect(scene).toMatchObject({ mesh: 'box', light_color: '#ff0000', light_direction: [0, 1, 0], environment: 'stormydays_large', show_grid: false, blending: true });
    expect((await run(page, 'set_scene', { light_direction: [0, 0, 0] })).error).toContain('light_direction');
    expect((await run(page, 'set_scene', { mesh: 'house' })).error).toContain('suzanne');
    const { error, scene: { material } = {} } = await run(page, 'set_scene', { material: 'toon' });
    if (renderer === 'three-nodes') expect(material).toBe('toon');
    else expect(error).toContain('raw shader');
});

test('the preview is described', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await run(page, 'set_scene', { mesh: 'sphere' });
    await run(page, 'edit_graph', { changes: [{ do: 'add', name: 'Red', type: 'constants/Color', properties: { color: '#ff0000' } }, { do: 'connect', from: 'Red', to: 'Output.emission' }] });
    const seen = await run(page, 'look_at_preview');
    expect(seen).toMatchObject({ visible: true, compiles: true, mesh: 'sphere' });
    expect(seen.covers).toBeGreaterThan(0.1);
    expect(seen.covers).toBeLessThan(0.7);
    expect(seen.average_color).toMatch(/^#f/);
    await expect(page.locator('#agent_actions img')).toHaveCount(1);
});

test('the value of any node is read', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    await run(page, 'edit_graph', { changes: [
        { do: 'add', name: 'UV', type: 'coordinates/TextureCoords' },
        { do: 'add', name: 'Parts', type: 'coordinates/VecToComps', inputs: { vec: 'UV' } },
        { do: 'add', name: 'Half', type: 'constants/Number', properties: { value: 0.5 } }, // has no preview in the graph
        { do: 'add', name: 'Hard', type: 'math/Step', inputs: { edge: 'Half', value: 'Parts.y' } },
        { do: 'add', name: 'Alone', type: 'math/Abs' },
    ] });
    await page.evaluate(() => vik.app.togglePreviews?.()); // they do not have to be seen
    const nodes = ['Half', 'Parts.x', 'Parts.y', 'Hard', 'Alone'];
    const result = await run(page, 'look_at_nodes', { nodes });
    if (renderer === 'ez') {
        expect(result.error).toContain('can\'t draw');
        return;
    }
    const [half, x, y, hard, alone] = result.values;
    expect(half).toMatchObject({ node: 'Half', type: 'float', same_everywhere: true });
    expect(half.value.average).toBeCloseTo(0.5, 1);
    expect(x.node).toBe('Parts.x');
    for (const { value } of [x, y]) {
        expect(value.min).toBeLessThan(0.1);
        expect(value.average).toBeCloseTo(0.5, 1);
        expect(value.max).toBeGreaterThan(0.9);
    }
    expect(x.map[0]).toMatch(/^0.*9$/);
    expect(y.map[0] > y.map.at(-1)).toBe(true); // up is 1
    expect(hard.at_0_or_less).toBeCloseTo(0.5, 1);
    expect(hard.at_1_or_more).toBeCloseTo(0.5, 1);
    expect(alone.note).toContain('no value');
    await expect(page.locator('#agent_actions img')).toHaveCount(4);
});

// their images are still being made then, and with WebGPU they share what is compiled
for (const part of [1, 2, 3, 4]) {
    test(`the nodes can be read just after a change, part ${part}`, async ({ editor, page, renderer }) => {
        test.skip(renderer === 'ez', 'it has no previews');
        await editor.open('empty_graph.json');
        const wrong = [];
        for (let n = part; n <= 24; n += 4) {
            await run(page, 'open_graph', { example: 'empty' });
            // other code each time, with a known result
            const chain = [...n.toString(3)].map((digit) => ['Sin', 'Abs', 'OneMinus'][digit]);
            const { value } = await page.evaluate(async ([chain, wait]) => {
                await vik.agent.run('edit_graph', { changes: [
                    { do: 'add', name: 'UV', type: 'coordinates/TextureCoords' },
                    ...chain.map((op, i) => ({ do: 'add', name: `Step ${i}`, type: `math/${op}`, inputs: { A: i ? `Step ${i - 1}` : 'UV' } })),
                    { do: 'add', name: 'Parts', type: 'coordinates/VecToComps', inputs: { vec: `Step ${chain.length - 1}` } },
                    { do: 'add', name: 'Zero', type: 'math/Mul', properties: { B: 0 }, inputs: { A: 'Parts.x' } },
                ] });
                await new Promise((resolve) => setTimeout(resolve, wait));
                return (await vik.agent.run('look_at_nodes', { nodes: ['Zero'] })).result.values[0];
            }, [chain, (Math.floor(n / 4) % 6) * 16]);
            if (value.max > 0.01) wrong.push(n);
        }
        expect(wrong).toEqual([]);
        // and then the ones of the graph are made
        await expect.poll(() => page.evaluate(() => vik.app.graph._nodes.filter((node) => node.isPreviewVisible?.() && !vik.app.previews.getImage(node)).length)).toBe(0);
    });
}

test('reading the nodes does not change the preview or the graph', async ({ editor, page, renderer }) => {
    test.skip(renderer === 'ez', 'it has no previews');
    await editor.open('lava.json');
    const before = await getContent(page);
    const color = await editor.previewColor();
    const { nodes } = await run(page, 'get_graph');
    const names = nodes.filter(({ name }) => name !== 'Output').slice(0, 12).map(({ name }) => name);
    const { values } = await run(page, 'look_at_nodes', { nodes: names });
    expect(values).toHaveLength(names.length);
    expect(values.filter(({ note }) => note)).toEqual([]);
    expect(await getContent(page)).toBe(before);
    const after = await editor.previewColor();
    expect(Math.max(...after.map((value, i) => Math.abs(value - color[i])))).toBeLessThan(60); // it moves
});

test('the warnings say what is not used', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes', 'the others use the same inputs always');
    await editor.open('empty_graph.json');
    await run(page, 'set_scene', { material: 'standard' });
    const result = await run(page, 'edit_graph', { changes: [
        { do: 'add', name: 'Shine', type: 'constants/Number', properties: { value: 50 } },
        { do: 'connect', from: 'Shine', to: 'Output.gloss' },
        { do: 'add', name: 'Empty', type: 'math/OneMinus' },
        { do: 'connect', from: 'Empty', to: 'Output.roughness' },
    ] });
    expect(result.warnings.join('\n')).toContain('"Output.gloss" is ignored by a Standard material');
    expect(result.warnings.join('\n')).toContain('"Empty.A" has nothing connected');
});

test('the input is checked', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const [name, input, text] of [
        ['edit_graph', {}, 'changes is missing'],
        ['edit_graph', { changes: 'add' }, 'a list'],
        ['edit_graph', { changes: [{ do: 'set', node: 3 }] }, 'a string'],
        ['describe_nodes', { types: [] }, 'list'],
        ['set_scene', { constructor: 1 }, 'constructor'],
        ['nothing', {}, 'no tool'],
    ]) expect((await run(page, name, input)).error, name).toContain(text);
});

test('the tab shows what was done, and undoes it', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.getByText('Agent', { exact: true }).click();
    await expect(page.locator('#Agent')).toContainText('Nothing yet');
    await run(page, 'edit_graph', { changes: STONE });
    await expect(page.locator('#agent_actions')).toContainText('Change the graph: 5 new, 1 changed');
    await page.locator('#agent_undo').click();
    await expect.poll(() => editor.nodeTypes()).toEqual(['core/Output']);
    await expect(page.locator('#agent_undo')).toBeDisabled();
});

test('the browser gets the tools', async ({ editor, page }) => {
    await page.addInitScript(() => {
        window.given = {};
        Object.defineProperty(document, 'modelContext', { value: { registerTool: async (tool) => { window.given[tool.name] = tool; } } });
    });
    await editor.open('empty_graph.json');
    await expect(page.locator('#agent_state')).toContainText('ready for one');
    const tools = await page.evaluate(() => Object.values(given).map(({ name, description, inputSchema, annotations }) => ({ name, description, inputSchema, annotations })));
    expect(tools.length).toBeGreaterThan(8);
    for (const { name, description, inputSchema } of tools) {
        expect(name).toMatch(/^[a-z_]+$/);
        expect(description.length).toBeGreaterThan(20);
        expect(inputSchema.type).toBe('object');
    }
    expect(tools.find(({ name }) => name === 'look_at_nodes').annotations.readOnlyHint).toBe(true);
    expect(tools.find(({ name }) => name === 'edit_graph').annotations.readOnlyHint).toBe(false);
    expect(await page.evaluate((changes) => given.edit_graph.execute({ changes }), STONE)).toMatchObject({ compiles: true });
    // it is only JSON
    const seen = await page.evaluate(() => given.look_at_preview.execute('{}'));
    expect(seen.visible).toBe(true);
    expect(seen.images).toBeUndefined();
});

const LAYERS = [
    { do: 'group', name: 'Pattern', nodes: ['Stains', 'Mask'], color: '#88a055' },
    { do: 'group', name: 'Colors', nodes: ['Dark', 'Bright'] },
];
const readGroups = async (page) => Object.fromEntries(((await run(page, 'get_graph')).groups || []).map(({ name, nodes }) => [name, nodes.sort()]));

test('the nodes are put in groups', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await run(page, 'edit_graph', { changes: STONE });
    const before = await run(page, 'get_graph');
    expect(before.groups).toBeUndefined();
    expect(await run(page, 'edit_graph', { changes: LAYERS })).toMatchObject({ done: true, compiles: true, warnings: [] });
    const { groups, nodes } = await run(page, 'get_graph');
    expect(groups.find(({ name }) => name === 'Pattern').color).toBe('#88a055');
    expect(await readGroups(page)).toEqual({ Pattern: ['Mask', 'Stains'], Colors: ['Bright', 'Dark'] }); // and nothing else
    expect(nodes.map(({ name }) => name).sort()).toEqual(before.nodes.map(({ name }) => name).sort());

    // they stay when there are new nodes, and a group can change
    await run(page, 'edit_graph', { changes: [{ do: 'add', name: 'Rough', type: 'constants/Number' }, { do: 'connect', from: 'Rough', to: 'Output.roughness' }] });
    expect(await readGroups(page)).toEqual({ Pattern: ['Mask', 'Stains'], Colors: ['Bright', 'Dark'] });
    await run(page, 'edit_graph', { changes: [{ do: 'group', name: 'Colors', nodes: ['Dark', 'Bright', 'Mask'] }] });
    expect(await readGroups(page)).toEqual({ Pattern: ['Stains'], Colors: ['Bright', 'Dark', 'Mask'] });
    // one without nodes is not left there
    await run(page, 'edit_graph', { changes: [{ do: 'group', name: 'Colors', nodes: ['Dark', 'Bright', 'Mask', 'Stains'] }] });
    expect(Object.keys(await readGroups(page))).toEqual(['Colors']);
    await run(page, 'edit_graph', { changes: [{ do: 'ungroup', name: 'Colors' }] });
    expect(await readGroups(page)).toEqual({});
    await run(page, 'undo');
    expect(await readGroups(page)).toEqual({ Colors: ['Bright', 'Dark', 'Mask', 'Stains'] });
    await editor.expectCompiled();
});

test('a group that is not valid changes nothing', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await run(page, 'edit_graph', { changes: [...STONE, ...LAYERS] });
    const before = await page.evaluate(() => JSON.stringify(vik.app.document.getContent()));
    for (const [change, text] of [
        [{ do: 'group', nodes: ['Dark'] }, 'name'],
        [{ do: 'group', name: 'X' }, 'needs its nodes'],
        [{ do: 'group', name: 'X', nodes: ['Nobody'] }, 'no node "Nobody"'],
        [{ do: 'group', name: 'X', nodes: ['Dark'], color: 'red' }, '#ff8800'],
        [{ do: 'ungroup', name: 'X' }, '"Pattern"'],
    ]) expect((await run(page, 'edit_graph', { changes: [change] })).error, JSON.stringify(change)).toContain(text);
    expect((await run(page, 'edit_graph', { changes: [{ do: 'group', name: 'X', nodes: ['Dark'] }, { do: 'group', name: 'Y', nodes: ['Dark'] }] })).error).toContain('only be in one');
    expect(await page.evaluate(() => JSON.stringify(vik.app.document.getContent()))).toBe(before);
});

// Left is red, right is green, up is blue
const SIDES = [
    { do: 'add', name: 'Direction', type: 'coordinates/NormalLocal' },
    { do: 'add', name: 'Axis', type: 'coordinates/VecToComps', inputs: { vec: 'Direction' } },
    { do: 'add', name: 'Left', type: 'math/Mul', properties: { B: -1 }, inputs: { A: 'Axis.x' } },
    { do: 'add', name: 'Color', type: 'coordinates/CompsToVec', inputs: { x: 'Left', y: 'Axis.x', z: 'Axis.y' } },
    { do: 'connect', from: 'Color', to: 'Output.emission' },
];

test('the preview is seen from other sides, and the person does not notice it', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    await run(page, 'set_scene', { mesh: 'sphere' });
    if (renderer === 'ez') {
        expect((await run(page, 'look_at_preview', { view: 'back' })).error).toContain('renderer');
        return;
    }
    const made = await run(page, 'edit_graph', { changes: [{ do: 'add', name: 'Black', type: 'constants/Color', properties: { color: '#000000' } }, { do: 'connect', from: 'Black', to: 'Output.albedo' }, ...SIDES] });
    expect(made.error).toBeUndefined();
    const before = await editor.previewColor();
    const content = await getContent(page);
    const middle = async (input) => {
        const { colors } = await run(page, 'look_at_preview', input);
        return colors[4].split(' ')[5].match(/[\da-f]{2}/g).map((value) => parseInt(value, 16));
    };
    const strongest = (color) => color.indexOf(Math.max(...color));
    expect(strongest(await middle({ view: 'left' }))).toBe(0);
    expect(strongest(await middle({ view: 'right' }))).toBe(1);
    expect(strongest(await middle({ view: 'top' }))).toBe(2);

    const far = await run(page, 'look_at_preview', { view: 'front' });
    const close = await run(page, 'look_at_preview', { view: 'front', zoom: 3 });
    expect(far).toMatchObject({ view: 'front', zoom: 1, mesh: 'sphere' });
    expect(close.covers).toBeGreaterThan(far.covers * 1.5);
    for (const mesh of ['box', 'floor', 'pool']) expect(await run(page, 'look_at_preview', { mesh }), mesh).toMatchObject({ mesh, visible: true });
    expect((await run(page, 'look_at_preview', { zoom: 90 })).error).toContain('from 1 to 6');
    expect((await run(page, 'look_at_preview', { view: 'inside' })).error).toContain('front');

    expect(await page.evaluate(() => vik.app.preview.view.mesh)).toBe('sphere');
    expect(await getContent(page)).toBe(content);
    const after = await editor.previewColor();
    expect(Math.max(...after.map((value, i) => Math.abs(value - before[i])))).toBeLessThan(5);
});

test('the preview says how much detail and color there is', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await run(page, 'set_scene', { mesh: 'sphere' });
    await run(page, 'edit_graph', { changes: [{ do: 'add', name: 'Grey', type: 'constants/Color', properties: { color: '#808080' } }, { do: 'connect', from: 'Grey', to: 'Output.emission' }] });
    const plain = await run(page, 'look_at_preview');
    await run(page, 'edit_graph', { changes: [
        { do: 'add', name: 'Grain', type: 'procedural/Noise', properties: { Scale: 40 } },
        { do: 'add', name: 'Dots', type: 'math/SmoothStep', properties: { lower: 0.45, upper: 0.55 }, inputs: { C: 'Grain' } },
        { do: 'add', name: 'Orange', type: 'constants/Color', properties: { color: '#ff6000' } },
        { do: 'add', name: 'Dark', type: 'constants/Color', properties: { color: '#200800' } },
        { do: 'add', name: 'Spots', type: 'math/Mix', inputs: { A: 'Dark', B: 'Orange', alpha: 'Dots' } },
        { do: 'connect', from: 'Spots', to: 'Output.emission' },
    ] });
    const spots = await run(page, 'look_at_preview');
    expect(spots.detail).toBeGreaterThan(plain.detail * 2);
    expect(spots.saturation).toBeGreaterThan(plain.saturation);
});

test('the graph is given as a link and as a file', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await run(page, 'edit_graph', { changes: [...STONE, ...LAYERS] });
    const before = await getContent(page);
    const { url, ...left_out } = await run(page, 'share_link');
    expect(left_out).toEqual({});
    const { graph } = await run(page, 'save_graph');
    await run(page, 'open_graph', { example: 'empty' });
    expect(await page.evaluate((url) => vik.app.files.openLink(url), url)).toBe(true);
    expect(await getContent(page)).toBe(before);
    await run(page, 'open_graph', { example: 'empty' });
    await page.evaluate((graph) => vik.app.document.setContent(graph), graph);
    expect(await getContent(page)).toBe(before);
});

test('the graph that an agent replaces can be restored, also in another visit', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.getByText('Agent', { exact: true }).click();
    await run(page, 'open_graph', { example: 'Checkers' });
    await expect(page.locator('#agent_copies')).toHaveCount(0); // there was nothing in it
    await run(page, 'open_graph', { example: 'empty' });
    await run(page, 'edit_graph', { changes: STONE });
    const before = await getContent(page);
    await run(page, 'open_graph', { example: 'Lava' });
    await expect(page.locator('#agent_copies li')).toHaveCount(2);
    await expect(page.locator('#agent_copies li').first()).toContainText('6 nodes');

    await editor.open('empty_graph.json');
    await page.getByText('Agent', { exact: true }).click();
    await page.locator('#agent_copies li').first().getByRole('button').click();
    await expect.poll(() => getContent(page)).toBe(before);
    await editor.expectCompiled();
});

test('the tab says if there is an agent', async ({ editor, page }) => {
    await page.addInitScript(() => Object.defineProperty(document, 'modelContext', { value: { registerTool: async () => {} } }));
    await editor.open('empty_graph.json');
    await page.getByText('Agent', { exact: true }).click();
    await expect(page.locator('#agent_state')).toContainText('No agent has used');
    await run(page, 'get_graph');
    await expect(page.locator('#agent_state')).toContainText('is using this editor');
});

test('there are steps to connect each agent', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const setup = page.locator('#agent_setup');
    await page.locator('#use_agent').click();
    await expect(setup).toContainText('http://127.0.0.1');
    await expect(setup).not.toContainText('graph=');
    const link = await setup.getByRole('link', { name: 'Write it in ChatGPT' }).getAttribute('href');
    expect(new URL(link).searchParams.get('prompt')).toContain('Open the shader editor http://127.0.0.1');

    await setup.getByRole('button', { name: 'Codex CLI', exact: true }).click();
    await expect(setup).toContainText('codex mcp add shader-editor -- npx');
    await setup.getByRole('button', { name: 'Cursor and others', exact: true }).click();
    const config = JSON.parse(await setup.locator('.font-mono').first().textContent());
    expect(config.mcpServers['shader-editor'].args).toContain('--categoryExperimentalWebmcp=true');
    await setup.getByRole('button', { name: 'Claude Code', exact: true }).click();
    await expect(setup).toContainText('claude mcp add --scope user shader-editor -- npx');

    // it is remembered, and the tab opens the same
    await page.mouse.click(20, 600);
    await expect(setup).toHaveCount(0);
    await page.getByText('Agent', { exact: true }).click();
    await page.locator('#agent_connect').click();
    await expect(setup.getByRole('button', { name: 'Claude Code', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('the person is told that an agent started', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const notice = page.locator('#agent_started');
    await expect(notice).toHaveCount(0);
    await run(page, 'edit_graph', { changes: STONE });
    await notice.getByRole('button', { name: 'See what it does' }).click();
    await expect(page.locator('#agent_actions')).toBeVisible();
    await expect(notice).toHaveCount(0);
    // only once
    await page.getByText('Palette', { exact: true }).click();
    await run(page, 'get_graph');
    await expect(notice).toHaveCount(0);
});
