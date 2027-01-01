// How an agent names what is in the graph: a node by its title, or by its number, like #12, if it does not have one of its own.
// A slot is the node and its name, like "Moss mask.result".
import { LiteGraph } from '../editor/libraries.js';
import { findInput, findOutput, getInputName, getOutputName, isValue } from '../editor/catalog.js';

// An error that the agent can solve, its message says how
export class ToolError extends Error {}

const isNumber = (name) => /^#?\d+$/.test(name);
const getOwnTitle = (node) => (node.title && node.title !== LiteGraph.registered_node_types[node.type]?.title ? node.title.trim() : '');

export const getOutput = (graph) => graph.findNodesByType('core/Output')[0];

export function getNodeName(node) {
    if (node === getOutput(node.graph)) return 'Output';
    const title = getOwnTitle(node);
    const is_unique = title && title !== 'Output' && !isNumber(title) && node.graph._nodes.every((other) => other === node || getOwnTitle(other) !== title);
    return is_unique ? title : `#${node.id}`;
}

export function findNode(graph, name) {
    if (typeof name !== 'string' && typeof name !== 'number') throw new ToolError('The name of a node is missing');
    name = String(name).trim();
    if (name === 'Output' && getOutput(graph)) return getOutput(graph);
    if (isNumber(name)) return graph.getNodeById(Number(name.replace('#', ''))) || null;
    let nodes = graph._nodes.filter((node) => getOwnTitle(node) === name);
    // an agent can also give a node the name that its type has, like "Color"
    if (!nodes.length) nodes = graph._nodes.filter((node) => node.title?.trim() === name);
    if (nodes.length > 1) throw new ToolError(`There are ${nodes.length} nodes called "${name}". Use their numbers: ${nodes.map(({ id }) => `#${id}`).join(', ')}`);
    return nodes[0] || null;
}

export function needNode(graph, name) {
    const node = findNode(graph, name);
    if (!node) throw new ToolError(`There is no node "${name}". The nodes are: ${graph._nodes.map(getNodeName).join(', ')}`);
    return node;
}

// If a name can be given to a new node
export function checkNewName(graph, name) {
    if (typeof name !== 'string' || !name.trim()) throw new ToolError('Each new node needs a name, like "Moss mask"');
    if (isNumber(name.trim())) throw new ToolError(`"${name}" can't be the name of a node, it is a number`);
    if (name.trim() === 'Output' || graph._nodes.some((node) => node.title?.trim() === name.trim())) throw new ToolError(`There is already a node called "${name}"`);
}

const list = (names) => names.map((name) => `"${name}"`).join(', ') || 'none';

export const getOutputRef = (node, slot) => `${getNodeName(node)}.${getOutputName(node, slot)}`;

// Both can have points in their names, so the node is the longest one that exists
function split(graph, ref) {
    if (typeof ref !== 'string') throw new ToolError(`"${ref}" is not a slot. Write the node and the slot, like "Moss mask.result"`);
    const whole = findNode(graph, ref);
    if (whole) return [whole, ''];
    for (let at = ref.lastIndexOf('.'); at > 0; at = ref.lastIndexOf('.', at - 1)) {
        const node = findNode(graph, ref.slice(0, at));
        if (node) return [node, ref.slice(at + 1)];
    }
    return [needNode(graph, ref.includes('.') ? ref.slice(0, ref.lastIndexOf('.')) : ref), ''];
}

// Without the name of the output it is the first one that is a value
export function parseOutput(graph, ref) {
    const [node, name] = split(graph, ref);
    const outputs = node.outputs || [];
    const slot = name ? findOutput(node, name) : outputs.findIndex(isValue);
    if (slot === -1 || !isValue(outputs[slot])) {
        const names = outputs.map((output, i) => isValue(output) && getOutputName(node, i)).filter(Boolean);
        throw new ToolError(`"${getNodeName(node)}" (${node.type}) has no output "${name}". Its outputs are: ${list(names)}`);
    }
    return { node, slot };
}

export function needInput(node, name) {
    const slot = typeof name === 'string' ? findInput(node, name) : -1;
    if (slot === -1) throw new ToolError(`"${getNodeName(node)}" (${node.type}) has no input "${name}". Its inputs are: ${list((node.inputs || []).map((input, i) => getInputName(node, i)))}`);
    return slot;
}

export function parseInput(graph, ref) {
    const [node, name] = split(graph, ref);
    if (!name) throw new ToolError(`"${ref}" does not say which input. The ones of ${node.type} are: ${list((node.inputs || []).map((input, i) => getInputName(node, i)))}`);
    return { node, slot: needInput(node, name) };
}
