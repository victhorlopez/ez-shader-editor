import { EZShaderLib, LGraphCubemap, LGraphMaterial, LGraphTexture, LiteGraph, ShaderGraph } from './libraries.js';
import { getHdr, loadGraph, loadGraphFile, loadList, paths } from './assets.js';
import { Autosave } from './autosave.js';
import { Copies } from './copies.js';
import { createExport, describeFormats } from './export/index.js';
import { FORMAT, readContent, readValues } from './format.js';
import { GraphView } from './graph-view.js';
import { History } from './history.js';
import { Inspector } from './inspector.js';
import { Materials } from './materials.js';
import { getModelSize, packModel, readModelFile, unpackModel } from './model.js';
import { known, readChoice, saveChoice } from './preferences.js';
import { createLive, renderers } from './renderers.js';
import { CopyShaders, createCopy, getKind, hasPostProcess, kinds, readEffects, readSubject } from './postprocess.js';
import { default_environment_properties, default_flags, default_mesh, default_scene_properties, getEnvironment, model_mesh } from './scene.js';
import { clearLink, createLink, hasLink, pack, unpack } from './share.js';
import { Previews } from './previews.js';
import { Textures } from './textures.js';

const default_environment = 'miramar_large';
const node_target = EZShaderLib.targets['three-nodes'];

/**
 * The graph, its shader and the preview. It does not know who is using it: whoever shows it calls its methods, and is told
 * with subscribe() that something changed. on() is for what needs an answer from the person:
 *
 *   error  a message to show
 *   pick   a node wants an image: {kind, properties}, to give to setTexture
 *   graph  a Material node wants a graph: {node}, to give to setMaterial or setMaterialFromFile
 *   file   a material came from a file, and it is going to be read again: {node}, to give to updateMaterialFromFile
 */
export class Editor {
    // What the preview shows, renderers read it on each frame
    view = Object.defineProperty({
        mesh: default_mesh,
        camera: null, // [x, y, z] of where it starts, for the graphs that have to be seen from another place
        flags: { ...default_flags },
        show_grid: true,
        show_skybox: true,
        show_postprocess: true,
        show_light: true, // these three are only to look at the material: they are not saved, and not all the renderers have them
        show_environment: true,
    }, 'environment', { enumerable: true, get: () => getEnvironment(this.scene_properties) });

    // The light, for the graphs that do not have their own
    default_scene_properties = { ...default_scene_properties };

    scene_properties = this.default_scene_properties;
    material_error = null; // what is wrong in the shader of the preview, if it does not compile
    live_update = true;
    code = null; // the last shader: {label, parts: [{id, title, language, text}]}
    images = { texture: [], cubemap: [] }; // names of the files to choose from

    postprocess = []; // the ones over the material, see postprocess.js
    subject = null; // the material under the post-process that is open, without it there is a grey one
    has_no_uvs = false; // the mesh that the person just added has no texture coordinates
    missing_images = []; // names of the ones that were not in the link of the graph
    saved_content = null; // the graph of the last visit, until the person says what to do with it

    history = new History({
        getContent: () => this.getContent(),
        restore: (content, is_same) => this.#restore(content, is_same),
        onEdit: () => this.#autosave.schedule(),
    });
    #end = new AbortController(); // of everything that it does by itself, see dispose
    #autosave = new Autosave(() => this.getContent(), this.#end.signal);
    #copies = new Copies();
    #open_request = 0;
    #copy_shaders = new CopyShaders();

    #listeners = new Set();
    #handlers = {};
    #version = 0;
    #renderer = null; // see renderers.js
    #material_request = null; // the one that the renderer is compiling
    ready = Promise.resolve(); // when the last material is seen, or material_error says why not
    #renderer_id = null;
    #kept = null; // {id, renderer} of the editor that was here before
    #renderer_request = 0;
    #pixel_ratio = window.devicePixelRatio;
    #background = { show_grid: true, show_skybox: true }; // what the person chose, for the graphs that do not say it
    #model = null; // the mesh of the person, see model.js
    #model_request = 0; // changes when the mesh has to be another one
    #graph_view; // the canvas of the graph, see graph-view.js
    #inspector; // the properties that are shown, see inspector.js
    #materials; // the graphs of the Material nodes, see materials.js
    #preview = null; // the element with the canvas of the renderer

    // `kept` is what dispose(true) gives
    constructor(kept = null) {
        this.#kept = kept;
        this.graph = new ShaderGraph();
        this.graph.scene_properties = this.scene_properties;
        this.graph.onUpdateExecutionOrder = () => this.compile(false, true);
        this.graph.onNodeRemoved = (node) => this.#inspector.forget(node);

        this.textures = new Textures(() => {
            this.previews.update();
            this.draw();
        });
        this.previews = new Previews(this.graph, this.textures);
        this.previews.enabled = readChoice('previews', { on: 1, off: 1 }) !== 'off';
        this.graph.onPreviewToggled = () => this.previews.update();
        LiteGraph.shader_textures = this.textures;

        this.#graph_view = new GraphView(this.graph, {
            getPreviewImage: (node) => this.previews.getImage(node),
            onSelect: (node) => this.select(node),
            onSelection: (nodes) => {
                if (!nodes.includes(this.details.node)) this.select(nodes.at(-1));
                else this.#notify();
            },
            onChange: () => this.#notify(),
            onDropFile: (name, text) => this.#tryOpen(name, () => JSON.parse(text)),
            signal: this.#end.signal,
        });
        this.#inspector = new Inspector(this.graph, {
            onChange: () => this.#notify(),
            compile: () => this.compile(false, true),
            draw: () => this.draw(),
        });
        this.#materials = new Materials(this.graph, {
            onChange: (node) => {
                this.select(node);
                this.draw();
            },
            onFile: (node) => this.#handlers.file?.({ node }),
            onError: (message) => this.#handlers.error?.(message),
        });

        const editor = this;
        LiteGraph.extendNodeTypeProperties(LGraphTexture, 'Texture', function () {
            editor.#handlers.pick?.({ kind: 'texture', properties: this });
        });
        LiteGraph.extendNodeTypeProperties(LGraphCubemap, 'Cubemap', function () {
            editor.#handlers.pick?.({ kind: 'cubemap', properties: this });
        });
        Object.assign(LGraphMaterial.actions, {
            pickImage: (kind, properties) => this.#handlers.pick?.({ kind, properties }),
            chooseGraph: (node) => this.pickGraph(node),
            update: (node) => this.updateMaterial(node),
            turnIntoNodes: (node) => {
                this.graph.turnIntoNodes(node);
                this.#inspector.reset();
                if (!this.live_update) this.draw();
            },
        });
    }

    // ---- Who is looking

    subscribe = (listener) => {
        this.#listeners.add(listener);
        return () => this.#listeners.delete(listener);
    };

    // Changes each time that there is something new to show
    getVersion = () => this.#version;

    on(name, handler) {
        this.#handlers[name] = handler;
    }

    #notify() {
        ++this.#version;
        for (const listener of this.#listeners) listener();
        this.history.look();
    }

    // ---- Start

    started = null; // promise of the first graph, or of the error if it could not be drawn

    // The elements are where the canvases go. They only have to be there, with a size.
    start(graph_element, preview_element) {
        this.started = this.#start(graph_element, preview_element);
        return this.started;
    }

    // Stops everything, as when the page is closed. Another editor can be used in the same page after it. Its renderer can be given
    // to that one, because it is slow to make: returns {id, renderer}, or null if it is not possible
    async dispose(keeps_renderer = false) {
        this.#autosave.finish();
        this.#end.abort();
        this.history.dispose();
        ++this.#renderer_request;
        ++this.#open_request;
        this.#material_request = null; // nobody wants its errors
        this.previews.setRenderer(null);
        this.textures.renderer = null;
        this.#graph_view.dispose();
        const [id, renderer] = [this.#renderer_id, this.#renderer];
        this.#renderer = null;
        if (!keeps_renderer || !renderer?.reset) {
            renderer?.dispose();
            return null;
        }
        await renderer.reset();
        return { id, renderer };
    }

    async #start(graph_element, preview_element) {
        const { signal } = this.#end;
        this.#graph_view.start(graph_element, ...getSize(graph_element));
        this.#preview = preview_element;
        this.textures.setEnvironment(default_environment, `${paths.cubemap}${default_environment}.jpg`);
        const lists = Promise.all(['texture', 'cubemap'].map((kind) => loadList(kind).then((names) => {
            this.images = { ...this.images, [kind]: names.filter(Boolean) };
            this.#notify();
        }, console.error)));
        // the nodes say it when their code changes
        window.addEventListener('contentChange', () => {
            if (this.live_update) this.compile();
            else this.draw();
            this.history.look();
        }, { signal });
        // litegraph gives the node that was moved or resized
        this.graph.onAfterChange = (graph, node) => node && this.history.onResize();
        this.saved_content = this.#autosave.read();

        const render = () => {
            if (signal.aborted) return;
            requestAnimationFrame(render);
            if (!this.#renderer) return;
            if (this.previews.draw(this.#graph_view.canvas)) this.#graph_view.canvas.setDirty(true);
            this.#renderer.render(this.view);
        };
        render();

        const params = new URLSearchParams(document.location.search);
        await this.setRenderer(known(params.get('renderer'), renderers) || readChoice('export', renderers) || 'three-nodes');
        await lists; // the graph can use them
        if (signal.aborted) return;
        // with a link that is broken there is also something to see
        if (!hasLink() || !await this.openLink(location.hash)) await this.openGraph(params.get('graph') || 'lee.json');
        if (signal.aborted) return;
        this.history.start(signal);
        window.addEventListener('hashchange', () => { if (hasLink()) this.openLink(location.hash); }, { signal });
    }

    // ---- The canvas of the graph, see graph-view.js

    get uses_touch() { return this.#graph_view.uses_touch; }
    get is_selecting() { return this.#graph_view.is_selecting; }
    get selected_count() { return this.#graph_view.selected_count; }
    setSelecting(is_selecting) { this.#graph_view.setSelecting(is_selecting); }
    copySelected() { this.#graph_view.copySelected(); }
    paste() { this.#graph_view.paste(); }
    cloneSelected() { this.#graph_view.cloneSelected(); }
    deleteSelected() { this.#graph_view.deleteSelected(); }
    addNode(type) { this.#graph_view.addNode(type); }
    zoomToFit() { this.#graph_view.zoomToFit(); }
    findNodes(text) { return this.#graph_view.findNodes(text); }
    readPreview(x, y) { return this.#graph_view.readPreview(x, y); }
    resizeGraph(width, height) { this.#graph_view.resize(width, height); }
    draw() { this.#graph_view.draw(); }

    showNode(node) {
        this.#graph_view.showNode(node);
        this.select(node);
    }

    // Places all the nodes again
    arrange() {
        this.#graph_view.arrange();
        this.history.look();
    }

    /**
     * Changes the graph with a function, that can't wait for anything. It is one step of the history, and it is compiled once at the
     * end. If the function throws an error, the graph is as it was before.
     */
    edit(change) {
        this.history.finish();
        const previous = JSON.stringify(this.getContent());
        const { live_update } = this;
        this.live_update = false; // it is compiled at the end
        try {
            change();
        } catch (error) {
            this.#setView(JSON.parse(previous));
            this.#restore(JSON.parse(previous), true);
            throw error;
        } finally {
            this.live_update = live_update;
            this.compile(true, true);
        }
        this.history.finish();
    }

    resizePreview(width, height) {
        const canvas = this.#renderer?.canvas;
        if (!canvas || !(width > 0 && height > 0)) return;
        if (width === canvas.clientWidth && height === canvas.clientHeight && window.devicePixelRatio === this.#pixel_ratio) return;
        this.#pixel_ratio = window.devicePixelRatio; // it changes with the zoom of the browser
        this.#renderer.resize(width, height);
    }

    // ---- Renderer and material

    // The ones for the menu: without the hidden ones, unless the address asks for one
    getRenderers() {
        const asked = new URLSearchParams(document.location.search).get('renderer');
        return Object.entries(renderers).filter(([id, { hidden }]) => !hidden || id === asked).map(([id, { label }]) => ({ id, label }));
    }

    get renderer_id() {
        return this.#renderer_id;
    }

    /**
     * Changes the engine that draws the preview. The graph, the mesh and the properties stay the same.
     * If the new one can't start the current one is kept.
     */
    async setRenderer(id) {
        const request = ++this.#renderer_request;
        try {
            const engine = await renderers[id].load();
            const kept = this.#kept;
            this.#kept = null;
            if (kept && kept.id !== id) kept.renderer.dispose();
            const renderer = kept?.id === id ? kept.renderer : await engine.create(...getSize(this.#preview));
            if (request !== this.#renderer_request) { // another one was chosen in the meantime
                renderer.dispose();
                return;
            }
            this.previews.setRenderer(null);
            this.#renderer?.dispose();
            this.#renderer = renderer;
            this.#renderer_id = id;
            this.#preview.append(renderer.canvas);
            this.resizePreview(...getSize(this.#preview)); // it can be another one since it was asked
            if (this.#model) renderer.addMesh(model_mesh, this.#model)
                .catch((error) => this.#handlers.error?.(`${renderers[id].label} can not show your model: ${error.message || error}`));
            this.textures.setRenderer(renderer);
            this.previews.setRenderer(renderer);
            this.graph.shader_target = EZShaderLib.targets[renderers[id].target];
            this.#updateMaterial();
            this.compile(true, true);
        } catch (error) {
            console.error(error);
            if (request !== this.#renderer_request) return;
            const { fallback, label } = renderers[id];
            if (!this.#renderer && fallback) return this.setRenderer(fallback); // a preview is always needed
            this.#handlers.error?.(`${label} could not start: ${error.message || error}`);
        }
    }

    chooseRenderer(id) {
        saveChoice('export', id);
        return this.setRenderer(id);
    }

    // The material of the graph, only the node materials have it
    get materials() {
        if (this.graph.shader_target !== node_target || this.kind !== 'material') return null;
        return Object.entries(node_target.materials).map(([id, { label }]) => ({ id, label }));
    }

    get material_id() {
        return this.graph.material;
    }

    // The inputs of Output that each material uses, by id
    getMaterialInputs() {
        return Object.fromEntries(Object.entries(node_target.materials).map(([id, { inputs }]) => [id, [...inputs, 'material']]));
    }

    chooseMaterial(id) {
        this.graph.material = id;
        this.compile(true, true);
    }

    #updateMaterial() {
        if (!node_target.materials[this.graph.material]) this.graph.material = node_target.default_material; // from a file with something else
        this.#notify();
    }

    // ---- Shader

    // if the preview still has the previous material
    get is_compiling() {
        return !!this.#material_request;
    }

    compile(force, draw) {
        if (this.#renderer && (this.live_update || force)) {
            let error = null;
            this.graph.shader_output = null;
            try {
                this.graph.runStep(1);
            } catch (reason) { // the target refuses to write something in the graph
                error = reason.message || String(reason);
            }

            const shader = this.graph.shader_output;
            if (shader) this.#addSceneGlobals(shader);
            // what goes with it. Without the shader of the graph the preview shows that there is an error
            const is_material = this.kind === 'material';
            const copy_errors = [];
            const material = is_material ? shader : this.#getCopyShader(this.subject, copy_errors);
            const effects = is_material ? this.#getEffectShaders(copy_errors) : [shader].filter(Boolean);
            const { shader_target } = this.graph;
            const effects_error = this.#renderer.setPostProcess?.(effects.map((effect) => createLive(shader_target, effect))) || null;
            error ||= effects_error || (is_material || shader ? null : 'There is no ScreenOutput') || copy_errors.join('\n') || null;
            const result = this.#renderer.setMaterial(material && createLive(shader_target, material));
            const request = this.#material_request = {};
            const finish = (material_error) => {
                if (request !== this.#material_request) return; // there is another one after it
                this.#material_request = null;
                const previous = this.material_error;
                this.material_error = error || (is_material || this.subject ? material_error : null); // without a subject there is no shader
                if (this.material_error !== previous) this.#notify();
                if (error) console.error(error);
                if (shader && this.material_error) {
                    console.log(shader.material_code || `vertex:\n${shader.vertex_code}\nfragment:\n${shader.fragment_code}`);
                    console.error(this.material_error);
                }
            };
            if (result instanceof Promise) this.ready = result.then(finish);
            else finish(result);
            if (shader) this.code = describeCode(shader, this.graph.shader_target.label);
            this.previews.update();
            if (draw) this.draw();
        }
        this.#notify();
    }

    // null if it can't be written, and `errors` says why
    #getCopyShader(copy, errors = []) {
        if (!copy) return null;
        try {
            const shader = this.#copy_shaders.get(copy, this.graph.shader_target, this.scene_properties);
            if (shader) this.#addSceneGlobals(shader);
            return shader;
        } catch (error) {
            errors.push(`${copy.name}: ${error.message || error}`);
            return null;
        }
    }

    #getEffectShaders(errors) {
        if (!this.has_postprocess) return [];
        return this.postprocess.filter(({ is_on }) => is_on).map((effect) => this.#getCopyShader(effect, errors)).filter(Boolean);
    }

    #addSceneGlobals(shader) {
        const value = this.scene_properties;
        shader.globals.light_dir = { name: 'u_light_dir', value, getValue() { return [this.value.light_dir_x, this.value.light_dir_y, this.value.light_dir_z]; } };
        shader.globals.light_color = { name: 'u_light_color', is_color: true, value, getValue() { return LiteGraph.hexToColor(this.value.color, true); } };
        shader.globals.alpha_threshold = { name: 'u_alpha_threshold', value, getValue() { return this.value.alpha_threshold; } };
    }

    // If the nodes have an image with their value. Each node can also hide its own.
    get show_previews() {
        return this.previews.enabled;
    }

    // not all the renderers can draw them
    get has_previews() {
        return !!this.#renderer?.drawPreview;
    }

    togglePreviews() {
        this.previews.setEnabled(!this.previews.enabled);
        saveChoice('previews', this.previews.enabled ? 'on' : 'off');
        this.draw();
        this.#notify();
    }

    setLiveUpdate(value) {
        this.live_update = value;
        if (value) this.compile();
        else this.#notify();
    }

    // ---- Files

    // One of the files of the person
    openFile(file) {
        ++this.#open_request;
        return this.#tryOpen(file.name, async () => JSON.parse(await file.text()));
    }

    // One of the files of the editor
    async openGraph(file) {
        const request = ++this.#open_request;
        await this.#tryOpen(file, async () => {
            const data = await loadGraphFile(file);
            return request === this.#open_request ? data : null; // another one was chosen in the meantime
        });
    }

    // The graph as a link: {url, missing, has_mesh}. The last two say what is not in it, see share.js
    async createLink() {
        const { snippet, ...left_out } = await pack(JSON.parse(JSON.stringify(this.getContent())), this.images);
        return { url: createLink(snippet), ...left_out };
    }

    // A link of createLink, or only its snippet. Returns if it could be opened
    async openLink(text) {
        const request = ++this.#open_request;
        let missing = [];
        const is_open = await this.#tryOpen('The link', async () => {
            const { content, missing: names } = await unpack(text, this.images);
            missing = names;
            return request === this.#open_request ? content : null;
        }, { keeps_address: text === location.hash });
        if (is_open && missing.length) {
            this.missing_images = missing;
            this.#notify();
        }
        return is_open;
    }

    forgetMissing() {
        this.missing_images = [];
        this.#notify();
    }

    // The graph of the last visit
    restoreSaved() {
        const content = this.saved_content;
        this.forgetSaved(true);
        return this.#tryOpen('The last graph', () => content, { keeps_places: true });
    }

    // The graphs that an agent replaced, the last one first
    get copies() {
        return this.#copies.list;
    }

    keepCopy(content) {
        this.#copies.add(content);
        this.#notify();
    }

    restoreCopy(id) {
        const copy = this.copies.find((copy) => copy.id === id);
        return !!copy && this.#tryOpen('The graph', () => structuredClone(copy.content), { keeps_places: true });
    }

    forgetSaved(keep) {
        this.saved_content = null;
        if (!keep) this.#autosave.forget();
        this.#notify();
    }

    // Returns if it was opened. keeps_address is for the graph that is in the address of the page, and keeps_places for the ones
    // that come back as the person left them
    async #tryOpen(name, read, { keeps_address = false, keeps_places = false } = {}) {
        try {
            const data = await read();
            if (!data) return false;
            this.setContent(data, { keeps_places });
            this.missing_images = [];
            if (!keeps_address) clearLink();
            this.#notify();
            if (data.model) await this.#addModel('The model of the graph', () => unpackModel(data.model));
            return true;
        } catch (error) {
            console.warn(error);
            this.#handlers.error?.(`${name} could not be opened: ${error.message || error}`);
            return false;
        }
    }

    // The graph with everything that is saved with it, as setContent reads it
    getContent() {
        const content = this.graph.serialize();
        content.format = FORMAT;
        const missing = new Set(this.graph._nodes.filter(({ has_errors }) => has_errors).map(({ last_serialization }) => last_serialization.type));
        if (missing.size) content.missing_nodes = [...missing];
        content.mesh = this.view.mesh;
        if (this.view.camera) content.camera = this.view.camera;
        for (const name of Object.keys(this.#background)) if (!this.view[name]) content[name] = false;
        content.node_flags = this.view.flags;
        content.scene_properties = this.graph.scene_properties;
        if (this.postprocess.length) content.postprocess = this.postprocess;
        if (this.subject) content.subject = this.subject;
        return content;
    }

    // Opens a graph, and reorganizes it. If it can't be opened it throws an error, and the one that was there stays.
    setContent(data, { keeps_places = false } = {}) {
        const content = readContent(data);
        this.history.finish();
        const previous = JSON.stringify(this.getContent());
        try {
            this.#setView(content);
            this.#setGraph(content);
        } catch (error) {
            const content = JSON.parse(previous);
            this.#setView(content);
            this.#setGraph(content);
            throw error;
        }
        if (!this.live_update) this.compile(true, true); // a graph just opened is always shown
        if (!keeps_places) this.#graph_view.arrange(); // before the history, so it is part of opening it and not another step
        this.history.open();
    }

    // What is only of the preview
    #setView(content) {
        ++this.#model_request;
        this.view.mesh = typeof content.mesh === 'string' ? content.mesh : this.view.mesh;
        if (this.view.mesh === model_mesh && !this.#model) this.view.mesh = default_mesh; // it was of another visit
        this.view.camera = readCamera(content);
        this.#readBackground(content);
    }

    #setGraph({ postprocess, subject, ...content }) {
        const is_material = getKind(content) === 'material';
        this.postprocess = is_material && postprocess ? this.#keepCopies(this.postprocess, readEffects({ postprocess })) : [];
        this.subject = !is_material && subject ? this.#keepCopies([this.subject], [readSubject({ subject })])[0] : null;
        content.kind = getKind(content);
        if (content.node_flags) this.view.flags = readValues(this.view.flags, content.node_flags);
        this.scene_properties = this.graph.scene_properties = content.scene_properties
            ? readValues({ ...this.default_scene_properties, ...default_environment_properties }, content.scene_properties) : this.default_scene_properties;
        this.#graph_view.forgetLink();
        this.graph.configure({ ...content, scene_properties: this.scene_properties });
        this.#updateEnvironment();
        this.#updateMaterial();
        this.scene_properties.environment_name ??= 'default';
        this.#inspector.reset();
    }

    // The ones that did not change are the same objects, so their shaders are not written again
    #keepCopies(previous, copies) {
        return copies.map((copy) => previous.find((other) => JSON.stringify(other) === JSON.stringify(copy)) || copy);
    }

    // A step of the history. In the same graph, the person keeps looking at the same place
    #restore(content, is_same) {
        if (is_same) {
            const node = this.#graph_view.keepPlace(() => this.#setGraph(content));
            if (node) this.select(node);
        } else {
            this.#setView(content);
            this.#setGraph(content);
        }
        this.draw();
    }

    // ---- Materials: other graphs, used in the Material nodes of this one

    pickGraph(node) {
        this.#handlers.graph?.({ node });
    }

    setMaterial(node, name) { return this.#materials.set(node, name); }
    setMaterialFromFile(node, file) { return this.#materials.setFromFile(node, file); }
    updateMaterial(node) { return this.#materials.update(node); }
    updateMaterialFromFile(node, file) { return this.#materials.updateFromFile(node, file); }

    // A new graph, one of `kinds`
    clear(kind = 'material') {
        return this.openGraph(kind === 'postprocess' ? 'empty_postprocess.json' : 'empty_graph.json');
    }

    // ---- Post-process: the ones over a material, and the material under one

    get kind() {
        return getKind(this.graph);
    }

    // Only the node materials can draw them
    get has_postprocess() {
        return hasPostProcess(this.graph.shader_target) && !!this.#renderer?.setPostProcess;
    }

    togglePostProcess() {
        this.view.show_postprocess = !this.view.show_postprocess;
        this.#notify();
    }

    // `name` is one of the examples
    addEffect(name) {
        return this.#tryCopy(name, 'postprocess', async () => this.#createCopy(name), (copy) => { this.postprocess = [...this.postprocess, { ...copy, is_on: true }]; });
    }

    addEffectFromFile(file) {
        return this.#tryCopy(file.name, 'postprocess', async () => [LiteGraph.removeExtension(file.name), '', JSON.parse(await file.text())],
            (copy) => { this.postprocess = [...this.postprocess, { ...copy, is_on: true }]; });
    }

    // Reads the original again. The ones of a file have to be given
    updateEffect(effect, file) {
        return this.#tryCopy(effect.name, 'postprocess', async () => (file ? [effect.name, '', JSON.parse(await file.text())] : this.#createCopy(effect.source)),
            (copy) => { this.postprocess = this.postprocess.map((other) => (other === effect ? { ...copy, name: effect.name, is_on: effect.is_on } : other)); });
    }

    toggleEffect(effect) {
        this.#setEffects(this.postprocess.map((other) => (other === effect ? { ...effect, is_on: !effect.is_on } : other)));
    }

    removeEffect(effect) {
        this.#setEffects(this.postprocess.filter((other) => other !== effect));
    }

    // `steps` is -1 to draw it before the previous one
    moveEffect(effect, steps) {
        const effects = this.postprocess.filter((other) => other !== effect);
        effects.splice(Math.max(0, this.postprocess.indexOf(effect) + steps), 0, effect);
        this.#setEffects(effects);
    }

    #setEffects(effects) {
        this.postprocess = effects;
        this.compile(true, true);
    }

    // The material that is seen under the post-process, with its mesh and its light
    chooseSubject(name) {
        return this.#tryCopy(name, 'material', async () => this.#createCopy(name), (copy, content) => this.#setSubject(copy, content));
    }

    chooseSubjectFromFile(file) {
        return this.#tryCopy(file.name, 'material', async () => [LiteGraph.removeExtension(file.name), '', JSON.parse(await file.text())],
            (copy, content) => this.#setSubject(copy, content));
    }

    #setSubject(copy, content) {
        this.subject = copy;
        this.#setView(content);
        if (content.node_flags) this.view.flags = readValues(this.view.flags, content.node_flags);
        this.scene_properties = this.graph.scene_properties = readValues({ ...this.default_scene_properties, ...default_environment_properties }, content.scene_properties);
        this.#updateEnvironment();
        this.#inspector.reloadSettings();
    }

    async #createCopy(name) {
        return [name.replace(/_/g, ' '), name, await loadGraph(name)];
    }

    async #tryCopy(name, kind, read, use) {
        const document = this.#open_request;
        try {
            const [title, source, data] = await read();
            const content = readContent(data);
            const copy = createCopy(title, source, content, kind);
            if (document !== this.#open_request) return; // another graph was opened in the meantime
            use(copy, content);
            this.compile(true, true);
        } catch (error) {
            console.warn(error);
            this.#handlers.error?.(`${name} could not be used as a ${kinds[kind]}: ${error.message || error}`);
        }
    }

    // A graph can hide the grid and the skybox
    #readBackground(data) {
        for (const [name, chosen] of Object.entries(this.#background)) this.view[name] = typeof data[name] === 'boolean' ? data[name] : chosen;
    }

    // Whose work the graph comes from, as it is written in its Output node
    get based_on() {
        const value = this.output?.properties.based_on;
        return typeof value === 'string' ? value.trim() : '';
    }

    // The files are {name, url}
    saveGraph() {
        return { name: 'graph.json', url: `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(this.getContent()))}` };
    }

    // The same with the mesh of the person inside, if has_model. It is not in getContent, because it would also be in each step of
    // Undo, in the links and in what is kept in the browser
    async saveGraphFile(has_model) {
        const content = this.getContent();
        if (has_model && this.shows_model) content.model = await packModel(this.#model);
        return { name: 'graph.json', url: URL.createObjectURL(new Blob([JSON.stringify(content)], { type: 'application/json' })) };
    }

    // null if there is no shader
    exportShader() {
        const result = this.#writeShader();
        return result && { name: result.file.name, url: `data:text/javascript;charset=utf-8,${encodeURIComponent(result.file.content)}` };
    }

    // A post-process can not be exported yet
    get can_export() {
        return this.kind === 'material';
    }

    // What can be exported with this renderer, see export/index.js
    getExportFormats() {
        return this.#renderer ? describeFormats(this.#renderer) : [];
    }

    // What Export gives. null if there is no shader
    async createExport(options) {
        await this.settle();
        const result = this.#writeShader();
        if (!result) return null;
        return createExport({ ...result, renderer: this.#renderer, textures: this.textures, view: this.view, content: this.getContent() }, options);
    }

    #writeShader() {
        let shader = this.graph.shader_output;
        if (!shader || !this.can_export) return null;
        if (this.live_update) { // the globals can have other values since it was compiled
            shader = this.graph.generateShader(this.graph.shader_target);
            this.#addSceneGlobals(shader);
        }
        return { shader, file: this.graph.shader_target.exportFile(shader, this.view.flags) };
    }

    // ---- Preview

    setMesh(name) {
        ++this.#model_request;
        this.view.mesh = name;
    }

    toggleGrid() {
        this.view.show_grid = this.#background.show_grid = !this.view.show_grid;
    }

    toggleSkybox() {
        this.view.show_skybox = this.#background.show_skybox = !this.view.show_skybox;
    }

    // if the light and the environment can be turned off: the raw shaders have their own light
    get has_lighting() {
        return !!this.#renderer?.has_lighting;
    }

    toggleLight() {
        this.view.show_light = !this.view.show_light;
        this.#notify();
    }

    toggleEnvironment() {
        this.view.show_environment = !this.view.show_environment;
        this.#notify();
    }

    // A .glb or an .obj of the person
    async addModel(file) {
        if (file && this.#renderer) await this.#addModel(file.name, () => readModelFile(file));
    }

    // If it can't be used the previous one stays
    async #addModel(name, read) {
        const request = ++this.#model_request;
        try {
            const model = await read();
            let renderer, result;
            do {
                renderer = this.#renderer;
                result = await renderer.addMesh(model_mesh, model);
            } while (renderer !== this.#renderer); // another one was chosen in the meantime
            if (request !== this.#model_request) { // and another graph or mesh
                if (this.#model) await renderer.addMesh(model_mesh, this.#model);
                return;
            }
            this.#model = model;
            this.view.mesh = model_mesh;
            this.has_no_uvs = result?.has_uvs === false;
            this.#notify();
        } catch (error) {
            console.warn(error);
            if (request === this.#model_request) this.#handlers.error?.(`${name} could not be used: ${error.message || error}`);
        }
    }

    // If there is a mesh of the person, and if it is the one that is seen
    get has_model() {
        return !!this.#model;
    }

    get shows_model() {
        return this.has_model && this.view.mesh === model_mesh;
    }

    get model_size() {
        return this.#model ? getModelSize(this.#model) : 0;
    }

    forgetUvs() {
        this.has_no_uvs = false;
        this.#notify();
    }

    // The one that the graph says, if it is one of the editor
    #updateEnvironment() {
        const name = this.scene_properties.environment_name;
        const file = this.images.cubemap.find((file) => LiteGraph.removeExtension(file) === name) || `${default_environment}.jpg`;
        if (LiteGraph.removeExtension(file) === this.textures.environment) return;
        this.#loadEnvironment(LiteGraph.removeExtension(file), file);
    }

    #loadEnvironment(name, file) {
        this.textures.setEnvironment(name, paths.cubemap + file, getHdr(name));
    }

    setEnvironment(file) {
        this.scene_properties.environment_name = LiteGraph.removeExtension(file);
        this.#loadEnvironment(this.scene_properties.environment_name, file);
        this.previews.update();
        this.#notify();
    }

    // ---- Images of what is seen

    // When the material is seen with all its images, or after a few seconds if something does not load
    async settle() {
        await this.ready;
        const shaders = [this.graph.shader_output, this.#getCopyShader(this.subject), ...this.#getEffectShaders()];
        const names = shaders.flatMap((shader) => shader?.samplers || []).map(({ name }) => name);
        if (await this.textures.wait(names)) await this.#renderer.material_result;
        await this.#renderer?.environment_result;
    }

    // If the preview can be captured from another place
    get can_look_around() {
        return !!this.#renderer?.lookFrom;
    }

    // A copy of the preview, without the grid and the skybox if `is_clean`. A canvas can only be read just after it is drawn.
    // `from` is {position, zoom, mesh}, to see it in another way than the person, who does not notice it
    async capturePreview(width, is_clean, from) {
        await this.settle();
        const view = { ...this.view, ...(is_clean && { show_grid: false, show_skybox: false }), ...(from && { mesh: from.mesh }) };
        if (from) this.#renderer.lookFrom(from.position, from.zoom, () => this.#renderer.render(view));
        else this.#renderer.render(view);
        const source = this.#renderer.canvas;
        const copy = document.createElement('canvas');
        copy.width = Math.min(width, source.width);
        copy.height = Math.max(1, Math.round(copy.width * source.height / source.width));
        const context = copy.getContext('2d');
        context.imageSmoothingQuality = 'high';
        context.drawImage(source, 0, 0, copy.width, copy.height);
        this.#renderer.render(this.view);
        return copy;
    }

    // The value of some outputs: [{node, slot}]. Returns {image, shape} for each one, or null. They do not need to have a preview.
    async captureNodes(requests) {
        if (!this.has_previews) return requests.map(() => null);
        await this.settle();
        return this.previews.capture(requests, () => this.#renderer.render(this.view));
    }

    // ---- Properties, see inspector.js

    get details() { return this.#inspector.details; }
    get globals() { return this.#inspector.globals; }
    get settings_id() { return this.#inspector.settings_id; }
    get output() { return this.graph.getOutputNode(); }
    select(node) { this.#inspector.select(node); }
    setNodeProperty(node, row, value) { this.#inspector.setNodeProperty(node, row, value); }
    setSetting(object, name, value) { this.#inspector.setSetting(object, name, value); }
    reloadSettings() { this.#inspector.reloadSettings(); }

    // The answer to `pick`
    setTexture({ kind, properties }, file) {
        properties.name = LiteGraph.removeExtension(file);
        properties.texture_url = paths[kind] + file;
        this.compile(false, true);
    }
}

function readCamera({ camera }) {
    return Array.isArray(camera) && camera.length === 3 && camera.every(Number.isFinite) ? camera : null;
}

function getSize(element) {
    const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(element);
    return [
        element.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight),
        element.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom),
    ];
}

function describeCode(shader, label) {
    const parts = shader.material_code
        ? [{ id: 'material_code', title: shader.is_postprocess ? 'Post-process Code' : 'Material Code', language: 'javascript' }]
        : [{ id: 'vertex_code', title: 'Vertex Code', language: 'glsl' }, { id: 'fragment_code', title: 'Fragment Code', language: 'glsl' }];
    return { label, parts: parts.map((part) => ({ ...part, text: shader[part.id] })) };
}
