/**
 * What an agent can do in the editor. It does not know how the agent is connected: see webmcp.js.
 *
 * Each tool is {name, title, description, input, reads, run}. `input` is a JSON schema, `reads` says that it changes nothing, and
 * run(input, editor) returns what the agent gets, as JSON. It can also have `images`, [{title, canvas}], that are taken out of the
 * answer: they are shown to the person, and an agent that can receive images gets them.
 */
import { loadExamples, loadGraph, loadGraphFile } from '../editor/assets.js';
import { describeType, getOutputName, getTypes, isValue } from '../editor/catalog.js';
import { default_environment_properties, tone_mappings } from '../editor/environment.js';
import { readContent } from '../editor/format.js';
import { LiteGraph, ShaderGraph } from '../editor/libraries.js';
import { getPalette } from '../editor/palette.js';
import { describeGroups } from './groups.js';
import { describePreview, describeValue } from './look.js';
import { ToolError, getNodeName, parseOutput } from './names.js';
import { describeGraph, getWarnings } from './read.js';
import { applyChanges, applyScene, findExample, isLinear, loadMaterials } from './write.js';

const MESHES = ['sphere', 'shaderball', 'box', 'plane', 'floor', 'pool', 'torus', 'lee', 'suzanne', 'grass'];
const IMAGE_WIDTH = 512;

// Where the preview is seen from: the meshes are at 0, 0.5, 0. The ones that are flat on the floor are only seen from above
const VIEWS = { front: [0, 0, 1], back: [0, 0, -1], left: [-1, 0, 0], right: [1, 0, 0], top: [0, 1, 0.001] };
const FLAT = ['floor', 'pool'];

function getPlace({ view = 'front', zoom = 1, mesh }, editor) {
    mesh ??= editor.view.mesh;
    const [x, y, z] = VIEWS[view];
    const is_flat = FLAT.includes(mesh);
    const distance = is_flat ? 2.6 : 2;
    return { position: [x * distance, 0.5 + y * distance + (is_flat && !y ? 1.5 : 0), z * distance], zoom, mesh };
}

const GUIDE = [
    'A material is a graph of nodes that ends in the node Output. Work in this order: see the nodes here, read the ones that you need with describe_nodes, make the graph with edit_graph, and check it with look_at_preview.',
    'If something does not look right, use look_at_nodes from the first nodes to the last ones: it says which step is wrong. A mask that is all 0 or all 1 is the most common problem.',
    'Build in layers: a pattern (Noise, Voronoi, Bricks, Hexagons or an image), a mask from it (SmoothStep with close limits), and Mix with that same mask for the color, the roughness and the metalness.',
    'Real surfaces are never the same everywhere. Give the color at least two or three tones with Gradient or Mix, change the roughness with a noise, and add relief with HeightToNormal from the same height.',
    'Use the material "standard", or "physical" for glass, water, varnish and cloth, and "subsurface" for skin, wax, leaves and jade. It is changed with set_scene. Colors of real things are not pure: avoid 0 and 255.',
    'When there are more than about ten nodes, put them in groups by what they make, like "Stone", "Moss" and "Relief", with the change "group" of edit_graph.',
    'Give each node a short name that says what it is, like "Moss mask": the person reads them, and they are in the exported code.',
    'The numbers of the nodes have three decimals.',
];
const POSTPROCESS_GUIDE = [
    'The graph that is open is a post-process: it changes the image of the whole scene, and it ends in the node Output, that here only has a color. It has no mesh, so there are no normals, positions or materials.',
    'Almost all of them start with SceneColor, that gives the image. Change its UVs to move, repeat or blur it, use TextureCoords for the position in the screen, and SceneDistance for fog and outlines.',
    'The colors are linear and the light can be more than 1. The tone mapping comes after it.',
    ...GUIDE.slice(1, 2), ...GUIDE.slice(-2),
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
        ...(editor.has_lighting && Object.fromEntries(Object.keys(default_environment_properties).map((name) => [name, scene[name]]))),
        alpha_threshold: scene.alpha_threshold,
        blending: view.flags.blending,
        blending_mode: view.flags.blending_mode,
        two_sided: view.flags.two_sided,
        show_grid: view.show_grid,
        show_skybox: view.show_skybox,
    };
}

const readGroups = (graph) => (graph._groups.length ? { groups: describeGroups(graph, getNodeName) } : {});

async function needExample(name) {
    const examples = await loadExamples();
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
        run(_, editor) {
            const { kind } = editor.graph;
            const output = ShaderGraph.getOutputType(kind);
            const categories = getPalette(kind).filter(({ name }) => name !== 'tools').map(({ name, nodes }) => [name, Object.fromEntries(nodes.map(({ id, desc }) => [id, desc]))]);
            return { guide: kind === 'postprocess' ? POSTPROCESS_GUIDE : GUIDE, nodes: { core: { [output]: LiteGraph.registered_node_types[output].desc }, ...Object.fromEntries(categories) } };
        },
    },
    {
        name: 'describe_nodes',
        title: 'Explain some nodes',
        description: 'Everything about some types of nodes: when to use them, and what each input, output and property means. Read core/Output before the first material.',
        input: object({ types: { type: 'array', items: { type: 'string' }, minItems: 1, description: 'like ["core/Output", "procedural/Noise", "math/SmoothStep"]' } }, ['types']),
        reads: true,
        run({ types }, editor) {
            const known = getTypes(editor.graph.kind);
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
            return { textures: names('texture'), environments: names('cubemap'), meshes: MESHES, examples: await loadExamples() };
        },
    },
    {
        name: 'get_graph',
        title: 'Read the graph',
        description: 'The graph that is open: its nodes, with the properties that were changed and what is connected to each input, the scene, and its problems. With `example` it reads one of the examples without opening it, to learn how it is made.',
        input: object({ example: text('one of the examples of list_assets. Leave it out for the graph that is open') }),
        reads: true,
        async run({ example }, editor) {
            if (example === undefined) return { nodes: describeGraph(editor.graph), ...readGroups(editor.graph), scene: getScene(editor), ...getState(editor) };
            const name = await needExample(example);
            const data = readContent(await loadGraph(name));
            const graph = ShaderGraph.createTemporary(data);
            return { example: name, nodes: describeGraph(graph), ...readGroups(graph), scene: { mesh: data.mesh, material: graph.material } };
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
                    '{"do":"connect","from":"Moss color.Result","to":"Output.albedo"}, {"do":"disconnect","to":"Output.alpha"}, {"do":"remove","node":"#12"} and {"do":"rename","node":"#12","name":"Rust"}. ' +
                    '{"do":"group","name":"Moss","nodes":["Moss mask","Moss color"],"color":"#88a055"} puts nodes in a box with a title, or changes which ones are in it, and {"do":"ungroup","name":"Moss"} removes only the box.',
                items: object({
                    do: { type: 'string', enum: ['add', 'set', 'connect', 'disconnect', 'remove', 'rename', 'group', 'ungroup'] },
                    name: text('the name of the new node, the new name, or the one of the group'),
                    type: text('the type of the new node, like "procedural/Noise"'),
                    node: text('the node to set, remove or rename'),
                    properties: { type: 'object', description: 'values by name of the property' },
                    inputs: { type: 'object', description: 'for each input, the output that is connected to it, or null' },
                    from: text('an output'),
                    to: text('an input'),
                    nodes: { type: 'array', items: { type: 'string' }, description: 'all the nodes of the group' },
                    color: text('the color of the group, like "#88a055"'),
                }, ['do']),
            },
            arrange: { type: 'boolean', description: 'false to leave the nodes where they are. By default they are placed again when there are new ones or new groups' },
        }, ['changes']),
        async run({ changes, arrange = true }, editor) {
            const materials = await loadMaterials(editor.graph, changes);
            editor.edit(() => {
                const has_to_arrange = applyChanges(editor, changes, materials);
                if (has_to_arrange && arrange) editor.arrange();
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
            material: { type: 'string', enum: ['standard', 'physical', 'subsurface', 'phong', 'lambert', 'toon', 'basic'], description: 'standard is the normal one, physical also has clearcoat, transmission, sheen and iridescence, and subsurface is physical with light that goes through it' },
            mesh: { type: 'string', enum: MESHES, description: 'sphere is good for most materials, shaderball to see them in curves and edges, plane and box to see a pattern, pool for water' },
            light_color: text('like "#ffffff"'),
            light_direction: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3, description: 'from the object to the light, each number from -1 to 1' },
            environment: text('one of the environments of list_assets, it is what the material reflects. studio, sunset and overcast have a stronger and more real light, and studio is the best one for metals and glass'),
            environment_intensity: { type: 'number', minimum: 0, maximum: 3, description: 'how strong the light and the reflections of the environment are, 1 is the normal. Only for node materials, like the next two' },
            environment_rotation: { type: 'number', minimum: 0, maximum: 360, description: 'degrees, to move the reflections' },
            tone_mapping: { type: 'string', enum: tone_mappings, description: 'None shows the exact colors, and what is brighter than white is cut. The others keep the detail of strong lights: Neutral changes the colors the least, and AgX is softer' },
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
        description: 'Replaces the graph that is open with one of the examples, or with an empty one. The person can go back with Undo, and a copy of theirs is kept in the tab Agent. Use it for a new material, and not to change the one that is open.',
        input: object({ example: text('one of the examples of list_assets, or "empty"') }, ['example']),
        async run({ example }, editor) {
            const data = example === 'empty' ? await loadGraphFile('empty_graph.json') : await loadGraph(await needExample(example));
            const previous = editor.getContent();
            editor.setContent(data);
            editor.keepCopy(previous);
            await editor.settle();
            return { done: true, nodes: describeGraph(editor.graph), scene: getScene(editor), ...getState(editor) };
        },
    },
    {
        name: 'look_at_preview',
        title: 'Look at the preview',
        description: 'How the material looks now, seen by the camera of the preview: a small map of its colors, its brightness, and the errors. The image itself is in the tab Agent of the page and in the panel Preview, take a screenshot if you can. ' +
            'With `view`, `zoom` or `mesh` it is seen in another way, without changing what the person sees: look at the back, and closer for the small details. ' +
            '`contrast` is from the dark to the bright parts, `saturation` is 0 for grey, and `detail` is how much the brightness changes between close pixels: under 0.01 is smooth.',
        input: object({
            view: { type: 'string', enum: Object.keys(VIEWS), description: 'the side to look at. The front if only the others are given' },
            zoom: { type: 'number', minimum: 1, maximum: 6, description: '1 is the whole mesh' },
            mesh: { type: 'string', enum: MESHES, description: 'another mesh, only for this look' },
        }),
        reads: true,
        async run(input, editor) {
            const is_other = Object.keys(input).length > 0;
            if (is_other && !editor.can_look_around) throw new ToolError('This renderer can only be seen as the person sees it: leave out view, zoom and mesh');
            const from = is_other ? getPlace(input, editor) : undefined;
            const clean = await editor.capturePreview(IMAGE_WIDTH, true, from);
            const image = await editor.capturePreview(IMAGE_WIDTH, false, from);
            return {
                mesh: from?.mesh ?? editor.view.mesh,
                ...(from && { view: input.view ?? 'front', zoom: from.zoom }),
                ...describePreview(clean),
                ...getState(editor),
                images: [{ title: 'Preview', canvas: image }],
            };
        },
    },
    {
        name: 'look_at_nodes',
        title: 'Look at the value of some nodes',
        description: 'The value of any nodes of the graph, before the light: its minimum, average and maximum, how much of it is 0 or 1, and a small map of it, where 0 is black and 9 is white. ' +
            'To find in which step something goes wrong, or to choose the limits of a mask. Values under 0 are seen as 0, and over 1 as 1: use a Remap to see them. The images are in the tab Agent of the page.',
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
        name: 'share_link',
        title: 'Make a link of the graph',
        description: 'A link that opens this graph in the editor, for the person to keep it or send it. The graph is inside of the link, it is not uploaded. Images and meshes that the person added are not in it, and the answer says which ones.',
        input: object({}),
        reads: true,
        async run(_, editor) {
            const { url, missing, has_mesh } = await editor.createLink();
            return { url, ...(missing.length && { missing_images: missing }), ...(has_mesh && { missing_mesh: true }) };
        },
    },
    {
        name: 'save_graph',
        title: 'Read the file of the graph',
        description: 'The whole graph as the JSON of the button Download, to write it in a .json file that the button Load opens. It is long: only use it if you can write files and the person wants one. To keep it or send it share_link is shorter, and to understand the graph get_graph is better.',
        input: object({}),
        reads: true,
        run(_, editor) {
            return { file_name: 'graph.json', graph: JSON.parse(JSON.stringify(editor.getContent())) };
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
