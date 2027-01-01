// The files that come with the editor. Each folder has their names in a list.txt.
export const paths = {
    texture: 'assets/textures/texture/',
    cubemap: 'assets/textures/cubemap/',
    graph: 'graphs/',
};

export async function loadList(kind) {
    const response = await fetch(`${paths[kind]}list.txt`);
    if (!response.ok) throw new Error(`${paths[kind]}list.txt: ${response.status}`);
    return (await response.text()).split(/\r?\n/);
}

// The content of one of the examples. Only the ones of the list: the name can come from a file of someone else
export async function loadGraph(name) {
    if (!(await loadList('graph')).includes(name)) throw new Error(`${name} is not one of the examples`);
    const response = await fetch(`${paths.graph}${name.toLowerCase()}.json`);
    if (!response.ok) throw new Error(`${response.status}: ${name}`);
    return response.json();
}
