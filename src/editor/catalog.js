// What the nodes are: the texts of node_help.js in ez-node-shaderlib, with the slots and the properties that they really have.
import { LiteGraph, ShaderGraph } from './libraries.js';
import { getPalette } from './palette.js';
import { describeNode } from './properties.js';

const NO_HELP = { use: '', inputs: [], outputs: [], properties: {} };

export const getHelp = (type) => LiteGraph.registered_node_types[type]?.help || NO_HELP;

// Its page in the documentation, see docs-pages.mjs
export const getDocsPage = (type) => `nodes/${type.split('/')[1].toLowerCase()}.html`;

// The types for an agent. The palette does not have the output, because every graph has one already, and a Reroute is only to move links
export function getTypes(kind) {
    return [ShaderGraph.getOutputType(kind), ...getPalette(kind).flatMap(({ nodes }) => nodes.map(({ id }) => id)).filter((id) => id !== 'tools/Reroute')];
}

// The name of a slot, as it is seen in the node. Some are called A, B or C inside
export const getInputName = (node, slot) => getHelp(node.type).inputs[slot]?.[0] ?? node.inputs[slot].name;
export const getOutputName = (node, slot) => getHelp(node.type).outputs[slot]?.[0] ?? node.outputs[slot].name;

function findSlot(slots, getName, name) {
    const wanted = name.trim().toLowerCase();
    const names = (slots || []).map((slot, i) => [getName(i), slot.name]);
    for (const same of [(other) => other === name, (other) => other.toLowerCase() === wanted]) {
        for (const column of [0, 1]) {
            const slot = names.findIndex((row) => same(row[column]));
            if (slot !== -1) return slot;
        }
    }
    return -1;
}

// -1 if there is none
export const findInput = (node, name) => findSlot(node.inputs, (i) => getInputName(node, i), name);
export const findOutput = (node, name) => findSlot(node.outputs, (i) => getOutputName(node, i), name);

// The image itself is not a value, so Texture and Cubemap do not count
export const isValue = (output) => output.name !== 'Texture' && output.name !== 'Cubemap';

// 'float', 'vec3'... or 'any' if it depends on what is connected
export function getSlotType(node, slot) {
    if (slot.use_t && !Object.keys(node.T_in_types || {}).length) return 'any';
    const types = Object.keys(slot.use_t ? node.T_in_types : slot.types || {});
    return types.join(' or ') || slot.type || 'any';
}

// The properties that can be changed, without the ones that are buttons
export const getRows = (node) => describeNode(node).filter(({ type }) => type !== 'function');

// Everything about a type
export function describeType(type) {
    const node = LiteGraph.createNode(type);
    const help = getHelp(type);
    const required = (slot) => help.inputs[slot]?.[2] && { required: true };
    const rows = getRows(node);
    return {
        type,
        what: LiteGraph.registered_node_types[type].desc,
        use: help.use,
        inputs: (node.inputs || []).map((input, i) => ({ name: getInputName(node, i), takes: getSlotType(node, input), ...required(i), about: help.inputs[i]?.[1] || '' })),
        outputs: (node.outputs || []).map((output, i) => ({ output, name: getOutputName(node, i), gives: getSlotType(node, output), about: help.outputs[i]?.[1] || '' }))
            .filter(({ output }) => isValue(output)).map(({ output, ...rest }) => rest),
        properties: rows.map(({ name, value, min, max, choices }) => ({ name, default: value, min, max, choices, about: help.properties[name] || '' })),
    };
}
