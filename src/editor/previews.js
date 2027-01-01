/**
 * The images inside the nodes. The renderer of the preview draws them, a few on each frame, and they are copied to a canvas for
 * each node. Only what changes is made again: a node has another shader if its code or its images are others. The numbers of the
 * nodes are not in the code, see createLive in the targets of ez-node-shaderlib.
 */
import { EZShaderLib } from './libraries.js';
import { Pace } from './pace.js';
import { createLive } from './renderers.js';
import { addSceneGlobals } from './scene-globals.js';

const SIDE = 128; // of each image, in pixels of the page
const WAIT = 30; // milliseconds from a change to the new images: more changes can come together
const MAX_NEW = 2; // shaders that are made at the same time
const MIN_SCALE = 0.1; // of the graph, smaller than this nothing is seen. The widest examples open at 0.17 in a small window

export class Previews {
    enabled = true;
    #graphs;
    #all_items = new Map(); // of each graph, because their nodes have the same numbers
    #making = 0;
    #renderer = null;
    #update_at = 0; // when the code has to be read again, 0 if nothing changed
    #pace = new Pace(); // of what moves alone, and of what reads the scene when the camera moves

    constructor(graphs, textures, getSceneProperties) {
        this.#graphs = graphs;
        for (const graph of graphs.all) this.#all_items.set(graph, new Map());
        this.textures = textures;
        this.getSceneProperties = getSceneProperties;
    }

    // By id of the node, in the graph that is seen. `shader` is the last one, and `material` was made with the code of `material_shader`
    get #items() {
        return this.#all_items.get(this.#graphs.active);
    }

    setRenderer(renderer) {
        for (const items of this.#all_items.values()) {
            for (const item of items.values()) this.#dispose(item);
            items.clear();
        }
        this.#renderer = renderer?.drawPreview ? renderer : null;
        this.#show();
    }

    setEnabled(enabled) {
        this.enabled = enabled;
        this.#show();
        this.update();
    }

    #show() {
        for (const graph of this.#graphs.all) graph.show_previews = this.enabled && !!this.#renderer;
    }

    // Something may have changed
    update() {
        this.#update_at ||= performance.now() + (this.#items.size ? WAIT : 0);
    }

    getImage(node) {
        return this.#items.get(node.id)?.image || null;
    }

    // If the nodes that are seen have the image of what they are now, or they can not have one
    isDone(graph_canvas) {
        if (this.#update_at || this.#making) return false;
        return graph_canvas.visible_nodes.every((node) => {
            const item = this.#items.get(node.id);
            return !item || node.flags.collapsed || (item.material_key === item.key && (!item.material || item.values !== null));
        });
    }

    #dispose(item) {
        if (item.material) this.#renderer?.disposePreview(item.material);
        item.material = null;
    }

    #read() {
        const graph = this.#graphs.active;
        const items = this.#items;
        const shaders = graph.show_previews ? graph.generatePreviews(graph.shader_target) : {};
        for (const [id, item] of items) {
            if (shaders[id]) continue;
            this.#dispose(item);
            items.delete(id);
        }
        for (const node of graph._nodes) {
            if (!shaders[node.id]) continue;
            const shader = createLive(graph.shader_target, shaders[node.id]);
            if (shader.shape === 'material') addSceneGlobals(shader, this.getSceneProperties());
            const images = shader.samplers.map(({ uniform, name, color }) => [uniform, name, color, this.textures.getState(name)]);
            const key = JSON.stringify([shader.shape, shader.material_code || shader.vertex_code + shader.fragment_code, images]);
            const item = items.get(node.id) || { material: null, image: null };
            Object.assign(item, { key, shader });
            if (item.material_key === key) item.material_shader = shader;
            items.set(node.id, item);
        }
    }

    // The previous image stays until it is ready
    async #make(item) {
        const { key, shader } = item;
        const renderer = this.#renderer;
        item.making = true;
        ++this.#making;
        const material = await renderer.createPreview(shader);
        --this.#making;
        item.making = false;
        if (renderer !== this.#renderer || ![...this.#all_items.values()].some((items) => [...items.values()].includes(item))) { // not needed anymore
            if (material && !renderer.is_disposed) renderer.disposePreview(material);
            return;
        }
        this.#dispose(item);
        // the numbers can be others now
        Object.assign(item, { material, material_key: key, material_shader: item.key === key ? item.shader : shader, values: null });
        if (!material) item.image = null;
        item.is_made = true;
    }

    /**
     * The value of some outputs of a graph now: [{node, slot}], also of the nodes that are not seen or do not have a preview. Returns
     * {image, shape} for each one, or null if it has no value. redraw() draws the preview again, because this uses its canvas.
     */
    async capture(requests, redraw) {
        const renderer = this.#renderer;
        const results = [];
        const graph = requests[0]?.node.graph;
        if (!renderer || !graph) return requests.map(() => null);
        for (const shader of graph.generateOutputPreviews(graph.shader_target, requests)) {
            results.push(null);
            if (!shader) continue;
            const live = createLive(graph.shader_target, shader);
            await this.textures.wait(shader.samplers.map(({ name }) => name));
            const material = await renderer.createPreview(live);
            if (renderer !== this.#renderer) return requests.map(() => null); // another one was chosen in the meantime
            if (!material) continue;
            const item = {};
            const source = renderer.drawPreview(material, live, SIDE);
            if (source) this.#copy(item, source);
            redraw();
            renderer.disposePreview(material);
            if (item.image) results[results.length - 1] = { image: item.image, shape: shader.shape };
        }
        return results;
    }

    // Called on each frame, before the preview is drawn: the images use its canvas. Returns if there is something new to see.
    draw(graph_canvas) {
        if (!this.#renderer) return false;
        const now = performance.now();
        const is_step = this.#pace.step(now);
        if (this.#update_at && now >= this.#update_at) {
            this.#update_at = 0;
            this.#read();
        }
        if (!this.#items.size || graph_canvas.ds.scale < MIN_SCALE) return false;

        let drawn = false;
        for (const node of graph_canvas.visible_nodes) {
            const item = this.#items.get(node.id);
            if (!item || node.flags.collapsed) continue;
            if (item.material_key !== item.key && !item.making && this.#making < MAX_NEW) this.#make(item);
            if (item.is_made) {
                item.is_made = false;
                drawn = true;
            }
            if (!item.material) continue;
            const shader = item.material_shader;
            // the globals are uniforms, they change without another shader
            let values = JSON.stringify([shader.values, Object.values(shader.globals).map((global) => EZShaderLib.getGlobalValue(global))]);
            if (['scene', 'screen', 'image'].includes(shader.shape)) {
                if (item.values && !is_step) continue; // the camera can move in every frame, and these are slower
                values += this.#renderer.getSceneState();
            }
            if (shader.shape === 'material') values += this.#renderer.getLightState?.() ?? '';
            if (item.values === values && !(shader.is_animated && is_step)) continue;
            const source = this.#renderer.drawPreview(item.material, shader, SIDE);
            if (!source) continue; // there is no place for it now
            item.values = values;
            this.#copy(item, source);
            drawn = true;
        }
        return drawn;
    }

    // source is what drawPreview returns. It has to be read before the browser shows the frame
    #copy(item, { canvas, x, y, side, size = side }) {
        item.image ||= document.createElement('canvas');
        if (item.image.width !== size) item.image.width = item.image.height = size;
        item.image.getContext('2d').drawImage(canvas, x, y, side, side, 0, 0, size, size);
    }
}
