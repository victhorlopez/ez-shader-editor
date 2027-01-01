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
 *   graph  a Material node wants a graph: {node}, to give to materials.set or materials.setFromFile
 *   file   a material came from a file, and it is going to be read again: {node}, to give to materials.updateFromFile
 *
 * The work is done by its parts, and whoever needs one uses it directly, like editor.files.openLink(). They do not know the
 * editor: they are given what they need, and say when something changed. Here they are connected, and there is only what needs
 * several of them. Something new goes in the part that it is of, or in another one.
 *
 *   graph_view  graph-view.js  the canvas of the graph, what is selected and what is seen of it
 *   inspector   inspector.js   the properties that are shown
 *   materials   materials.js   the graphs of the Material nodes
 *   effects     effects.js     the post-processes over the material, or the material under one
 *   compiler    compiler.js    the shader, and if it is right
 *   preview     preview.js     the renderer, the mesh and the environment
 *   previews    previews.js    the images inside of the nodes
 *   textures    textures.js    the images that the graph uses
 *   document    document.js    all that is saved, to write it and to read it
 *   files       files.js       open and save: files, links, the last visit and the copies
 *   history     history.js     undo and redo
 */
export class Editor {
    images = { texture: [], cubemap: [] }; // names of the files to choose from
    started = null; // promise of the first graph, or of the error if it could not be drawn

    #end = new AbortController(); // of everything that it does by itself, see dispose
    #listeners = new Set();
    #handlers = {};
    #version = 0;

    // `kept` is what dispose(true) gives
    constructor(kept = null) {
        const graph = this.graph = new ShaderGraph();
        const { signal } = this.#end;
        const onChange = () => this.#notify();
        const onError = (message) => this.#handlers.error?.(message);
        const getSceneProperties = () => this.document.scene_properties;
        const getImages = () => this.images;

        this.textures = new Textures(() => {
            this.previews.update();
            this.graph_view.draw();
        });
        LiteGraph.shader_textures = this.textures;
        this.previews = new Previews(graph, this.textures, getSceneProperties);
        this.previews.enabled = readChoice('previews', { on: 1, off: 1 }) !== 'off';

        this.graph_view = new GraphView(graph, {
            getPreviewImage: (node) => this.previews.getImage(node),
            onSelect: (node) => this.inspector.select(node),
            onSelection: (nodes) => {
                if (!nodes.includes(this.inspector.details.node)) this.inspector.select(nodes.at(-1));
                else this.#notify();
            },
            onChange,
            onDropFile: (name, text) => this.files.open(name, () => JSON.parse(text)),
            signal,
        });
        this.graph_view.shows_all_links = readChoice('all_links', { on: 1, off: 1 }) === 'on';
        this.inspector = new Inspector(graph, {
            onChange,
            compile: () => this.compiler.compile(false, true),
            draw: () => this.graph_view.draw(),
        });
        this.materials = new Materials(graph, {
            onChange: (node) => {
                this.inspector.select(node);
                this.graph_view.draw();
            },
            onFile: (node) => this.#handlers.file?.({ node }),
            onError,
        });
        this.effects = new Effects({
            getRequest: () => this.files.request,
            compile: () => this.compiler.compile(true, true),
            onSubject: (content) => this.document.showLike(content),
            onError,
        });
        this.preview = new Preview(this.textures, this.previews, {
            kept,
            getSceneProperties,
            onRenderer: (id) => {
                graph.shader_target = EZShaderLib.targets[renderers[id].target];
                this.compiler.checkMaterial();
                this.compiler.compile(true, true);
            },
            onChange,
            onError,
        });
        this.compiler = new Compiler(graph, {
            getRenderer: () => this.preview.renderer,
            getSceneProperties,
            getEffects: () => this.#getActiveEffects(),
            getSubject: () => this.effects.subject,
            onShader: (draw) => {
                this.previews.update();
                if (draw) this.graph_view.draw();
            },
            onChange,
        });
        this.history = new History({
            getContent: () => this.document.getContent(),
            restore: (content, is_same) => this.document.restore(content, is_same),
            onEdit: () => this.files.autosave(),
        });
        this.document = new GraphDocument(graph, {
            view: this.graph_view,
            preview: this.preview,
            effects: this.effects,
            inspector: this.inspector,
            compiler: this.compiler,
            history: this.history,
            getImages,
        });
        this.files = new Files(this.document, this.preview, { getImages, onChange, onError, signal });

        graph.onUpdateExecutionOrder = () => this.compiler.compile(false, true);
        graph.onNodeRemoved = (node) => this.inspector.forget(node);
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
            update: (node) => this.materials.update(node),
            turnIntoNodes: (node) => {
                this.graph.turnIntoNodes(node);
                this.inspector.reset();
                if (!this.compiler.live_update) this.graph_view.draw();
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
        this.files.dispose();
        this.#end.abort();
        this.history.dispose();
        this.compiler.dispose();
        this.graph_view.dispose();
        return this.preview.dispose(keeps_renderer);
    }

    async #start(graph_element, preview_element) {
        const { signal } = this.#end;
        this.graph_view.start(graph_element);
        this.preview.start(preview_element);
        const lists = Promise.all(['texture', 'cubemap'].map((kind) => loadList(kind).then((names) => {
            this.images = { ...this.images, [kind]: names.filter(Boolean) };
            this.#notify();
        }, console.error)));
        // the nodes say it when their code changes
        window.addEventListener('contentChange', () => {
            if (this.compiler.live_update) this.compiler.compile();
            else this.graph_view.draw();
            this.history.look();
        }, { signal });
        // litegraph gives the node that was moved or resized
        this.graph.onAfterChange = (graph, node) => node && this.history.onResize();
        this.files.readSaved();

        const render = () => {
            if (signal.aborted) return;
            requestAnimationFrame(render);
            if (!this.preview.renderer) return;
            const { canvas } = this.graph_view;
            const has_drawn = this.previews.draw(canvas);
            if (has_drawn) canvas.setDirty(true);
            this.preview.update(has_drawn);
        };
        render();

        const params = new URLSearchParams(document.location.search);
        await this.preview.setRenderer(known(params.get('renderer'), renderers) || readChoice('export', renderers) || 'three-nodes');
        await lists; // the graph can use them
        if (signal.aborted) return;
        // with a link that is broken there is also something to see
        if (!hasLink() || !await this.files.openLink(location.hash)) await this.files.openGraph(params.get('graph') || 'lee.json');
        if (signal.aborted) return;
        this.history.start(signal);
        window.addEventListener('hashchange', () => { if (hasLink()) this.files.openLink(location.hash); }, { signal });
    }

    // ---- What needs several parts

    // The answer to `pick`
    setTexture({ kind, properties }, file) {
        properties.name = LiteGraph.removeExtension(file);
        properties.texture_url = paths[kind] + file;
        this.compiler.compile(false, true);
    }

    setEnvironment(file) {
        this.document.scene_properties.environment_name = LiteGraph.removeExtension(file);
        this.preview.loadEnvironment(file);
        this.previews.update();
        this.#notify();
    }

    pickGraph(node) {
        this.#handlers.graph?.({ node });
    }

    showNode(node) {
        this.graph_view.showNode(node);
        this.inspector.select(node);
    }

    // Places all the nodes again
    arrange() {
        this.graph_view.arrange();
        this.history.look();
    }

    // If the nodes have an image with their value. Each node can also hide its own.
    togglePreviews() {
        this.previews.setEnabled(!this.previews.enabled);
        saveChoice('previews', this.previews.enabled ? 'on' : 'off');
        this.graph_view.draw();
        this.#notify();
    }

    toggleAllLinks() {
        this.graph_view.setAllLinks(!this.graph_view.shows_all_links);
        saveChoice('all_links', this.graph_view.shows_all_links ? 'on' : 'off');
        this.#notify();
    }

    // Only the node materials can draw them
    get has_postprocess() {
        return hasPostProcess(this.graph.shader_target) && !!this.preview.renderer?.setPostProcess;
    }

    // The post-processes that are drawn over the material
    #getActiveEffects() {
        return this.has_postprocess ? this.effects.list.filter(({ is_on }) => is_on) : [];
    }

    // ---- Export

    getExportFormats() {
        return this.files.getExportFormats({ kind: this.document.kind, effects: this.#getActiveEffects() });
    }

    // {name, url}, or null if there is no shader
    exportShader() {
        const written = this.compiler.write(this.preview.view.flags);
        return written && this.files.saveShader(written);
    }

    // What Export gives. null if there is no shader
    async createExport(options) {
        await this.settle();
        const written = this.compiler.writeAll(this.preview.view.flags);
        return written && this.files.createExport(written, this.textures, options);
    }

    // ---- Images of what is seen

    // When the material is seen with all its images, or after a few seconds if something does not load
    async settle() {
        await this.compiler.ready;
        await this.preview.wait(this.compiler.getImageNames());
    }

    // A copy of the preview, see Preview.capture
    async capturePreview(width, is_clean, from) {
        await this.settle();
        return this.preview.capture(width, is_clean, from);
    }

    // The value of some outputs: [{node, slot}]. Returns {image, shape} for each one, or null. They do not need to have a preview.
    async captureNodes(requests) {
        if (!this.preview.has_node_previews) return requests.map(() => null);
        await this.settle();
        return this.previews.capture(requests, () => this.preview.render());
    }
}
