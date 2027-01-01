import { LiteGraph, ShaderGraph } from './libraries.js';

// The nodes that can be added to a kind of graph, by category: [{name, nodes: [{id, title, desc}]}]. The id is what the graph expects to be dropped.
export function getPalette(kind) {
    return LiteGraph.getNodeTypesCategories().filter(Boolean).sort().map((name) => ({
        name,
        nodes: LiteGraph.getNodeTypesInCategory(name)
            .filter(({ skip_list }) => !skip_list) // the outputs, and the ones that the materials use inside
            .map(({ title, desc }) => ({ id: `${name}/${title}`, title, desc: desc || '' }))
            .filter(({ id }) => ShaderGraph.acceptsNode(kind, id))
            .sort((a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : 0)),
    })).filter(({ nodes }) => nodes.length);
}
