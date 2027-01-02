import { EZShaderLib, LGraphCubemap, LGraphMaterial, LGraphTexture, LiteGraph } from './libraries.js';
import { loadList, paths } from './assets.js';
import { Compiler } from './compiler.js';
import { GraphDocument } from './document.js';
import { Files } from './files.js';
import { Gallery } from './gallery.js';
import { GraphView } from './graph-view.js';
import { Graphs } from './graphs.js';
import { History } from './history.js';
import { Inspector } from './inspector.js';
import { Materials } from './materials.js';
import { hasPostProcess } from './postprocess.js';
import { known, readChoice, saveChoice } from './preferences.js';
import { Preview } from './preview.js';
import { Previews } from './previews.js';
import { renderers } from './renderers.js';
import { hasLink } from './share.js';
import { Textures } from './textures.js';

/**
 * The graphs of the material and of its post-process, their shaders and the preview. It does not know who is using it: whoever shows it calls its methods, and is told
 * with subscribe() that something changed. on() is for what needs an answer from the person:
 *
 *   error  a message to show
 *   pick   a node wants an image: {kind, properties}, to give to setTexture
 *   graph  a Material node wants a graph: {node}, to give to materials.set or materials.setFromFile
 *   sign_in  a material of the gallery was asked, and it needs to know who the person is
 *   publish  the person came back from the sign-in, to publish the graph
 *   file   a material came from a file, and it is going to be read again: {node}, to give to materials.updateFromFile
 *
 * The work is done by its parts, and whoever needs one uses it directly, like editor.files.openLink(). They do not know the
 * editor: they are given what they need, and say when something changed. Here they are connected, and there is only what needs
 * several of them. Something new goes in the part that it is of, or in another one.
 *
 *   graphs      graphs.js      the two graphs, and which one is seen
 *   graph_view  graph-view.js  the canvas of the graph, what is selected and what is seen of it
 *   inspector   inspector.js   the properties that are shown
 *   materials   materials.js   the graphs of the Material nodes
 *   compiler    compiler.js    the shader, and if it is right
 *   preview     preview.js     the renderer, the mesh and the environment
 *   previews    previews.js    the images inside of the nodes
 *   textures    textures.js    the images that the graph uses
 *   document    document.js    all that is saved, to write it and to read it
 *   files       files.js       open and save: files, links, the browser, the last visit and the copies
 *   gallery     gallery.js     the materials that people share, to open them and to publish this one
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
        const graphs = this.graphs = new Graphs();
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
        this.previews = new Previews(graphs, this.textures, getSceneProperties);
        this.previews.enabled = readChoice('previews', { on: 1, off: 1 }) !== 'off';

        this.graph_view = new GraphView(graphs, {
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
        this.inspector = new Inspector(graphs, {
            onChange,
            compile: (graph) => this.compiler.compile(false, true, graph),
            draw: () => this.graph_view.draw(),
        });
        this.materials = new Materials({
            onChange: (node) => {
                if (node.graph === this.graph) this.inspector.select(node);
                this.graph_view.draw();
            },
            onFile: (node) => this.#handlers.file?.({ node }),
            onError,
        });
        this.preview = new Preview(this.textures, this.previews, {
            kept,
            getSceneProperties,
            onRenderer: (id) => {
                for (const graph of graphs.all) graph.shader_target = EZShaderLib.targets[renderers[id].target];
                this.compiler.checkMaterial();
                this.compiler.compile(true, true);
            },
            onChange,
            onError,
        });
        this.compiler = new Compiler(graphs, {
            getRenderer: () => this.preview.renderer,
            getSceneProperties,
            onShader: (draw) => {
                this.previews.update();
                if (draw) this.graph_view.draw();
            },
            onChange,
        });
        this.history = new History({
            getContent: () => this.document.getContent(),
            restore: (...step) => this.document.restore(...step),
            onEdit: () => this.files.autosave(),
        });
        this.document = new GraphDocument(graphs, {
            view: this.graph_view,
            preview: this.preview,
            inspector: this.inspector,
            compiler: this.compiler,
            history: this.history,
            getImages,
            show: (name) => this.showGraph(name),
        });
        this.gallery = new Gallery(this.document, this.preview, { getImages, onChange, settle: () => this.settle() });
        this.files = new Files(this.document, this.preview, this.gallery, { getImages, onChange, onError, signal });

        for (const graph of graphs.all) {
            graph.onUpdateExecutionOrder = () => this.compiler.compile(false, true, graph);
            graph.onNodeRemoved = (node) => this.inspector.forget(node);
            graph.onPreviewToggled = () => this.previews.update();
        }
        this.#listenNodes();
    }

    // The one that is seen
    get graph() {
        return this.graphs.active;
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
                node.graph.turnIntoNodes(node);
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
        // the nodes say it when their code changes, and not which one: only the graph that is seen can change without saying it in another way
        window.addEventListener('contentChange', () => {
            if (this.compiler.live_update) this.compiler.compile(false, false, this.graph);
            else this.graph_view.draw();
            this.history.look();
        }, { signal });
        // litegraph gives the node that was moved or resized
        for (const graph of this.graphs.all) graph.onAfterChange = (graph, node) => node && this.history.onResize();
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
        const returned = this.gallery.takeReturned();
        const has_opened = returned ? await this.files.open('Your graph', () => returned, { keeps_places: true })
            : await this.files.reopen() || (hasLink() ? await this.files.openLink(location.hash)
                : params.has('creation') && await this.#openCreation(params.get('creation')));
        // with a link that is broken there is also something to see
        if (!has_opened && !signal.aborted) await this.files.openGraph(params.get('graph') || 'reactor_core.json');
        if (signal.aborted) return;
        this.history.start(signal);
        if (returned) this.#handlers.publish?.();
        window.addEventListener('hashchange', () => { if (hasLink()) this.files.openLink(location.hash); }, { signal });
    }

    async #openCreation(id) {
        if (!this.gallery.is_available) {
            this.#handlers.error?.('The gallery is not available');
            return false;
        }
        const person = await this.gallery.getApi().then((api) => api.getPerson()).catch(() => null);
        if (person) return this.files.openCreation(id);
        this.#handlers.sign_in?.();
        return false;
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
        this.showGraph(this.graphs.getName(node.graph));
        this.graph_view.showNode(node);
        this.inspector.select(node);
    }

    // One of `kinds` in postprocess.js. The inspector goes to what was selected there
    showGraph(name) {
        const graph = this.graphs[name];
        if (graph === this.graph) return;
        this.graphs.active = graph;
        this.graph_view.showActive();
        this.inspector.select(Object.values(this.graph_view.canvas?.selected_nodes || {}).at(-1));
        this.previews.update();
        this.#notify();
    }

    // Places all the nodes again
    arrange(graph) {
        this.graph_view.arrange(graph);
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

    // ---- Export

    getExportFormats() {
        return this.files.getExportFormats({ has_effect: this.compiler.has_effect });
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
