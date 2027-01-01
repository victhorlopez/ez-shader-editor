// The graph with everything that is saved with it, as an object that can be written and read again. See format.js
import { FORMAT, readContent, readValues } from './format.js';
import { getKind } from './postprocess.js';
import { default_environment_properties, default_scene_properties } from './scene.js';

export class GraphDocument {
    // The light, for the graphs that do not have their own
    default_scene_properties = { ...default_scene_properties };
    scene_properties = this.default_scene_properties;
    #graph;
    #parts;

    /**
     * @param {ShaderGraph} graph
     * @param {Object} parts of the editor that have something of it, or that have to know that it is another one:
     *                       {view, preview, effects, inspector, compiler, history}, and getImages() with the names of the files
     */
    constructor(graph, parts) {
        this.#graph = graph;
        this.#parts = parts;
        graph.scene_properties = this.scene_properties;
    }

    // material or postprocess, see `kinds` in postprocess.js
    get kind() {
        return getKind(this.#graph);
    }

    // Whose work it comes from, as it is written in its Output node
    get based_on() {
        const value = this.#graph.getOutputNode()?.properties.based_on;
        return typeof value === 'string' ? value.trim() : '';
    }

    // As setContent reads it
    getContent() {
        const { preview, effects } = this.#parts;
        const content = this.#graph.serialize();
        content.format = FORMAT;
        const missing = new Set(this.#graph._nodes.filter(({ has_errors }) => has_errors).map(({ last_serialization }) => last_serialization.type));
        if (missing.size) content.missing_nodes = [...missing];
        Object.assign(content, preview.getContent());
        content.scene_properties = this.#graph.scene_properties;
        if (effects.list.length) content.postprocess = effects.list;
        if (effects.subject) content.subject = effects.subject;
        return content;
    }

    // Opens a graph, and reorganizes it. If it can't be opened it throws an error, and the one that was there stays.
    setContent(data, { keeps_places = false } = {}) {
        const { preview, compiler, history, view } = this.#parts;
        const content = readContent(data);
        history.finish();
        const previous = JSON.stringify(this.getContent());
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
        if (!keeps_places) view.arrange(); // before the history, so it is part of opening it and not another step
        history.open();
    }

    #setGraph({ postprocess, subject, ...content }) {
        const { view, preview, effects, inspector, compiler } = this.#parts;
        content.kind = getKind(content);
        effects.set({ postprocess, subject }, content.kind);
        preview.setFlags(content);
        this.#setSceneProperties(content);
        view.forgetLink();
        this.#graph.configure({ ...content, scene_properties: this.scene_properties });
        this.#updateEnvironment();
        compiler.checkMaterial();
        this.scene_properties.environment_name ??= 'default';
        inspector.reset();
    }

    #setSceneProperties({ scene_properties }) {
        this.scene_properties = this.#graph.scene_properties = scene_properties
            ? readValues({ ...this.default_scene_properties, ...default_environment_properties }, scene_properties) : this.default_scene_properties;
    }

    #updateEnvironment() {
        this.#parts.preview.useEnvironment(this.scene_properties.environment_name, this.#parts.getImages().cubemap);
    }

    // The mesh and the light of another graph, the one of the material under this post-process
    showLike(content) {
        const { preview, inspector } = this.#parts;
        preview.setContent(content);
        preview.setFlags(content);
        this.#setSceneProperties({ scene_properties: content.scene_properties || {} });
        this.#updateEnvironment();
        inspector.reloadSettings();
    }

    // A step of the history. In the same graph, the person keeps looking at the same place
    restore(content, is_same) {
        const { view, preview, inspector } = this.#parts;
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
     * Changes the graph with a function, that can't wait for anything. It is one step of the history, and it is compiled once at the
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
