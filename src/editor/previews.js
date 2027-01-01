/**
 * The images inside the nodes. The renderer of the preview draws them, a few on each frame, and they are copied to a canvas for
 * each node. Only what changes is made again: a node has another shader if its code or its images are others.
 */
const SIDE = 128; // of each image, in pixels of the page
const WAIT = 150; // milliseconds without changes before making new shaders
const MAX_NEW = 2; // shaders that are made in one frame
const ANIMATION_STEP = 1000 / 15;
const MIN_SCALE = 0.2; // of the graph, smaller than this nothing is seen

export class Previews {
    enabled = true;
    #items = new Map(); // by id of the node
    #renderer = null;
    #update_at = 0; // when the code has to be read again, 0 if nothing changed
    #last_animation = 0;

    constructor(graph, textures) {
        this.graph = graph;
        this.textures = textures;
    }

    setRenderer(renderer) {
        for (const item of this.#items.values()) this.#dispose(item);
        this.#items.clear();
        this.#renderer = renderer?.drawPreview ? renderer : null;
        this.#show();
    }

    setEnabled(enabled) {
        this.enabled = enabled;
        this.#show();
        this.update();
    }

    #show() {
        this.graph.show_previews = this.enabled && !!this.#renderer;
    }

    // Something may have changed
    update() {
        this.#update_at = performance.now() + (this.#items.size ? WAIT : 0);
    }

    getImage(node) {
        return this.#items.get(node.id)?.image || null;
    }

    #dispose(item) {
        if (item.material) this.#renderer?.disposePreview(item.material);
        item.material = null;
    }

    #read() {
        const shaders = this.graph.show_previews ? this.graph.generatePreviews(this.graph.shader_target) : {};
        for (const [id, item] of this.#items) {
            if (shaders[id]) continue;
            this.#dispose(item);
            this.#items.delete(id);
        }
        for (const node of this.graph._nodes) {
            const shader = shaders[node.id];
            if (!shader) continue;
            const images = shader.samplers.map(({ uniform, name, color }) => [uniform, name, color, this.textures.getState(name)]);
            const key = JSON.stringify([shader.shape, shader.material_code || shader.vertex_code + shader.fragment_code, images]);
            const item = this.#items.get(node.id) || { material: null, image: null };
            item.is_new ||= item.key !== key;
            Object.assign(item, { key, shader });
            this.#items.set(node.id, item);
        }
    }

    // Called on each frame, before the preview is drawn: the images use its canvas. Returns if there is something new to see.
    draw(graph_canvas) {
        if (!this.#renderer) return false;
        const now = performance.now();
        if (this.#update_at && now >= this.#update_at) {
            this.#update_at = 0;
            this.#read();
        }
        if (!this.#items.size || graph_canvas.ds.scale < MIN_SCALE) return false;

        const is_step = now - this.#last_animation >= ANIMATION_STEP;
        if (is_step) this.#last_animation = now;
        let made = 0;
        let drawn = false;
        for (const node of graph_canvas.visible_nodes) {
            const item = this.#items.get(node.id);
            if (!item || node.flags.collapsed) continue;
            if (item.is_new) {
                if (made === MAX_NEW) continue;
                ++made;
                this.#dispose(item);
                item.material = this.#renderer.createPreview(item.shader);
                item.is_new = false;
                item.values = null;
                if (!item.material) item.image = null;
                drawn = true;
            }
            if (!item.material) continue;
            // the globals are uniforms, they change without another shader
            let values = JSON.stringify(Object.values(item.shader.globals).map((global) => EZShaderLib.getGlobalValue(global)));
            if (item.shader.shape === 'scene' || item.shader.shape === 'screen') {
                if (item.values && !is_step) continue; // the camera can move in every frame, and these are slower
                values += this.#renderer.getSceneState();
            }
            if (item.values === values && !(item.shader.is_animated && is_step)) continue;
            const source = this.#renderer.drawPreview(item.material, item.shader, SIDE);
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
