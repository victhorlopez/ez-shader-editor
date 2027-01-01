/**
 * The post-process of a document. Its graph is saved in `post_process`, next to the one of the material, that is the file itself.
 *
 * There are also files with only a post-process, like the examples: their `kind` is postprocess, and the graph is the file itself. They
 * can have a `subject`, the material that they are seen over. Before the format 2 these were the only ones, and a material could have a
 * list of copies of them in `postprocess`. Here all of them become documents with the two graphs.
 */

export const kinds = { material: 'material', postprocess: 'post-process' };

export const getKind = ({ kind }) => (kind === 'postprocess' ? 'postprocess' : 'material');

// If a target can draw them
export const hasPostProcess = (target) => !!target?.createPostProcess;

// What is of a graph, and not of the document. `last_node_id` and `last_link_id` are needed to add more nodes
export const graph_fields = ['kind', 'nodes', 'links', 'groups', 'config', 'extra', 'version', 'material', 'materials', 'last_node_id', 'last_link_id'];

export const pick = (content, names) => Object.fromEntries(names.filter((name) => content[name] !== undefined).map((name) => [name, content[name]]));
const without = (content, names) => Object.fromEntries(Object.entries(content).filter(([name]) => !names.includes(name)));

// The one of a new document, that changes nothing: the scene, as it is, in the screen
const empty = {
    nodes: [
        { id: 1, type: 'postprocess/SceneColor', title: 'Scene', pos: [300, 200],
            inputs: [{ name: 'UVs', type: 'vec2', link: null, types: { vec2: 1 } }], outputs: [{ name: 'color', type: 'vec4', links: [1], types: { vec4: 1 } }] },
        { id: 2, type: 'postprocess/ScreenOutput', pos: [560, 200],
            inputs: [{ name: 'color', type: 'vec3', link: 1, types: { float: 1, vec3: 1, vec4: 1 } }] },
    ],
    links: [[1, 1, 0, 2, 0, 'vec4']],
    last_node_id: 2,
    last_link_id: 1,
};

// What is under a post-process without a material, as the renderer draws it without a shader
const plain_material = { material: 'lambert', nodes: [{ id: 1, type: 'core/Output', pos: [0, 0] }], links: [], last_node_id: 1, last_link_id: 0 };

// The graph of a post-process, the one of a new document without it
export const readPostProcess = (graph = empty) => structuredClone({ ...pick(graph, graph_fields), kind: 'postprocess' });

export const hasOnlyPostProcess = (content) => getKind(content) === 'postprocess';

/**
 * A document with the two graphs, from any file that readContent accepts
 *
 * @param {Object} content what readContent returns
 * @param {Object} current the document that is open, or null. A file with only a post-process goes over its material
 * @param {Object} options keeps_material: also if the file says over which one it is seen. only: 'material' or 'postprocess', to take
 *                         only that graph of the file, and the rest is the one of `current`. What is not a graph, like the mesh or the
 *                         light, goes with the material
 * @return {Object} content, kept: names of the graphs that are still the ones of `current`, and left_out: names of the post-processes
 *                  of a list that are not in it, because now there is only one
 */
export function readDocument(content, current = null, { keeps_material = false, only = null } = {}) {
    if (current && only) return readPart(content, current, only);
    if (hasOnlyPostProcess(content)) {
        const post_process = readPostProcess(content);
        if (current && (keeps_material || !content.subject)) return { content: { ...current, post_process }, kept: ['material'], left_out: [] };
        const around = without(content, [...graph_fields, 'subject', 'postprocess', 'post_process']);
        return { content: { ...around, ...pick(content.subject?.graph || plain_material, graph_fields), kind: 'material', post_process }, kept: [], left_out: [] };
    }
    const list = content.post_process ? [] : content.postprocess || [];
    const used = list.find(({ is_on }) => is_on !== false);
    return {
        content: { ...without(content, ['subject', 'postprocess']), kind: 'material', post_process: readPostProcess(content.post_process || used?.graph) },
        kept: [],
        left_out: list.filter((effect) => effect !== used).map(({ name }) => String(name || 'Post-process')),
    };
}

// If a file has one of the graphs. The first post-processes could also have the material that is under them
const hasPart = (content, name) => (name === 'material' ? !hasOnlyPostProcess(content) || !!content.subject?.graph
    : hasOnlyPostProcess(content) || !!content.post_process || !!content.postprocess?.length);

function readPart(content, current, only) {
    if (!hasPart(content, only)) throw new Error(only === 'material' ? 'it only has a post-process, and not a material' : 'it does not have a post-process');
    const file = readDocument(content);
    return only === 'material' ? { content: { ...file.content, post_process: current.post_process }, kept: ['postprocess'], left_out: [] }
        : { ...file, content: { ...current, post_process: file.content.post_process }, kept: ['material'] };
}
