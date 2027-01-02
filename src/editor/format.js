// What a saved graph is, in files, links and the browser. Everything that is opened goes through readContent.
import { getCurrentUrl } from './assets.js';
import { LiteGraph } from './libraries.js';

/**
 * The version of the saved graphs, in their `format`. The ones without it are 0. It is not the `version` that they also have,
 * that is the one of litegraph.
 *
 * It only goes up when an editor from before would read the graph wrong, and then `upgrades` needs the function that changes
 * the previous format. Another node, or a property that can be missing, does not change it.
 */
export const FORMAT = 2;

// By the format that they read. They change the graph, that is called once for it and once for each of its materials.
const upgrades = {
    0: () => {}, // it only did not have the number
    1: () => {}, // it did not have the graph of the post-process with the one of the material, see readDocument in postprocess.js
};

const fields = ['last_node_id', 'last_link_id', 'nodes', 'links', 'groups', 'config', 'extra', 'version', 'material', 'materials',
    'mesh', 'camera', 'kind', 'post_process', 'postprocess', 'subject', 'show_grid', 'show_skybox', 'node_flags', 'scene_properties', 'creation'];

function isObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Checks a saved graph and returns it in the current format. It throws an error, to show to the person, if it can't be opened.
 */
export function readContent(data) {
    if (!isObject(data) || !Array.isArray(data.nodes)) throw new Error('It is not a graph');
    const format = data.format ?? 0;
    if (!Number.isInteger(format) || format < 0) throw new Error('The version of the graph is not valid');
    if (format > FORMAT) throw new Error('This graph was made with a newer version of the editor');

    const unknown = new Set();
    const read = (graph) => {
        if (!isObject(graph) || !Array.isArray(graph.nodes) || !graph.nodes.every(isObject)) throw new Error('It is not a graph');
        for (let from = format; from < FORMAT; ++from) upgrades[from](graph);
        for (const { properties } of graph.nodes) if (typeof properties?.texture_url === 'string') properties.texture_url = getCurrentUrl(properties.texture_url);
        for (const { type } of graph.nodes) if (!Object.hasOwn(LiteGraph.registered_node_types, type)) unknown.add(String(type));
        for (const material of Object.values(graph.materials || {})) read(material?.graph);
        if (graph.postprocess !== undefined && !Array.isArray(graph.postprocess)) throw new Error('Its post-processes are not valid');
        for (const effect of graph.postprocess || []) read(effect?.graph);
        if (graph.subject) read(graph.subject.graph);
        if (graph.post_process !== undefined) read(graph.post_process);
    };
    read(data);
    // The graphs from before the format can have nodes that were removed long ago. They are opened without them, and when they are
    // saved again `missing_nodes` says that it was already like that.
    const known_missing = Array.isArray(data.missing_nodes) ? data.missing_nodes : [];
    const missing = format === 0 ? [] : [...unknown].filter((type) => !known_missing.includes(type));
    if (missing.length) throw new Error(`This editor does not have some of its nodes: ${missing.slice(0, 10).join(', ')}`);

    // litegraph copies everything to the graph, so only what is known is given to it
    return Object.fromEntries(fields.filter((name) => Object.hasOwn(data, name)).map((name) => [name, data[name]]));
}

// The values of `defaults` with the ones of a file, if they are of the same type
export function readValues(defaults, values) {
    const result = { ...defaults };
    for (const name in result) if (isObject(values) && typeof values[name] === typeof result[name]) result[name] = values[name];
    return result;
}
