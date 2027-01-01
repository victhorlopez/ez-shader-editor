// The groups of the graph. In litegraph they are only rectangles: a node is in one if its center is there, without its image, as in ShaderGraph.arrange.
import { LiteGraph } from '../editor/libraries.js';
import { ToolError, needNode } from './names.js';

const COLORS = ['#3f789e', '#8a8a3a', '#b06634', '#88a055', '#a1309b', '#8a6fb0'];
const GAP = 40;
const TITLE = 40;

const getTitle = ({ title }) => String(title ?? '').trim();
const getSize = ({ _bounding: [, , width, height] }) => width * height;

// The smallest group where each node is: Map of node and group
export function getMembers(graph) {
    const groups = graph._groups.toSorted((a, b) => getSize(a) - getSize(b));
    return new Map(graph._nodes.map((node) => {
        const [x, y, width, height] = node.getBounding(new Float32Array(4));
        const [center_x, center_y] = [x + width / 2, y + (height - (node.preview_height || 0)) / 2];
        return [node, groups.find(({ _bounding: [left, top, w, h] }) => center_x >= left && center_y >= top && center_x <= left + w && center_y <= top + h)];
    }).filter(([, group]) => group));
}

export function describeGroups(graph, getName) {
    const members = getMembers(graph);
    return graph._groups.map((group) => ({ name: getTitle(group), color: group.color, nodes: graph._nodes.filter((node) => members.get(node) === group).map(getName) }));
}

// The groups that lost all their nodes. `before` is getMembers, from before the changes
export function removeEmpty(graph, before) {
    const left = new Set(getMembers(graph).values());
    for (const group of new Set(before.values())) if (!left.has(group) && graph._groups.includes(group)) graph.remove(group);
}

export function removeGroup(graph, name) {
    const groups = graph._groups.filter((group) => getTitle(group) === String(name ?? '').trim());
    if (!groups.length) throw new ToolError(`There is no group "${name}". The groups are: ${graph._groups.map((group) => `"${getTitle(group)}"`).join(', ') || 'none'}`);
    groups.forEach((group) => graph.remove(group));
}

/**
 * Makes a group, or changes the nodes of the one with that name. Its nodes are moved together under the graph, where there is
 * nothing else, so they are only in it. ShaderGraph.arrange places everything after that.
 */
export function makeGroup(graph, { name, nodes, color }, taken) {
    if (typeof name !== 'string' || !name.trim()) throw new ToolError('A group needs a name, like "Moss"');
    if (!Array.isArray(nodes) || !nodes.length) throw new ToolError(`The group "${name}" needs its nodes, like ["Moss mask", "Moss color"]`);
    const members = [...new Set(nodes.map((node) => needNode(graph, node)))];
    for (const node of members) {
        if (taken.has(node)) throw new ToolError(`"${node.title}" is already in the group "${taken.get(node)}", and a node can only be in one`);
        taken.set(node, name.trim());
    }
    const old = graph._groups.filter((group) => getTitle(group) === name.trim());
    const [left, top, , height] = graph.getArea();
    old.forEach((group) => graph.remove(group));

    const columns = Math.ceil(Math.sqrt(members.length));
    const start = top + height + 2 * GAP;
    let x = left + GAP, y = start + TITLE, row_height = 0, right = x;
    members.forEach((node, i) => {
        if (i && i % columns === 0) {
            x = left + GAP;
            y += row_height + GAP;
            row_height = 0;
        }
        const box = node.getBounding(new Float32Array(4));
        node.pos = [node.pos[0] + x - box[0], node.pos[1] + y - box[1]];
        x += box[2] + GAP;
        right = Math.max(right, x);
        row_height = Math.max(row_height, box[3]);
    });
    const group = new LiteGraph.LGraphGroup(name.trim());
    group.color = color ?? old[0]?.color ?? COLORS[graph._groups.length % COLORS.length];
    group._bounding.set([left, start, right - left, y + row_height + GAP - start]);
    graph.add(group);
}
