// From the two graphs to the shaders that the preview has. It also knows if they are right.
import { EZShaderLib } from './libraries.js';
import { hasPostProcess } from './postprocess.js';
import { createLive } from './renderers.js';
import { addSceneGlobals } from './scene-globals.js';

const node_target = EZShaderLib.targets['three-nodes'];

export class Compiler {
    live_update = true; // without it, only when it is asked with `force`
    errors = { material: null, postprocess: null }; // what is wrong in the shaders of the preview, if they do not compile
    version = 0; // changes each time that something is compiled
    ready = Promise.resolve(); // when the last material is seen, or `errors` says why not
    #graphs;
    #options;
    #request = null; // the one that the renderer is compiling
    #written = new Map(); // by graph: {shader, error, code}
    #changed = new Set(); // the graphs that have to be written again
    #holds = 0;

    /**
     *   getRenderer()          the one of the preview, or null
     *   getSceneProperties()
     *   onShader(draw)         there is another shader. `draw` if the graph has to be drawn again
     *   onChange()             there is something new to show
     */
    constructor(graphs, options) {
        this.#graphs = graphs;
        this.#options = options;
    }

    // Nobody wants the errors of what is still compiling
    dispose() {
        this.#request = null;
    }

    // if the preview still has the previous material
    get is_compiling() {
        return !!this.#request;
    }

    // The first error of both
    get material_error() {
        return this.errors.material || this.errors.postprocess;
    }

    // The last shader of the graph that is seen: {label, parts: [{id, title, language, text}]}, or null
    get code() {
        return this.getCode(this.#graphs.active);
    }

    getCode(graph) {
        return this.#written.get(graph)?.code || null;
    }

    setLiveUpdate(value) {
        this.live_update = value;
        if (value) this.compile();
        else this.#options.onChange();
    }

    // `graph` is the one that changed. Without it, both of them
    compile(force, draw, graph = null) {
        for (const changed of graph ? [graph] : this.#graphs.all) this.#changed.add(changed);
        if (this.#holds) return;
        const renderer = this.#options.getRenderer();
        if (renderer && (this.live_update || force)) this.#compile(renderer, draw);
        this.#options.onChange();
    }

    // Changes something with a function, and what it asks to compile is done once, at the end
    hold(change) {
        ++this.#holds;
        let is_done = false;
        try {
            change();
            is_done = true;
        } finally {
            --this.#holds;
        }
        if (is_done && this.#changed.size) this.compile(false, true, [...this.#changed][0]);
    }

    // Only the node materials can have a post-process
    get #has_postprocess() {
        return hasPostProcess(this.#graphs.postprocess.shader_target) && !!this.#options.getRenderer()?.setPostProcess;
    }

    // If the post-process changes something. The one of a new document does not, and then it is not drawn
    get has_effect() {
        return this.#has_postprocess && !this.#graphs.postprocess.isPassThrough();
    }

    #write(graph) {
        let error = null;
        graph.shader_output = null;
        const is_possible = graph !== this.#graphs.postprocess || this.#has_postprocess;
        try {
            if (is_possible) graph.runStep(1);
        } catch (reason) { // the target refuses to write something in the graph
            error = reason.message || String(reason);
        }
        const shader = graph.shader_output;
        if (shader) addSceneGlobals(shader, this.#options.getSceneProperties());
        if (!shader && !error && is_possible && graph === this.#graphs.postprocess) error = 'There is no ScreenOutput';
        // with an error the last code stays
        const code = shader ? describeCode(shader, graph.shader_target.label) : is_possible ? this.getCode(graph) : null;
        this.#written.set(graph, { shader, error, code });
    }

    #compile(renderer, draw) {
        const changed = [...this.#changed];
        this.#changed.clear();
        for (const graph of changed) this.#write(graph);
        ++this.version;

        // the renderer does nothing with the ones that have the same code
        const [material, postprocess] = this.#graphs.all.map((graph) => this.#written.get(graph));
        const getLive = ({ shader }) => shader && createLive(this.#graphs.material.shader_target, shader);
        const effect = this.has_effect ? getLive(postprocess) : null;
        const effect_error = renderer.setPostProcess?.(effect ? [effect] : []) || postprocess.error;
        const result = renderer.setMaterial(getLive(material));
        const request = this.#request = {};
        const finish = (material_error) => {
            if (request !== this.#request) return; // there is another one after it
            this.#request = null;
            const previous = this.errors;
            this.errors = { material: material.error || material_error || null, postprocess: effect_error };
            if (Object.keys(previous).some((name) => this.errors[name] !== previous[name])) this.#options.onChange();
            for (const [name, { shader, error }] of [['material', material], ['postprocess', postprocess]]) {
                if (!this.errors[name] || !(shader || error)) continue; // without an output the editor shows it, and it is not an error of the code
                if (shader) console.log(shader.material_code || `vertex:\n${shader.vertex_code}\nfragment:\n${shader.fragment_code}`);
                console.error(this.errors[name]);
            }
        };
        if (result instanceof Promise) this.ready = result.then(finish);
        else finish(result);
        this.#options.onShader(draw);
    }

    // Names of the images of all that is seen
    getImageNames() {
        return [...this.#written.values()].flatMap(({ shader }) => shader?.samplers || []).map(({ name }) => name);
    }

    // The shader of a graph for a file, or null if there is none
    #getShader(graph) {
        const { shader } = this.#written.get(graph) || {};
        if (!shader || !this.live_update) return shader || null;
        const current = graph.generateShader(graph.shader_target); // the globals can have other values since it was compiled
        addSceneGlobals(current, this.#options.getSceneProperties());
        return current;
    }

    // The shader of the material for a file: {shader, file}. null if there is none
    write(flags) {
        const { material } = this.#graphs;
        const shader = this.#getShader(material);
        return shader && { shader, file: material.shader_target.exportFile(shader, flags) };
    }

    // The same with the post-process over it, if it changes something: {shader, file, effect}, see export/formats.js
    writeAll(flags) {
        const written = this.write(flags);
        if (!written) return null;
        const { postprocess } = this.#graphs;
        if (!this.has_effect) return { ...written, effect: null };
        const { error } = this.#written.get(postprocess);
        if (error) throw new Error(`the post-process does not compile: ${error}`);
        const shader = this.#getShader(postprocess);
        return { ...written, effect: { name: 'Graph', shader, exportFile: (options) => postprocess.shader_target.exportFile(shader, null, options) } };
    }

    // ---- The kind of material, only the node materials have it

    get material_types() {
        if (this.#graphs.material.shader_target !== node_target) return null;
        return Object.entries(node_target.materials).map(([id, { label }]) => ({ id, label }));
    }

    // The inputs of Output that each material uses, by id
    getMaterialInputs() {
        return Object.fromEntries(Object.entries(node_target.materials).map(([id, { inputs }]) => [id, [...inputs, 'material']]));
    }

    chooseMaterial(id) {
        this.#graphs.material.material = id;
        this.compile(true, true, this.#graphs.material);
    }

    // It can be from a file with something else
    checkMaterial() {
        const { material: graph } = this.#graphs;
        if (!node_target.materials[graph.material]) graph.material = node_target.default_material;
        this.#options.onChange();
    }
}

function describeCode(shader, label) {
    const parts = shader.material_code
        ? [{ id: 'material_code', title: shader.is_postprocess ? 'Post-process Code' : 'Material Code', language: 'javascript' }]
        : [{ id: 'vertex_code', title: 'Vertex Code', language: 'glsl' }, { id: 'fragment_code', title: 'Fragment Code', language: 'glsl' }];
    return { label, parts: parts.map((part) => ({ ...part, text: shader[part.id] })) };
}
