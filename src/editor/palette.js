import { LiteGraph } from './libraries.js';

// The nodes that can be added, by category: [{name, nodes: [{id, title, desc}]}]. The id is what the graph expects to be dropped.
export function getPalette() {
    return LiteGraph.getNodeTypesCategories().filter(Boolean).sort().map((name) => ({
        name,
        nodes: LiteGraph.getNodeTypesInCategory(name)
            .filter(({ skip_list }) => name !== 'materials' || !skip_list) // the ones that the materials use inside
            .map(({ title, desc }) => ({ id: `${name}/${title}`, title, desc: desc || '' }))
            .sort((a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : 0)),
    }));
}
