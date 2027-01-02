// The two graphs with everything that is saved with it, as an object that can be written and read again. See format.js
import { readCredits } from './credits.js';
import { FORMAT, readContent, readValues } from './format.js';
import { graph_fields, hasOnlyPostProcess, kinds, pick, readDocument } from './postprocess.js';
import { default_environment_properties, default_scene_properties } from './scene.js';

export class GraphDocument {
    // The light, for the graphs that do not have their own
    default_scene_properties = { ...default_scene_properties };
    scene_properties = this.default_scene_properties;
    creation = null; // id in the gallery of what the material was when it was opened, so it is known where it comes from
    #graphs;
    #parts;

    /**
     * @param {Graphs} graphs
     * @param {Object} parts of the editor that have something of it, or that have to know that it is another one:
     *                       {view, preview, inspector, compiler, history}, getImages() with the names of the files, and
     *                       show(name), to see one of the graphs
     */
    constructor(graphs, parts) {
        this.#graphs = graphs;
        this.#parts = parts;
        for (const graph of graphs.all) graph.scene_properties = this.scene_properties;
    }

    // The graph that is seen: material or postprocess, see `kinds` in postprocess.js
    get kind() {
        return this.#graphs.active_name;
    }

    // What the Output node of each graph says: {material, postprocess}, see credits.js. They are null if it says nothing
    get credits() {
        return Object.fromEntries(Object.keys(kinds).map((name) => [name, readCredits(this.#graphs[name].getOutputNode()?.properties)]));
    }

    // As setContent reads it
    getContent() {
        const { preview } = this.#parts;
        const { material, postprocess } = this.#graphs;
        const content = material.serialize();
        content.format = FORMAT;
        const missing = new Set([...material._nodes, ...postprocess._nodes].filter(({ has_errors }) => has_errors).map(({ last_serialization }) => last_serialization.type));
        if (missing.size) content.missing_nodes = [...missing];
        Object.assign(content, preview.getContent());
        content.scene_properties = this.scene_properties;
        content.post_process = postprocess.serialize();
        if (this.creation) content.creation = this.creation;
        return content;
    }

    /**
     * Opens a file, and reorganizes its graphs. If it can't be opened it throws an error, and what was there stays.
     *
     * With only a post-process it is put over the material that is open, unless the file also has one. With keeps_material it is never
     * changed. With `only`, the name of a graph, the other one stays. Returns the names of the post-processes that are left out, see readDocument.
     */
    setContent(data, { keeps_places = false, keeps_material = false, only = null } = {}) {
        const { preview, compiler, history, view, show } = this.#parts;
        const file = readContent(data);
        history.finish();
        const previous = JSON.stringify(this.getContent());
        const { content, kept, left_out } = readDocument(file, this.#graphs.material._nodes.length ? JSON.parse(previous) : null, { keeps_material, only });
        try {
            preview.setContent(content);
            this.#setGraph(content);
        } catch (error) {
            const content = JSON.parse(previous);
            preview.setContent(content);
            this.#setGraph(content);
            throw error;
        }
        if (!compiler.live_update) compiler.compile(true, true); // a graph just opened is always shown
        show(only || (hasOnlyPostProcess(file) ? 'postprocess' : 'material'));
        if (!keeps_places) { // before the history, so it is part of opening it and not another step
            for (const name of Object.keys(kinds)) if (!kept.includes(name)) view.arrange(this.#graphs[name]);
        }
        history.open();
        return left_out;
    }

    // The graphs that are the same are not made again, so what is selected and what is seen of them stays
    #setGraph({ post_process, ...content }) {
        const { view, preview, inspector, compiler } = this.#parts;
        compiler.hold(() => {
            preview.setFlags(content);
            this.#setSceneProperties(content);
            this.creation = typeof content.creation === 'string' && /^[\da-f-]{36}$/i.test(content.creation) ? content.creation : null; // files can have anything
            view.forgetLink();
            for (const [name, data] of [['material', { ...content, kind: 'material' }], ['postprocess', post_process]]) {
                const graph = this.#graphs[name];
                if (getKey(graph.serialize()) !== getKey(data)) graph.configure({ ...pick(data, graph_fields), scene_properties: this.scene_properties });
            }
            this.#updateEnvironment();
            compiler.checkMaterial();
            this.scene_properties.environment_name ??= 'default';
            inspector.reset();
            compiler.compile();
        });
    }

    #setSceneProperties({ scene_properties }) {
        this.scene_properties = scene_properties
            ? readValues({ ...this.default_scene_properties, ...default_environment_properties }, scene_properties) : this.default_scene_properties;
        for (const graph of this.#graphs.all) graph.scene_properties = this.scene_properties;
    }

    #updateEnvironment() {
        this.#parts.preview.useEnvironment(this.scene_properties.environment_name, this.#parts.getImages().cubemap);
    }

    // A step of the history. In the same document, the person keeps looking at the same place, or goes to the graph that changes: `changed`
    // has the names of those
    restore(content, is_same, changed = []) {
        const { view, preview, inspector, show } = this.#parts;
        if (changed.length && !changed.includes(this.kind)) show(changed[0]);
        if (is_same) {
            const node = view.keepPlace(() => this.#setGraph(content));
            if (node) inspector.select(node);
        } else {
            preview.setContent(content);
            this.#setGraph(content);
        }
        view.draw();
    }

    /**
     * Changes the graphs with a function, that can't wait for anything. It is one step of the history, and it is compiled once at the
     * end. If the function throws an error, the graph is as it was before.
     */
    edit(change) {
        const { preview, compiler, history } = this.#parts;
        history.finish();
        const previous = JSON.stringify(this.getContent());
        const { live_update } = compiler;
        compiler.live_update = false; // it is compiled at the end
        try {
            change();
        } catch (error) {
            preview.setContent(JSON.parse(previous));
            this.restore(JSON.parse(previous), true);
            throw error;
        } finally {
            compiler.live_update = live_update;
            compiler.compile(true, true);
        }
        history.finish();
    }
}

const getKey = (graph) => JSON.stringify(graph_fields.filter((name) => name !== 'kind').map((name) => graph[name]));
