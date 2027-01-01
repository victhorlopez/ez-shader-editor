/**
 * What goes with a graph to be seen: the post-processes over a material, or the material under a post-process. They are copies of
 * other graphs, saved inside of it, so a file or a link can be opened without them. They are not a part of what is exported.
 *
 *   {name, source, graph}   source is the name of the example that it comes from, or empty for a file of the person
 *   is_on                   only in the post-processes
 */
import { ShaderGraph } from './libraries.js';

export const kinds = { material: 'material', postprocess: 'post-process' };

export const getKind = ({ kind }) => (kind === 'postprocess' ? 'postprocess' : 'material');

const MAX = 16; // post-processes of a material

// Only what writes the shader: where the camera is, or what this graph has over or under it, is of its own file
const fields = ['kind', 'nodes', 'links', 'material', 'materials', 'last_node_id', 'last_link_id'];

/**
 * @param {Object} content what readContent returns
 * @param {String} kind the one that it has to be
 */
export function createCopy(name, source, content, kind) {
    if (getKind(content) !== kind) throw new Error(kind === 'material' ? 'it is a post-process, and not a material' : 'it is a material, and not a post-process');
    const type = ShaderGraph.getOutputType(kind);
    if (!content.nodes.some((node) => node.type === type)) throw new Error('it has no output');
    const graph = JSON.parse(JSON.stringify(Object.fromEntries(fields.filter((name) => content[name] !== undefined).map((name) => [name, content[name]]))));
    return { name, source, graph };
}

// The ones of a file, already checked by readContent
export const readEffects = (content) => (content.postprocess || []).slice(0, MAX)
    .map(({ name, source, graph, is_on }) => ({ ...createCopy(String(name || ''), String(source || ''), graph, 'postprocess'), is_on: is_on !== false }));

export const readSubject = ({ subject }) => (subject ? createCopy(String(subject.name || ''), String(subject.source || ''), subject.graph, 'material') : null);

// What is under a post-process without a subject, as the renderer draws it without a shader
export const plain_subject = { name: 'Material', source: '', graph: { material: 'lambert', nodes: [{ id: 1, type: 'core/Output', pos: [0, 0] }], links: [], last_node_id: 1, last_link_id: 0 } };

// Shaders of the copies. They only change with the target, or with another copy
export class CopyShaders {
    #shaders = new WeakMap(); // by copy: {target, shader}

    // Throws an error if the target refuses it. `scene_properties` are the ones of the graph that is open
    get(copy, target, scene_properties) {
        const known = this.#shaders.get(copy);
        if (known?.target === target) return known.shader;
        const graph = ShaderGraph.createTemporary(structuredClone(copy.graph));
        graph.shader_target = target;
        graph.scene_properties = scene_properties;
        for (const node of graph._nodes) {
            if (node.properties?.is_global) node.callbackIsGlobal?.();
            if (node.getTextureUniform) node.onExecute(); // asks for its image
        }
        const shader = graph.generateShader(target);
        this.#shaders.set(copy, { target, shader });
        return shader;
    }
}

// If a target can draw them
export const hasPostProcess = (target) => !!target?.createPostProcess;
