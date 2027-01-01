// The graph as an agent reads it, and what is wrong in it.
import { LiteGraph } from '../editor/libraries.js';
import { getHelp, getInputName, getRows, getSlotType } from '../editor/catalog.js';
import { getNodeName, getOutput, getOutputRef } from './names.js';

function getOrigin(graph, input) {
    const link = input.link != null && graph.links[input.link];
    const node = link && graph.getNodeById(link.origin_id);
    return node?.outputs?.[link.origin_slot] ? { node, slot: link.origin_slot } : null;
}

// Only the properties that are not the ones of a new node
function getProperties(node) {
    const defaults = LiteGraph.createNode(node.type)?.properties || {};
    const rows = getRows(node).filter(({ name, value }) => value !== defaults[name]);
    return rows.length ? { properties: Object.fromEntries(rows.map(({ name, value }) => [name, value])) } : {};
}

export function describeGraph(graph) {
    return graph._nodes_in_order.map((node) => {
        const inputs = (node.inputs || []).map((input, i) => [getInputName(node, i), getOrigin(graph, input)]).filter(([, origin]) => origin);
        return {
            name: getNodeName(node),
            type: node.type,
            ...getProperties(node),
            ...(inputs.length && { inputs: Object.fromEntries(inputs.map(([name, { node, slot }]) => [name, getOutputRef(node, slot)])) }),
        };
    });
}

// The nodes that a node needs, with itself
export function getSources(graph, node, found = new Set()) {
    if (found.has(node)) return found;
    found.add(node);
    for (const input of node.inputs || []) {
        const origin = getOrigin(graph, input);
        if (origin) getSources(graph, origin.node, found);
    }
    return found;
}

// What is not an error for the compiler, but it is not going to do what was wanted
export function getWarnings(editor) {
    const { graph } = editor;
    const output = getOutput(graph);
    if (!output) return ['There is no Output node, so there is nothing to see'];
    const used = getSources(graph, output);
    const warnings = [];
    const unused = graph._nodes.filter((node) => !used.has(node));
    if (unused.length) warnings.push(`Not connected to Output, so they do nothing: ${unused.map(getNodeName).join(', ')}`);
    for (const node of used) {
        for (const [i, input] of (node.inputs || []).entries()) {
            const name = `"${getNodeName(node)}.${getInputName(node, i)}"`;
            const link = input.link != null && graph.links[input.link];
            if (link?.color) warnings.push(`${name} takes ${getSlotType(node, input)} and what is connected to it is of another type now`);
            if (!link && getHelp(node.type).inputs[i]?.[2]) warnings.push(`${name} has nothing connected, and "${getNodeName(node)}" gives nothing without it`);
            if (link && node === output && output.isInputUsed?.(i) === false) {
                const label = editor.compiler.material_types?.find(({ id }) => id === editor.graph.material)?.label || 'this kind of';
                warnings.push(`${name} is ignored by a ${label} material. Use set_scene to change the kind of material`);
            }
        }
    }
    for (const { node, reason } of graph.getPortabilityWarnings()) warnings.push(`"${getNodeName(node)}" only works in this place with three.js. For other engines, ${reason}`);
    return warnings;
}
