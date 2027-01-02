// The files that come with the editor. The folders of images have their names in a list.txt, and the graphs in catalog/catalog.json.
export const paths = {
    texture: 'assets/textures/texture/',
    cubemap: 'assets/textures/cubemap/',
    graph: 'graphs/',
};

// The environments that also have their light in high dynamic range, in a .hdr with the same name
const hdr_environments = ['studio', 'sunset', 'overcast'];

// The skies that were replaced, for the graphs that were saved with them
const renamed = { miramar_large: 'cloudy', stormydays_large: 'cloudy', interstellar_large: 'night', grimmnight_large: 'night', violentdays_large: 'sunset' };

export const getCurrentName = (name) => (Object.hasOwn(renamed, name) ? renamed[name] : name);

// The same for the address of an image. The ones that are not of the editor do not change
export function getCurrentUrl(url) {
    const name = url.startsWith(paths.cubemap) ? url.slice(paths.cubemap.length).replace(/\.jpg$/, '') : '';
    return Object.hasOwn(renamed, name) ? `${paths.cubemap}${renamed[name]}.jpg` : url;
}

export const getHdr = (name) => hdr_environments.includes(name) ? `${paths.cubemap}${name}.hdr` : null;

export async function loadList(kind) {
    const response = await fetch(`${paths[kind]}list.txt`);
    if (!response.ok) throw new Error(`${paths[kind]}list.txt: ${response.status}`);
    return (await response.text()).split(/\r?\n/);
}

// The examples, with what the pickers need to classify them: see catalog.mjs
export async function loadCatalog() {
    const response = await fetch(`${paths.graph}catalog/catalog.json`);
    if (!response.ok) throw new Error(`${paths.graph}catalog/catalog.json: ${response.status}`);
    return response.json();
}

export const loadExamples = async () => (await loadCatalog()).map(({ name }) => name);

// The content of one of the examples. Only the ones of the list: the name can come from a file of someone else
export async function loadGraph(name) {
    if (!(await loadExamples()).includes(name)) throw new Error(`${name} is not one of the examples`);
    return loadGraphFile(`${name.toLowerCase()}.json`);
}

export async function loadGraphFile(file) {
    const response = await fetch(paths.graph + file);
    if (!response.ok) throw new Error(`${response.status}: ${file}`);
    return response.json();
}
