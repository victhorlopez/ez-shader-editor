import { EZShaderLib, LGraphCubemap, LGraphMaterial, LGraphTexture, LiteGraph, ShaderGraph } from './libraries.js';
import { loadList, paths } from './assets.js';
import { Compiler } from './compiler.js';
import { GraphDocument } from './document.js';
import { Effects } from './effects.js';
import { Files } from './files.js';
import { GraphView } from './graph-view.js';
import { History } from './history.js';
import { Inspector } from './inspector.js';
import { Materials } from './materials.js';
import { getKind, hasPostProcess } from './postprocess.js';
import { known, readChoice, saveChoice } from './preferences.js';
import { Preview } from './preview.js';
import { Previews } from './previews.js';
import { renderers } from './renderers.js';
import { hasLink } from './share.js';
import { Textures } from './textures.js';

/**
 * The graph, its shader and the preview. It does not know who is using it: whoever shows it calls its methods, and is told
 * with subscribe() that something changed. on() is for what needs an answer from the person:
 *
 *   error  a message to show
 *   pick   a node wants an image: {kind, properties}, to give to setTexture
 *   graph  a Material node wants a graph: {node}, to give to setMaterial or setMaterialFromFile
 *   file   a material came from a file, and it is going to be read again: {node}, to give to updateMaterialFromFile
 *
 * The work is done by its parts, that do not know the editor: they are given what they need, and say when something changed.
 * This only connects them. Something new goes in the part that it is of, or in another one.
 *
 *   GraphView      graph-view.js  the canvas of the graph, what is selected and what is seen of it
 *   Inspector      inspector.js   the properties that are shown
 *   Materials      materials.js   the graphs of the Material nodes
 *   Effects        effects.js     the post-processes over the material, or the material under one
 *   Compiler       compiler.js    the shader, and if it is right
 *   Preview        preview.js     the renderer, the mesh and the environment
 *   Previews       previews.js    the images inside of the nodes
 *   Textures       textures.js    the images that the graph uses
 *   GraphDocument  document.js    all that is saved, to write it and to read it
 *   Files          files.js       open and save: files, links, the last visit and the copies
 *   History        history.js     undo and redo
 */
export class Editor {
    images = { texture: [], cubemap: [] }; // names of the files to choose from
    started = null; // promise of the first graph, or of the error if it could not be drawn

    #end = new AbortController(); // of everything that it does by itself, see dispose
    #listeners = new Set();
    #handlers = {};
    #version = 0;

    #graph_view;
    #inspector;
    #materials;
    #effects;
    #compiler;
    #preview;
    #document;
    #files;

    // `kept` is what dispose(true) gives
    constructor(kept = null) {
        const graph = this.graph = new ShaderGraph();
        const { signal } = this.#end;
        const onChange = () => this.#notify();
        const onError = (message) => this.#handlers.error?.(message);
        const getSceneProperties = () => this.scene_properties;
        const getImages = () => this.images;

        this.textures = new Textures(() => {
            this.previews.update();
            this.draw();
        });
        LiteGraph.shader_textures = this.textures;
        this.previews = new Previews(graph, this.textures);
        this.previews.enabled = readChoice('previews', { on: 1, off: 1 }) !== 'off';

        this.#graph_view = new GraphView(graph, {
            getPreviewImage: (node) => this.previews.getImage(node),
            onSelect: (node) => this.select(node),
            onSelection: (nodes) => {
                if (!nodes.includes(this.details.node)) this.select(nodes.at(-1));
                else this.#notify();
            },
            onChange,
            onDropFile: (name, text) => this.#files.open(name, () => JSON.parse(text)),
            signal,
        });
        this.#inspector = new Inspector(graph, {
            onChange,
            compile: () => this.compile(false, true),
            draw: () => this.draw(),
        });
        this.#materials = new Materials(graph, {
            onChange: (node) => {
                this.select(node);
                this.draw();
            },
            onFile: (node) => this.#handlers.file?.({ node }),
            onError,
        });
        this.#effects = new Effects({
            getRequest: () => this.#files.request,
            compile: () => this.compile(true, true),
            onSubject: (content) => this.#document.showLike(content),
            onError,
        });
        this.#preview = new Preview(this.textures, this.previews, {
            kept,
            getSceneProperties,
            onRenderer: (id) => {
                graph.shader_target = EZShaderLib.targets[renderers[id].target];
                this.#compiler.checkMaterial();
                this.compile(true, true);
            },
            onChange,
            onError,
        });
        this.#compiler = new Compiler(graph, {
            getRenderer: () => this.#preview.renderer,
            getSceneProperties,
            getEffects: () => this.#getActiveEffects(),
            getSubject: () => this.subject,
            onShader: (draw) => {
                this.previews.update();
                if (draw) this.draw();
            },
            onChange,
        });
        this.history = new History({
            getContent: () => this.getContent(),
            restore: (content, is_same) => this.#document.restore(content, is_same),
            onEdit: () => this.#files.autosave(),
        });
        this.#document = new GraphDocument(graph, {
            view: this.#graph_view,
            preview: this.#preview,
            effects: this.#effects,
            inspector: this.#inspector,
            compiler: this.#compiler,
            history: this.history,
            getImages,
        });
        this.#files = new Files(this.#document, this.#preview, { getImages, onChange, onError, signal });

        graph.onUpdateExecutionOrder = () => this.compile(false, true);
        graph.onNodeRemoved = (node) => this.#inspector.forget(node);
        graph.onPreviewToggled = () => this.previews.update();
        this.#listenNodes();
    }

    // What the nodes ask for
    #listenNodes() {
        const pick = (request) => this.#handlers.pick?.(request);
        LiteGraph.extendNodeTypeProperties(LGraphTexture, 'Texture', function () { pick({ kind: 'texture', properties: this }); });
        LiteGraph.extendNodeTypeProperties(LGraphCubemap, 'Cubemap', function () { pick({ kind: 'cubemap', properties: this }); });
        Object.assign(LGraphMaterial.actions, {
            pickImage: (kind, properties) => pick({ kind, properties }),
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

    // The elements are where the canvases go. They only have to be there, with a size.
    start(graph_element, preview_element) {
        this.started = this.#start(graph_element, preview_element);
        return this.started;
    }

    // Stops everything, as when the page is closed. Another editor can be used in the same page after it. Its renderer can be given
    // to that one, because it is slow to make: returns {id, renderer}, or null if it is not possible
    async dispose(keeps_renderer = false) {
        this.#files.dispose();
        this.#end.abort();
        this.history.dispose();
        this.#compiler.dispose();
        this.#graph_view.dispose();
        return this.#preview.dispose(keeps_renderer);
    }

    async #start(graph_element, preview_element) {
        const { signal } = this.#end;
        this.#graph_view.start(graph_element);
        this.#preview.start(preview_element);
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
        this.#files.readSaved();

        const render = () => {
            if (signal.aborted) return;
            requestAnimationFrame(render);
            if (!this.#preview.renderer) return;
            const { canvas } = this.#graph_view;
            if (this.previews.draw(canvas)) canvas.setDirty(true);
            this.#preview.render();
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

    // ---- The canvas of the graph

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

    // If the nodes have an image with their value. Each node can also hide its own.
    get show_previews() { return this.previews.enabled; }

    // not all the renderers can draw them
    get has_previews() { return !!this.#preview.renderer?.drawPreview; }

    togglePreviews() {
        this.previews.setEnabled(!this.previews.enabled);
        saveChoice('previews', this.previews.enabled ? 'on' : 'off');
        this.draw();
        this.#notify();
    }

    // ---- Properties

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

    // ---- Shader

    get code() { return this.#compiler.code; }
    get ready() { return this.#compiler.ready; }
    get material_error() { return this.#compiler.material_error; }
    get is_compiling() { return this.#compiler.is_compiling; }
    get live_update() { return this.#compiler.live_update; }
    set live_update(value) { this.#compiler.live_update = value; }
    compile(force, draw) { this.#compiler.compile(force, draw); }

    setLiveUpdate(value) {
        this.live_update = value;
        if (value) this.compile();
        else this.#notify();
    }

    // The material of the graph, only the node materials have it
    get materials() { return this.#compiler.materials; }
    get material_id() { return this.graph.material; }
    getMaterialInputs() { return this.#compiler.getMaterialInputs(); }
    chooseMaterial(id) { this.#compiler.chooseMaterial(id); }

    // ---- The graph that is open

    get scene_properties() { return this.#document.scene_properties; }
    getContent() { return this.#document.getContent(); }
    setContent(data, options) { this.#document.setContent(data, options); }
    edit(change) { this.#document.edit(change); }

    // Whose work it comes from, as it is written in its Output node
    get based_on() {
        const value = this.output?.properties.based_on;
        return typeof value === 'string' ? value.trim() : '';
    }

    // ---- Materials: other graphs, used in the Material nodes of this one

    pickGraph(node) { this.#handlers.graph?.({ node }); }
    setMaterial(node, name) { return this.#materials.set(node, name); }
    setMaterialFromFile(node, file) { return this.#materials.setFromFile(node, file); }
    updateMaterial(node) { return this.#materials.update(node); }
    updateMaterialFromFile(node, file) { return this.#materials.updateFromFile(node, file); }

    // ---- Post-process: the ones over a material, and the material under one

    get kind() { return getKind(this.graph); }
    get postprocess() { return this.#effects.list; }
    get subject() { return this.#effects.subject; }

    // Only the node materials can draw them
    get has_postprocess() { return hasPostProcess(this.graph.shader_target) && !!this.#preview.renderer?.setPostProcess; }

    addEffect(name) { return this.#effects.add(name); }
    addEffectFromFile(file) { return this.#effects.addFromFile(file); }
    updateEffect(effect, file) { return this.#effects.update(effect, file); }
    toggleEffect(effect) { this.#effects.toggle(effect); }
    removeEffect(effect) { this.#effects.remove(effect); }
    moveEffect(effect, steps) { this.#effects.move(effect, steps); }
    chooseSubject(name) { return this.#effects.chooseSubject(name); }
    chooseSubjectFromFile(file) { return this.#effects.chooseSubjectFromFile(file); }

    // ---- Files

    get missing_images() { return this.#files.missing_images; }
    get saved_content() { return this.#files.saved_content; }
    get copies() { return this.#files.copies; }
    openFile(file) { return this.#files.openFile(file); }
    openGraph(file) { return this.#files.openGraph(file); }
    openLink(text) { return this.#files.openLink(text); }
    createLink() { return this.#files.createLink(); }
    forgetMissing() { this.#files.forgetMissing(); }
    restoreSaved() { return this.#files.restoreSaved(); }
    forgetSaved() { this.#files.forgetSaved(); }
    keepCopy(content) { this.#files.keepCopy(content); }
    restoreCopy(id) { return this.#files.restoreCopy(id); }
    saveGraph() { return this.#files.saveGraph(); }
    saveGraphFile(has_model) { return this.#files.saveGraphFile(has_model); }
    getExportFormats() { return this.#files.getExportFormats({ kind: this.kind, effects: this.#getActiveEffects() }); }

    // A new graph, one of `kinds`
    clear(kind = 'material') {
        return this.openGraph(kind === 'postprocess' ? 'empty_postprocess.json' : 'empty_graph.json');
    }

    // {name, url}, or null if there is no shader
    exportShader() {
        const written = this.#compiler.write(this.view.flags);
        return written && this.#files.saveShader(written);
    }

    // What Export gives. null if there is no shader
    async createExport(options) {
        await this.settle();
        const written = this.#compiler.writeAll(this.view.flags);
        return written && this.#files.createExport(written, this.textures, options);
    }

    // The post-processes that are drawn over the material
    #getActiveEffects() {
        return this.has_postprocess ? this.postprocess.filter(({ is_on }) => is_on) : [];
    }

    // ---- Preview

    get view() { return this.#preview.view; }
    get renderer_id() { return this.#preview.renderer_id; }
    setRenderer(id) { return this.#preview.setRenderer(id); }
    resizePreview(width, height) { this.#preview.resize(width, height); }
    setMesh(name) { this.#preview.setMesh(name); }
    toggleGrid() { this.#preview.toggleBackground('show_grid'); }
    toggleSkybox() { this.#preview.toggleBackground('show_skybox'); }
    toggleLight() { this.#preview.toggle('show_light'); }
    toggleEnvironment() { this.#preview.toggle('show_environment'); }
    togglePostProcess() { this.#preview.toggle('show_postprocess'); }

    // The ones for the menu: without the hidden ones, unless the address asks for one
    getRenderers() {
        const asked = new URLSearchParams(document.location.search).get('renderer');
        return Object.entries(renderers).filter(([id, { hidden }]) => !hidden || id === asked).map(([id, { label }]) => ({ id, label }));
    }

    chooseRenderer(id) {
        saveChoice('export', id);
        return this.setRenderer(id);
    }

    // if the light and the environment can be turned off: the raw shaders have their own light
    get has_lighting() { return !!this.#preview.renderer?.has_lighting; }

    setEnvironment(file) {
        this.scene_properties.environment_name = LiteGraph.removeExtension(file);
        this.#preview.loadEnvironment(file);
        this.previews.update();
        this.#notify();
    }

    // The mesh of the person, a .glb or an .obj
    get has_model() { return this.#preview.has_model; }
    get shows_model() { return this.#preview.shows_model; }
    get model_size() { return this.#preview.model_size; }
    get has_no_uvs() { return this.#preview.has_no_uvs; }
    addModel(file) { return this.#preview.addModelFile(file); }
    forgetUvs() { this.#preview.forgetUvs(); }

    // ---- Images of what is seen

    // When the material is seen with all its images, or after a few seconds if something does not load
    async settle() {
        await this.ready;
        await this.#preview.wait(this.#compiler.getImageNames());
    }

    // If the preview can be captured from another place
    get can_look_around() { return !!this.#preview.renderer?.lookFrom; }

    // A copy of the preview, see Preview.capture
    async capturePreview(width, is_clean, from) {
        await this.settle();
        return this.#preview.capture(width, is_clean, from);
    }

    // The value of some outputs: [{node, slot}]. Returns {image, shape} for each one, or null. They do not need to have a preview.
    async captureNodes(requests) {
        if (!this.has_previews) return requests.map(() => null);
        await this.settle();
        return this.previews.capture(requests, () => this.#preview.render());
    }
}
