// The examples for the pickers of the editor: graphs/catalog/list.json, that is written by hand, with what their graphs already say.
// npm run build writes it in graphs/catalog/catalog.json, so the editor does not have to load all the graphs to classify them.
import fs from 'node:fs';

const graphs = new URL('graphs/', import.meta.url);

export const KINDS = ['material', 'demo', 'postprocess'];
export const CATEGORIES = ['Metal', 'Glass & liquid', 'Stone & ground', 'Fabric', 'Paint & plastic', 'Organic', 'Stylized', 'Effects', 'Post-process'];

// What a material has if something is connected to one of these inputs of Output
const FEATURES = {
    transparent: ['alpha', 'refraction', 'transmission'],
    cutout: ['alpha clip'],
    displaced: ['vertex offset'],
    glowing: ['emission'],
    clearcoat: ['clearcoat'],
    sheen: ['sheen'],
    iridescent: ['iridescence'],
};

// Also if it is one of the graphs that it uses as materials
const isAnimated = ({ nodes, materials = {} }) => nodes.some(({ type }) => type === 'constants/Time')
    || Object.values(materials).some(({ graph }) => isAnimated(graph));

// The editor always saves a post-process. The one of a new document only gives the scene as it is, like isPassThrough in ez-node-shaderlib
export function changesScene({ nodes, links }) {
    const output = nodes.find(({ type }) => type === 'postprocess/ScreenOutput');
    const link = links.find(([id]) => id === output?.inputs[0].link);
    const origin = nodes.find(({ id }) => id === link?.[1]);
    return origin?.type !== 'postprocess/SceneColor' || origin.inputs[0].link != null;
}

export function getFeatures(graph) {
    const output = graph.nodes.find(({ type }) => type === 'core/Output');
    const connected = (output?.inputs || []).filter(({ link }) => link != null).map(({ name }) => name);
    const features = Object.keys(FEATURES).filter((feature) => FEATURES[feature].some((name) => connected.includes(name)));
    return isAnimated(graph) ? ['animated', ...features] : features;
}

export function readCatalog() {
    const names = new Set();
    return JSON.parse(fs.readFileSync(new URL('catalog/list.json', graphs), 'utf8')).map(({ name, kind, category, tags, description }) => {
        const check = (is_right, problem) => { if (!is_right) throw new Error(`graphs/catalog/list.json: ${name}: ${problem}`); };
        check(!names.has(name), 'it is repeated');
        names.add(name);
        check(KINDS.includes(kind), `kind has to be one of ${KINDS.join(', ')}`);
        check(CATEGORIES.includes(category), `category has to be one of ${CATEGORIES.join(', ')}`);
        check(Array.isArray(tags), 'tags has to be a list');
        check(typeof description === 'string' && description.trim(), 'it needs a description, for materials.html and README.md');
        const file = new URL(`${name.toLowerCase()}.json`, graphs);
        check(fs.existsSync(file), 'there is no graph with that name');
        const graph = JSON.parse(fs.readFileSync(file, 'utf8'));
        check((graph.kind === 'postprocess') === (kind === 'postprocess'), 'kind is not the one of the graph');
        if (kind === 'postprocess') return { name, kind, category, tags, description, material: 'post-process', graphs: ['postprocess'], features: getFeatures(graph) };
        check(graph.material, 'the graph does not say its material, save it again with the editor');
        return { name, kind, category, tags, description, material: graph.material, graphs: graph.post_process && changesScene(graph.post_process) ? ['material', 'postprocess'] : ['material'], features: getFeatures(graph) };
    });
}
