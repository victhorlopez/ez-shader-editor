// From the graph to the shader that the preview has. It also knows if that shader is right.
import { EZShaderLib, LiteGraph } from './libraries.js';
import { CopyShaders, getKind, hasPostProcess, plain_subject } from './postprocess.js';
import { createLive } from './renderers.js';

const node_target = EZShaderLib.targets['three-nodes'];

export class Compiler {
    live_update = true; // without it, only when it is asked with `force`
    material_error = null; // what is wrong in the shader of the preview, if it does not compile
    code = null; // the last shader: {label, parts: [{id, title, language, text}]}
    ready = Promise.resolve(); // when the last material is seen, or material_error says why not
    #graph;
    #options;
    #request = null; // the one that the renderer is compiling
    #copy_shaders = new CopyShaders();

    /**
     *   getRenderer()          the one of the preview, or null
     *   getSceneProperties()
     *   getEffects()           the post-processes that have to be drawn
     *   getSubject()           the material under the post-process that is open, or null
     *   onShader(draw)         there is another shader. `draw` if the graph has to be drawn again
     *   onChange()             there is something new to show
     */
    constructor(graph, options) {
        this.#graph = graph;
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

    setLiveUpdate(value) {
        this.live_update = value;
        if (value) this.compile();
        else this.#options.onChange();
    }

    compile(force, draw) {
        const renderer = this.#options.getRenderer();
        if (renderer && (this.live_update || force)) this.#compile(renderer, draw);
        this.#options.onChange();
    }

    #compile(renderer, draw) {
        const graph = this.#graph;
        let error = null;
        graph.shader_output = null;
        try {
            graph.runStep(1);
        } catch (reason) { // the target refuses to write something in the graph
            error = reason.message || String(reason);
        }

        const shader = graph.shader_output;
        if (shader) this.#addSceneGlobals(shader);
        // what goes with it. Without the shader of the graph the preview shows that there is an error
        const is_material = getKind(graph) === 'material';
        // the grey one also needs a shader, because the light is in it. The raw shaders can't draw post-processes, and have their own grey one
        const subject = this.#options.getSubject() || (hasPostProcess(graph.shader_target) ? plain_subject : null);
        const copy_errors = [];
        const material = is_material ? shader : this.#getCopyShader(subject, copy_errors);
        const effects = is_material ? this.#getEffectShaders(copy_errors) : [shader].filter(Boolean);
        const { shader_target } = graph;
        const effects_error = renderer.setPostProcess?.(effects.map((effect) => createLive(shader_target, effect))) || null;
        error ||= effects_error || (is_material || shader ? null : 'There is no ScreenOutput') || copy_errors.join('\n') || null;
        const result = renderer.setMaterial(material && createLive(shader_target, material));
        const request = this.#request = {};
        const finish = (material_error) => {
            if (request !== this.#request) return; // there is another one after it
            this.#request = null;
            const previous = this.material_error;
            this.material_error = error || (is_material || subject ? material_error : null); // without a subject there is no shader
            if (this.material_error !== previous) this.#options.onChange();
            if (error) console.error(error);
            if (shader && this.material_error) {
                console.log(shader.material_code || `vertex:\n${shader.vertex_code}\nfragment:\n${shader.fragment_code}`);
                console.error(this.material_error);
            }
        };
        if (result instanceof Promise) this.ready = result.then(finish);
        else finish(result);
        if (shader) this.code = describeCode(shader, shader_target.label);
        this.#options.onShader(draw);
    }

    // null if it can't be written, and `errors` says why
    #getCopyShader(copy, errors = []) {
        if (!copy) return null;
        try {
            const shader = this.#copy_shaders.get(copy, this.#graph.shader_target, this.#options.getSceneProperties());
            if (shader) this.#addSceneGlobals(shader);
            return shader;
        } catch (error) {
            errors.push(`${copy.name}: ${error.message || error}`);
            return null;
        }
    }

    // [{name, shader}]
    #getEffects(errors) {
        return this.#options.getEffects().map((effect) => ({ name: effect.name, shader: this.#getCopyShader(effect, errors) })).filter(({ shader }) => shader);
    }

    #getEffectShaders(errors) {
        return this.#getEffects(errors).map(({ shader }) => shader);
    }

    #addSceneGlobals(shader) {
        const value = this.#options.getSceneProperties();
        shader.globals.light_dir = { name: 'u_light_dir', value, getValue() { return [this.value.light_dir_x, this.value.light_dir_y, this.value.light_dir_z]; } };
        shader.globals.light_color = { name: 'u_light_color', is_color: true, value, getValue() { return LiteGraph.hexToColor(this.value.color, true); } };
        shader.globals.alpha_threshold = { name: 'u_alpha_threshold', value, getValue() { return this.value.alpha_threshold; } };
    }

    // Names of the images of all that is seen
    getImageNames() {
        const shaders = [this.#graph.shader_output, this.#getCopyShader(this.#options.getSubject()), ...this.#getEffectShaders()];
        return shaders.flatMap((shader) => shader?.samplers || []).map(({ name }) => name);
    }

    // The shader for a file: {shader, file}. null if there is none
    write(flags) {
        const { shader_target } = this.#graph;
        let shader = this.#graph.shader_output;
        if (!shader) return null;
        if (this.live_update) { // the globals can have other values since it was compiled
            shader = this.#graph.generateShader(shader_target);
            this.#addSceneGlobals(shader);
        }
        return { shader, file: shader_target.exportFile(shader, flags) };
    }

    // The same with what goes with it: {kind, shader, file, effects}, see export/formats.js. Throws an error if something of it can't be written
    writeAll(flags) {
        const written = this.write(flags);
        if (!written) return null;
        const { shader_target } = this.#graph;
        const kind = getKind(this.#graph);
        const errors = [];
        const is_material = kind === 'material';
        const effects = is_material ? this.#getEffects(errors) : [{ name: 'Graph', ...written }];
        const subject = is_material ? null : this.#getCopyShader(this.#options.getSubject() || plain_subject, errors);
        if (errors.length) throw new Error(errors.join('. '));
        return {
            kind,
            ...(is_material ? written : { shader: subject, file: shader_target.exportFile(subject, flags) }),
            effects: effects.map((effect) => ({ ...effect, exportFile: (options) => shader_target.exportFile(effect.shader, null, options) })),
        };
    }

    // ---- The material of the graph, only the node materials have it

    get material_types() {
        if (this.#graph.shader_target !== node_target || getKind(this.#graph) !== 'material') return null;
        return Object.entries(node_target.materials).map(([id, { label }]) => ({ id, label }));
    }

    // The inputs of Output that each material uses, by id
    getMaterialInputs() {
        return Object.fromEntries(Object.entries(node_target.materials).map(([id, { inputs }]) => [id, [...inputs, 'material']]));
    }

    chooseMaterial(id) {
        this.#graph.material = id;
        this.compile(true, true);
    }

    // It can be from a file with something else
    checkMaterial() {
        if (!node_target.materials[this.#graph.material]) this.#graph.material = node_target.default_material;
        this.#options.onChange();
    }
}

function describeCode(shader, label) {
    const parts = shader.material_code
        ? [{ id: 'material_code', title: shader.is_postprocess ? 'Post-process Code' : 'Material Code', language: 'javascript' }]
        : [{ id: 'vertex_code', title: 'Vertex Code', language: 'glsl' }, { id: 'fragment_code', title: 'Fragment Code', language: 'glsl' }];
    return { label, parts: parts.map((part) => ({ ...part, text: shader[part.id] })) };
}
