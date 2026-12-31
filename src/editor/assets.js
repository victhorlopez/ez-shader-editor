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
