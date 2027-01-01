// The changes that an agent asks for. They throw a ToolError if something is not valid, and Editor.edit leaves the graph as it was.
import { EZShaderLib, LiteGraph, ShaderGraph } from '../editor/libraries.js';
import { loadExamples, loadGraph, paths } from '../editor/assets.js';
import { getInputName, getRows, getSlotType, getTypes } from '../editor/catalog.js';
import { tone_mappings } from '../editor/environment.js';
import { readContent } from '../editor/format.js';
import { getMembers, makeGroup, removeEmpty, removeGroup } from './groups.js';
import { ToolError, checkNewName, getNodeName, getOutput, getOutputRef, needInput, needNode, parseInput, parseOutput } from './names.js';
import { getSources } from './read.js';

const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const withoutExtension = (file) => file.replace(/\.[^.]*$/, '');

export function readColor(value, name) {
    const hex = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(typeof value === 'string' ? value.trim() : '')?.[1].toLowerCase();
    if (!hex) throw new ToolError(`${name} has to be a color like "#ff8800", and it is ${JSON.stringify(value)}`);
    return `#${hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex}`;
}

// The value for a property, described as in properties.js
export function readValue(row, value, name) {
    const { type, min, max, choices } = row;
    const fail = (wanted) => { throw new ToolError(`${name} has to be ${wanted}, and it is ${JSON.stringify(value)}`); };
    if (type === 'color') return readColor(value, name);
    if (type === 'choice') return choices.includes(value) ? value : fail(`one of ${choices.map((choice) => JSON.stringify(choice)).join(', ')}`);
    if (type === 'number') {
        if (typeof value !== 'number' || !Number.isFinite(value)) fail('a number');
        if (value < min || value > max) fail(`from ${min} to ${max}`);
        return value;
    }
    if (type === 'boolean') return typeof value === 'boolean' ? value : fail('true or false');
    return typeof value === 'string' ? value : fail('a text');
}

const isGraph = (type) => type === 'materials/Material';

// The examples that the changes use as materials have to be loaded before, because the changes can't wait
export async function loadMaterials(graph, changes) {
    const wanted = new Set();
    for (const { properties, type, node } of changes) {
        if (!isObject(properties) || typeof properties.material !== 'string') continue;
        if (isGraph(type) || (node !== undefined && type === undefined)) wanted.add(properties.material);
    }
    const loaded = new Map();
    if (!wanted.size) return loaded;
    const examples = await loadExamples();
    for (const name of wanted) {
        const example = findExample(examples, name);
        if (example) loaded.set(name, { name: example.replace(/_/g, ' '), source: example, data: readContent(await loadGraph(example)) });
    }
    return loaded;
}

export function findExample(examples, name) {
    const clean = (text) => String(text).toLowerCase().replace(/[\s_]+/g, '_');
    return examples.find((example) => clean(example) === clean(name));
}

function setImage(editor, node, value, name) {
    const kind = node.is_cube ? 'cubemap' : 'texture';
    const files = editor.images[kind] || [];
    const file = files.find((file) => file === value || withoutExtension(file) === value);
    const is_environment = node.is_cube && value === 'cube_default';
    if (!file && !is_environment) {
        throw new ToolError(`${name} has to be one of ${[...(node.is_cube ? ['cube_default'] : []), ...files.map(withoutExtension)].map((file) => JSON.stringify(file)).join(', ')}`);
    }
    node.properties.name = file ? withoutExtension(file) : value;
    node.properties.texture_url = file ? paths[kind] + file : '';
}

// Some properties are only there after others
const first = ['is_global', 'material', 'stops', 'texture_type'];

function setProperties(editor, node, properties, materials) {
    if (!isObject(properties)) throw new ToolError(`The properties of "${getNodeName(node)}" have to be an object, like {"Scale": 5}`);
    const names = Object.keys(properties).sort((a, b) => first.includes(b) - first.includes(a));
    for (const name of names) {
        const value = properties[name];
        const label = `The property "${name}" of "${getNodeName(node)}"`;
        const rows = getRows(node);
        const row = rows.find((row) => row.name === name);
        if (!row) throw new ToolError(`"${getNodeName(node)}" (${node.type}) has no property "${name}". It has: ${rows.map((row) => `"${row.name}"`).join(', ') || 'none'}`);
        if (row.type === 'graph') {
            const material = materials.get(value);
            if (!material) throw new ToolError(`${label} has to be the name of one of the examples, see list_assets`);
            node.setMaterial(editor.graph.addMaterial(material.name, material.data, material.source));
            editor.graph.updateExecutionOrder();
        } else if (node.getTextureUniform && name === 'name') {
            setImage(editor, node, value, label);
        } else {
            editor.setNodeProperty(node, row, readValue(row, value, label));
        }
    }
}

function connect(graph, from, node, slot) {
    const origin = parseOutput(graph, from);
    const input = node.inputs[slot];
    const to = `"${getNodeName(node)}.${getInputName(node, slot)}"`;
    if (getSources(graph, origin.node).has(node)) throw new ToolError(`"${from}" can't be connected to ${to}: it would be a loop`);
    const output = origin.node.outputs[origin.slot];
    const link = node.acceptsConnection(origin.node, output, slot) && origin.node.connect(origin.slot, node, slot);
    if (!link || node.inputs[slot].link == null) {
        throw new ToolError(`"${getOutputRef(origin.node, origin.slot)}" gives ${getSlotType(origin.node, output)}, and ${to} takes ${getSlotType(node, input)}. ` +
            'VecToComps takes one number of a vector, CompsToVec makes a vector and VecToVec changes its size');
    }
}

// The links that the inputs of a change ask for, [{from, node, slot}]. null leaves an input without anything.
function readInputs(node, inputs) {
    if (!isObject(inputs)) throw new ToolError(`The inputs of "${getNodeName(node)}" have to be an object, like {"A": "Noise.result"}`);
    return Object.entries(inputs).map(([name, from]) => {
        if (from !== null && typeof from !== 'string') {
            throw new ToolError(`The input "${name}" of "${getNodeName(node)}" needs the name of another node. For a fixed value use a property of the node if it has one, or a node constants/Number or constants/Color`);
        }
        return { from, node, slot: needInput(node, name) };
    });
}

function addNode(graph, { name, type }, pos) {
    checkNewName(graph, name);
    const is_output = type === ShaderGraph.getOutputType(graph.kind);
    if (is_output) {
        if (getOutput(graph)) throw new ToolError('The graph already has its Output');
    } else if (!getTypes(graph.kind).includes(type)) {
        throw new ToolError(`There is no type "${type}", see list_nodes. They are like "math/Mix"`);
    }
    const node = LiteGraph.createNode(type);
    if (!is_output) node.title = name.trim();
    node.pos = pos;
    graph.add(node);
    node.size[0] = Math.max(node.size[0], node.computeSize()[0]);
}

const ACTIONS = ['add', 'set', 'connect', 'disconnect', 'remove', 'rename', 'group', 'ungroup'];

/**
 * All the changes, inside of Editor.edit. The order in which they are written is not important: first the nodes are removed, then
 * the new ones are added, then the properties, the links, the groups, and the new names. Returns if the nodes have to be placed again.
 */
export function applyChanges(editor, changes, materials) {
    const { graph } = editor;
    const each = (names, callback) => changes.forEach((change, i) => {
        if (names.includes(change?.do)) run(i, () => callback(change, i));
    });
    const run = (i, callback) => {
        try {
            callback();
        } catch (error) {
            if (!(error instanceof ToolError)) throw error;
            throw new ToolError(`Change ${i + 1} (${changes[i]?.do}): ${error.message}`);
        }
    };
    changes.forEach((change, i) => run(i, () => {
        if (!isObject(change) || !ACTIONS.includes(change.do)) throw new ToolError(`"do" has to be one of ${ACTIONS.join(', ')}`);
        for (const name of ['properties', 'inputs']) {
            if (change[name] !== undefined && change.do !== 'add' && change.do !== 'set') throw new ToolError(`only "add" and "set" can have ${name}`);
        }
    }));

    const members = getMembers(graph);
    each(['remove'], ({ node }) => {
        const removed = needNode(graph, node);
        if (removed === getOutput(graph)) throw new ToolError('Output can\'t be removed');
        graph.remove(removed);
    });

    const [x, y, , height] = graph.getArea() || [0, 0, 0, 0];
    let count = 0;
    each(['add'], (change) => {
        addNode(graph, change, [x + 200 * (count % 6), y + height + 60 + 220 * Math.floor(count / 6)]);
        ++count;
    });

    const getNode = (change) => needNode(graph, change.do === 'set' ? change.node : change.type === ShaderGraph.getOutputType(graph.kind) ? 'Output' : change.name);
    each(['add', 'set'], (change) => {
        const node = getNode(change);
        if (change.properties !== undefined) setProperties(editor, node, change.properties, materials);
    });

    // all the inputs are free before connecting, or the type of what was there would count
    let links = [];
    const addLinks = (items, i) => items.forEach((item) => {
        item.node.disconnectInput(item.slot);
        links = links.filter(({ node, slot }) => node !== item.node || slot !== item.slot);
        if (item.from != null) links.push({ ...item, i });
    });
    each(['disconnect'], ({ to }, i) => addLinks([parseInput(graph, to)], i));
    each(['add', 'set'], (change, i) => { if (change.inputs !== undefined) addLinks(readInputs(getNode(change), change.inputs), i); });
    each(['connect'], ({ from, to }, i) => addLinks([{ ...parseInput(graph, to), from }], i));

    // from the sources to Output: the type of many nodes is the one of their inputs
    while (links.length) {
        const next = links.find(({ from, i }) => {
            let origin = null;
            run(i, () => { origin = parseOutput(graph, from).node; });
            return !links.some(({ node }) => node === origin);
        }) || links[0]; // a loop, that is not accepted
        links = links.filter((link) => link !== next);
        run(next.i, () => connect(graph, next.from, next.node, next.slot));
    }

    each(['ungroup'], ({ name }) => removeGroup(graph, name));
    const taken = new Map(); // the group of each node, of the ones of these changes
    each(['group'], (change) => makeGroup(graph, { ...change, color: change.color === undefined ? undefined : readColor(change.color, 'color') }, taken));
    removeEmpty(graph, members);

    each(['rename'], ({ node, name }) => {
        const renamed = needNode(graph, node);
        checkNewName(graph, name);
        renamed.setTitle(name);
    });
    return count > 0 || taken.size > 0;
}

// ---- The scene

const LIGHT = ['light_dir_x', 'light_dir_y', 'light_dir_z'];

export function applyScene(editor, { mesh, material, light_color, light_direction, environment, environment_intensity, environment_rotation, tone_mapping, alpha_threshold, show_grid, show_skybox, ...flags }, meshes) {
    const { scene_properties, view } = editor;
    const choose = (value, choices, name) => readValue({ type: 'choice', choices }, value, name);
    if (material !== undefined) {
        if (!editor.materials) throw new ToolError('Only node materials have a kind, and the editor is showing a raw shader. The person can change it in "Export as"');
        editor.graph.material = choose(material, editor.materials.map(({ id }) => id), 'material');
    }
    if (light_color !== undefined) scene_properties.color = readColor(light_color, 'light_color');
    if (light_direction !== undefined) {
        const is_valid = Array.isArray(light_direction) && light_direction.length === 3 && light_direction.every((value) => Number.isFinite(value) && Math.abs(value) <= 1) && light_direction.some(Boolean);
        if (!is_valid) throw new ToolError('light_direction has to be three numbers from -1 to 1, like [1, 1, 1]. It goes from the object to the light');
        LIGHT.forEach((name, i) => { scene_properties[name] = light_direction[i]; });
    }
    const look = { environment_intensity, environment_rotation, tone_mapping };
    const looks = { environment_intensity: { type: 'number', min: 0, max: 3 }, environment_rotation: { type: 'number', min: 0, max: 360 }, tone_mapping: { type: 'choice', choices: tone_mappings } };
    for (const [name, row] of Object.entries(looks)) {
        if (look[name] === undefined) continue;
        if (!editor.has_lighting) throw new ToolError(`${name} is only for node materials, and the editor is showing a raw shader. The person can change it in "Export as"`);
        scene_properties[name] = readValue(row, look[name], name);
    }
    if (alpha_threshold !== undefined) scene_properties.alpha_threshold = readValue({ type: 'number', min: 0, max: 1 }, alpha_threshold, 'alpha_threshold');
    for (const [name, value] of Object.entries(flags)) {
        if (!Object.hasOwn(view.flags, name)) throw new ToolError(`set_scene has nothing called "${name}"`);
        const row = name === 'blending_mode' ? { type: 'choice', choices: ['additive', 'substractive', 'multiplicative', 'alpha_blended', 'screen'] } : { type: 'boolean' };
        view.flags[name] = readValue(row, value, name);
    }
    if (environment !== undefined) {
        const file = (editor.images.cubemap || []).find((file) => withoutExtension(file) === environment);
        if (!file) throw new ToolError(`environment has to be one of ${(editor.images.cubemap || []).map(withoutExtension).join(', ')}`);
        editor.setEnvironment(file);
    }
    if (mesh !== undefined) editor.setMesh(choose(mesh, meshes, 'mesh'));
    if (show_grid !== undefined && readValue({ type: 'boolean' }, show_grid, 'show_grid') !== view.show_grid) editor.toggleGrid();
    if (show_skybox !== undefined && readValue({ type: 'boolean' }, show_skybox, 'show_skybox') !== view.show_skybox) editor.toggleSkybox();
    editor.reloadSettings();
}

export const isLinear = (graph) => graph.shader_target === EZShaderLib.targets['three-nodes'];
