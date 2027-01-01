/**
 * What an agent can do in the editor. It does not know how the agent is connected: see webmcp.js.
 *
 * Each tool is {name, title, description, input, reads, run}. `input` is a JSON schema, `reads` says that it changes nothing, and
 * run(input, editor) returns what the agent gets, as JSON. It can also have `images`, [{title, canvas}], that are taken out of the
 * answer: they are shown to the person, and an agent that can receive images gets them.
 */
import { loadGraph, loadGraphFile, loadList } from '../editor/assets.js';
import { describeType, getOutputName, getTypes, isValue } from '../editor/catalog.js';
import { readContent } from '../editor/format.js';
import { LiteGraph, ShaderGraph } from '../editor/libraries.js';
import { getPalette } from '../editor/palette.js';
import { describePreview, describeValue } from './look.js';
import { ToolError, getNodeName, parseOutput } from './names.js';
import { describeGraph, getWarnings } from './read.js';
import { applyChanges, applyScene, findExample, isLinear, loadMaterials } from './write.js';

const MESHES = ['sphere', 'box', 'plane', 'floor', 'pool', 'torus', 'lee', 'suzanne', 'grass'];
const IMAGE_WIDTH = 512;

const GUIDE = [
    'A material is a graph of nodes that ends in the node Output. Work in this order: see the nodes here, read the ones that you need with describe_nodes, make the graph with edit_graph, and check it with look_at_preview.',
    'If something does not look right, use look_at_nodes from the first nodes to the last ones: it says which step is wrong. A mask that is all 0 or all 1 is the most common problem.',
    'Build in layers: a pattern (Noise, Voronoi or an image), a mask from it (SmoothStep with close limits), and Mix with that same mask for the color, the roughness and the metalness.',
    'Real surfaces are never the same everywhere. Give the color at least two or three tones with Gradient or Mix, change the roughness with a noise, and add relief with HeightToNormal from the same height.',
    'Use the material "standard", or "physical" for glass, water, varnish and cloth. It is changed with set_scene. Colors of real things are not pure: avoid 0 and 255.',
    'Give each node a short name that says what it is, like "Moss mask": the person reads them, and they are in the exported code.',
    'The numbers of the nodes have three decimals.',
];

const object = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const text = (description) => ({ type: 'string', description });

function getState(editor) {
    return {
        compiles: !editor.material_error,
        ...(editor.material_error && { error: String(editor.material_error).slice(0, 2000) }),
        warnings: getWarnings(editor),
    };
}

function getScene(editor) {
    const { view, scene_properties: scene } = editor;
    return {
        mesh: view.mesh,
        material: editor.materials ? editor.material_id : 'raw shader',
        light_color: scene.color,
        light_direction: [scene.light_dir_x, scene.light_dir_y, scene.light_dir_z],
        environment: editor.textures.environment,
        alpha_threshold: scene.alpha_threshold,
        blending: view.flags.blending,
        blending_mode: view.flags.blending_mode,
        two_sided: view.flags.two_sided,
        show_grid: view.show_grid,
        show_skybox: view.show_skybox,
    };
}

const getExamples = async () => (await loadList('graph')).filter(Boolean);

async function needExample(name) {
    const examples = await getExamples();
    const example = findExample(examples, name);
    if (!example) throw new ToolError(`There is no example "${name}". The examples are: ${examples.join(', ')}`);
    return example;
}

export const tools = [
    {
        name: 'list_nodes',
        title: 'List the nodes',
        description: 'Start here. How to make a material in this shader editor, and all the types of nodes with what each one does.',
        input: object({}),
        reads: true,
        run() {
            const categories = getPalette().filter(({ name }) => name !== 'tools').map(({ name, nodes }) => [name, Object.fromEntries(nodes.map(({ id, desc }) => [id, desc]))]);
            return { guide: GUIDE, nodes: { core: { 'core/Output': LiteGraph.registered_node_types['core/Output'].desc }, ...Object.fromEntries(categories) } };
        },
    },
    {
        name: 'describe_nodes',
        title: 'Explain some nodes',
        description: 'Everything about some types of nodes: when to use them, and what each input, output and property means. Read core/Output before the first material.',
        input: object({ types: { type: 'array', items: { type: 'string' }, minItems: 1, description: 'like ["core/Output", "procedural/Noise", "math/SmoothStep"]' } }, ['types']),
        reads: true,
        run({ types }, editor) {
            const known = getTypes();
            const unknown = types.filter((type) => !known.includes(type));
            if (unknown.length) throw new ToolError(`There are no types ${unknown.join(', ')}. See list_nodes, they are like "math/Mix"`);
            return {
                nodes: types.map(describeType),
                ...(types.includes('core/Output') && editor.materials && { inputs_of_each_material: editor.getMaterialInputs() }),
            };
        },
    },
    {
        name: 'list_assets',
        title: 'List the images, meshes and examples',
        description: 'The images, environments, meshes and example materials that come with the editor.',
        input: object({}),
        reads: true,
        async run(_, editor) {
            const names = (kind) => (editor.images[kind] || []).map((file) => file.replace(/\.[^.]*$/, ''));
            return { textures: names('texture'), environments: names('cubemap'), meshes: MESHES, examples: await getExamples() };
        },
    },
    {
        name: 'get_graph',
        title: 'Read the graph',
        description: 'The graph that is open: its nodes, with the properties that were changed and what is connected to each input, the scene, and its problems. With `example` it reads one of the examples without opening it, to learn how it is made.',
        input: object({ example: text('one of the examples of list_assets. Leave it out for the graph that is open') }),
        reads: true,
        async run({ example }, editor) {
            if (example === undefined) return { nodes: describeGraph(editor.graph), scene: getScene(editor), ...getState(editor) };
            const name = await needExample(example);
            const data = readContent(await loadGraph(name));
            const graph = ShaderGraph.createTemporary(data);
            return { example: name, nodes: describeGraph(graph), scene: { mesh: data.mesh, material: graph.material } };
        },
    },
    {
        name: 'edit_graph',
        title: 'Change the graph',
        description: 'Changes the graph that is open with a list of changes. If one of them is not valid nothing is changed, and the error says why. All of them are one step for Undo. ' +
            'Write a slot as "node.slot", like "Moss mask.Result". The order is not important, and nodes of the same list can be used. Returns if it compiles, and what is not right.',
        input: object({
            changes: {
                type: 'array',
                minItems: 1,
                description: '{"do":"add","name":"Moss mask","type":"math/SmoothStep","properties":{"lower":0.5,"upper":0.55},"inputs":{"C":"Stains.result"}} adds a node. ' +
                    '{"do":"set","node":"Stains","properties":{"Scale":8},"inputs":{"coordinate":null}} changes one, and null disconnects an input. ' +
                    '{"do":"connect","from":"Moss color.Result","to":"Output.albedo"}, {"do":"disconnect","to":"Output.alpha"}, {"do":"remove","node":"#12"} and {"do":"rename","node":"#12","name":"Rust"}.',
                items: object({
                    do: { type: 'string', enum: ['add', 'set', 'connect', 'disconnect', 'remove', 'rename'] },
                    name: text('the name of the new node, or the new name'),
                    type: text('the type of the new node, like "procedural/Noise"'),
                    node: text('the node to set, remove or rename'),
                    properties: { type: 'object', description: 'values by name of the property' },
                    inputs: { type: 'object', description: 'for each input, the output that is connected to it, or null' },
                    from: text('an output'),
                    to: text('an input'),
                }, ['do']),
            },
            arrange: { type: 'boolean', description: 'false to leave the nodes where they are. By default they are placed again when there are new ones' },
        }, ['changes']),
        async run({ changes, arrange = true }, editor) {
            const materials = await loadMaterials(editor.graph, changes);
            let added = 0;
            editor.edit(() => {
                added = applyChanges(editor, changes, materials);
                if (added && arrange) editor.arrange();
            });
            await editor.settle();
            return { done: true, ...getState(editor) };
        },
    },
    {
        name: 'set_scene',
        title: 'Change the scene',
        description: 'Changes the kind of material, the mesh of the preview, the light, the environment and how it is blended. Only what is given is changed.',
        input: object({
            material: { type: 'string', enum: ['standard', 'physical', 'phong', 'lambert', 'toon', 'basic'], description: 'standard is the normal one, and physical also has clearcoat, transmission, sheen and iridescence' },
            mesh: { type: 'string', enum: MESHES, description: 'sphere is good for most materials, plane and box to see a pattern, pool for water' },
            light_color: text('like "#ffffff"'),
            light_direction: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3, description: 'from the object to the light, each number from -1 to 1' },
            environment: text('one of the environments of list_assets, it is what the material reflects'),
            alpha_threshold: { type: 'number', minimum: 0, maximum: 1, description: 'for the alpha clip of Output' },
            blending: { type: 'boolean', description: 'true to see the alpha' },
            blending_mode: { type: 'string', enum: ['alpha_blended', 'additive', 'substractive', 'multiplicative', 'screen'] },
            two_sided: { type: 'boolean' },
            flip_normals: { type: 'boolean' },
            show_grid: { type: 'boolean' },
            show_skybox: { type: 'boolean' },
        }),
        async run(input, editor) {
            editor.edit(() => applyScene(editor, input, MESHES));
            await editor.settle();
            return { done: true, scene: getScene(editor), ...getState(editor) };
        },
    },
    {
        name: 'open_graph',
        title: 'Open an example or an empty graph',
        description: 'Replaces the graph that is open with one of the examples, or with an empty one. The person can go back with Undo. Use it for a new material, and not to change the one that is open.',
        input: object({ example: text('one of the examples of list_assets, or "empty"') }, ['example']),
        async run({ example }, editor) {
            const data = example === 'empty' ? await loadGraphFile('empty_graph.json') : await loadGraph(await needExample(example));
            editor.setContent(data);
            await editor.settle();
            return { done: true, nodes: describeGraph(editor.graph), scene: getScene(editor), ...getState(editor) };
        },
    },
    {
        name: 'look_at_preview',
        title: 'Look at the preview',
        description: 'How the material looks now, seen by the camera of the preview: a small map of its colors, its brightness, and the errors. The image itself is in the tab Prompt of the page and in the panel Preview, take a screenshot if you can.',
        input: object({}),
        reads: true,
        async run(_, editor) {
            const clean = await editor.capturePreview(IMAGE_WIDTH, true);
            return { mesh: editor.view.mesh, ...describePreview(clean), ...getState(editor), images: [{ title: 'Preview', canvas: await editor.capturePreview(IMAGE_WIDTH, false) }] };
        },
    },
    {
        name: 'look_at_nodes',
        title: 'Look at the value of some nodes',
        description: 'The value of any nodes of the graph, before the light: its minimum, average and maximum, how much of it is 0 or 1, and a small map of it, where 0 is black and 9 is white. ' +
            'To find in which step something goes wrong, or to choose the limits of a mask. Values under 0 are seen as 0, and over 1 as 1: use a Remap to see them. The images are in the tab Prompt of the page.',
        input: object({
            nodes: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 12, description: 'names of nodes, or of one of their outputs, like ["Stains", "Cells.edge"]' },
        }, ['nodes']),
        reads: true,
        async run({ nodes }, editor) {
            if (!editor.has_previews) throw new ToolError('This renderer can\'t draw the values of the nodes');
            const requests = nodes.map((name) => {
                const { node, slot } = parseOutput(editor.graph, name);
                return { node, slot, name: node.outputs.filter(isValue).length > 1 ? `${getNodeName(node)}.${getOutputName(node, slot)}` : getNodeName(node) };
            });
            const captures = await editor.captureNodes(requests);
            const images = [];
            const values = requests.map(({ node, slot, name }, i) => {
                if (!captures[i]) return { node: name, note: 'It has no value to show: something that it needs is not connected, or it is a whole material' };
                const output = node.outputs[slot];
                const type = LiteGraph.getOtputTypeFromMap(output.use_t ? node.T_out_types : output.types);
                images.push({ title: name, canvas: captures[i].image });
                return { node: name, type, ...describeValue(captures[i], type, isLinear(editor.graph)) };
            });
            return { values, images };
        },
    },
    {
        name: 'get_code',
        title: 'Read the code',
        description: 'The code of the material, as it is exported. It is long, and it is only needed if the person asks for it or if there is an error in it.',
        input: object({}),
        reads: true,
        run(_, editor) {
            return { kind: editor.code?.label, parts: (editor.code?.parts || []).map(({ title, language, text }) => ({ title, language, code: text })) };
        },
    },
    {
        name: 'undo',
        title: 'Undo',
        description: 'Undoes the last change of the graph, also if the person made it. Each call of edit_graph is one change.',
        input: object({}),
        async run(_, editor) {
            if (!editor.history.can_undo) throw new ToolError('There is nothing to undo');
            editor.history.undo();
            await editor.settle();
            return { done: true, nodes: describeGraph(editor.graph), ...getState(editor) };
        },
    },
];
