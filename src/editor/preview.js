// The preview of the material: the engine that draws it, its mesh and its environment, and the images that are taken of it.
import { getCurrentName, getHdr, paths } from './assets.js';
import { readValues } from './format.js';
import { LiteGraph } from './libraries.js';
import { getModelSize, packModel, readModelFile } from './model.js';
import { saveChoice } from './preferences.js';
import { renderers } from './renderers.js';
import { default_flags, default_mesh, getEnvironment, meshes, model_mesh } from './scene.js';
import { getSize } from './size.js';

const default_environment = 'cloudy';
const default_background = { show_grid: true, show_skybox: false }; // a graph only saves what is not like this
const SETTLE = 1000; // milliseconds that it is still drawn after a change: three.js loads some images of its effects later, and does not say it

export class Preview {
    // What it shows, renderers read it on each frame
    view = Object.defineProperty({
        mesh: default_mesh,
        camera: null, // [x, y, z] of where it starts, for the graphs that have to be seen from another place
        flags: { ...default_flags },
        ...default_background,
        show_postprocess: true,
        show_light: true, // these three are only to look at the material: they are not saved, and not all the renderers have them
        show_environment: true,
    }, 'environment', { enumerable: true, get: () => getEnvironment(this.#options.getSceneProperties()) });

    renderer = null; // see renderers.js
    renderer_id = null;
    has_no_uvs = false; // the mesh that the person just added has no texture coordinates
    #textures;
    #previews;
    #options;
    #kept; // {id, renderer} of the editor that was here before
    #request = 0; // changes when another renderer is chosen
    #pixel_ratio = window.devicePixelRatio;
    #background = { ...default_background }; // what the person chose, for the graphs that do not say it
    #model = null; // the mesh of the person, see model.js
    #model_request = 0; // changes when the mesh has to be another one
    #element = null; // where the canvas of the renderer is
    #state = null; // of the renderer, the last time that it was looked at
    #draw_until = 0;

    /**
     * @param {Textures} textures
     * @param {Previews} previews the images inside of the nodes, the same renderer draws them
     * @param {Object} options
     *   kept                    what dispose(true) gives, or null
     *   getSceneProperties()
     *   onRenderer(id)          there is another renderer, without a material
     *   onChange()              there is something new to show
     *   onError(message)
     */
    constructor(textures, previews, options) {
        this.#textures = textures;
        this.#previews = previews;
        this.#options = options;
        this.#kept = options.kept;
    }

    start(element) {
        this.#element = element;
        this.#textures.setEnvironment(default_environment, `${paths.cubemap}${default_environment}.jpg`);
    }

    // Its renderer can be given to another one: returns {id, renderer}, or null if it is not possible
    async dispose(keeps_renderer) {
        ++this.#request;
        this.#previews.setRenderer(null);
        this.#textures.renderer = null;
        const { renderer, renderer_id: id } = this;
        this.renderer = null;
        if (!keeps_renderer || !renderer?.reset) {
            renderer?.dispose();
            return null;
        }
        await renderer.reset();
        return { id, renderer };
    }

    // Always draws it. The canvas can only be read just after this
    render() {
        this.renderer.render(this.view);
    }

    // Called on each frame: only draws it if something changed, or if the images of the nodes were drawn over it
    update(is_covered) {
        const now = performance.now();
        const state = this.renderer.getState?.(this.view) ?? null;
        if (state === null || state !== this.#state) this.#draw_until = now + SETTLE;
        this.#state = state;
        if (is_covered || now < this.#draw_until) this.render();
    }

    resize(width, height) {
        const canvas = this.renderer?.canvas;
        if (!canvas || !(width > 0 && height > 0)) return;
        if (width === canvas.clientWidth && height === canvas.clientHeight && window.devicePixelRatio === this.#pixel_ratio) return;
        this.#pixel_ratio = window.devicePixelRatio; // it changes with the zoom of the browser
        this.renderer.resize(width, height);
    }

    // ---- Renderer

    /**
     * Changes the engine. The graph, the mesh and the properties stay the same.
     * If the new one can't start the current one is kept.
     */
    async setRenderer(id) {
        const request = ++this.#request;
        try {
            const engine = await renderers[id].load();
            const kept = this.#kept;
            this.#kept = null;
            if (kept && kept.id !== id) kept.renderer.dispose();
            const renderer = kept?.id === id ? kept.renderer : await engine.create(...getSize(this.#element));
            if (request !== this.#request) { // another one was chosen in the meantime
                renderer.dispose();
                return;
            }
            this.#previews.setRenderer(null);
            this.renderer?.dispose();
            this.renderer = renderer;
            this.renderer_id = id;
            this.#state = null;
            this.#element.append(renderer.canvas);
            this.resize(...getSize(this.#element)); // it can be another one since it was asked
            if (this.#model) renderer.addMesh(model_mesh, this.#model)
                .catch((error) => this.#options.onError(`${renderers[id].label} can not show your model: ${error.message || error}`));
            this.#textures.setRenderer(renderer);
            this.#previews.setRenderer(renderer);
            this.#options.onRenderer(id);
        } catch (error) {
            console.error(error);
            if (request !== this.#request) return;
            const { fallback, label } = renderers[id];
            if (!this.renderer && fallback) return this.setRenderer(fallback); // a preview is always needed
            this.#options.onError(`${label} could not start: ${error.message || error}`);
        }
    }

    chooseRenderer(id) {
        saveChoice('export', id);
        return this.setRenderer(id);
    }

    // The ones for the menu
    getRenderers() {
        return Object.entries(renderers).map(([id, { label }]) => ({ id, label }));
    }

    // if the light and the environment can be turned off: the raw shaders have their own light
    get has_lighting() {
        return !!this.renderer?.has_lighting;
    }

    // if it can also draw the images inside of the nodes
    get has_node_previews() {
        return !!this.renderer?.drawPreview;
    }

    // if it can be captured from another place
    get can_look_around() {
        return !!this.renderer?.lookFrom;
    }

    // ---- What is saved with a graph

    getContent() {
        const { mesh, camera, flags } = this.view;
        const content = { mesh };
        if (camera) content.camera = camera;
        for (const [name, usual] of Object.entries(default_background)) if (this.view[name] !== usual) content[name] = this.view[name];
        content.node_flags = flags;
        return content;
    }

    // All but the flags, that are of the material
    setContent(content) {
        ++this.#model_request;
        this.view.mesh = typeof content.mesh === 'string' ? content.mesh : this.view.mesh;
        // it was of another visit, or this editor does not have it anymore
        if (this.view.mesh === model_mesh ? !this.#model : !meshes.some(({ id }) => id === this.view.mesh)) this.view.mesh = default_mesh;
        this.view.camera = readCamera(content);
        // a graph can show or hide the grid and the skybox
        for (const [name, chosen] of Object.entries(this.#background)) this.view[name] = typeof content[name] === 'boolean' ? content[name] : chosen;
    }

    setFlags({ node_flags }) {
        if (node_flags) this.view.flags = readValues(this.view.flags, node_flags);
    }

    // ---- What is seen

    setMesh(name) {
        ++this.#model_request;
        this.view.mesh = name;
        this.#options.onChange();
    }

    // `name` is one of the show_... of the view
    toggle(name) {
        this.view[name] = !this.view[name];
        if (name in this.#background) this.#background[name] = this.view[name];
        this.#options.onChange();
    }

    // The one with that name, if it is one of the editor. `files` are all of them
    useEnvironment(name, files) {
        const file = files.find((file) => LiteGraph.removeExtension(file) === getCurrentName(name)) || `${default_environment}.jpg`;
        if (LiteGraph.removeExtension(file) !== this.#textures.environment) this.loadEnvironment(file);
    }

    loadEnvironment(file) {
        const name = LiteGraph.removeExtension(file);
        this.#textures.setEnvironment(name, paths.cubemap + file, getHdr(name));
    }

    // ---- The mesh of the person

    // A .glb or an .obj
    async addModelFile(file) {
        if (file && this.renderer) await this.addModel(file.name, () => readModelFile(file));
    }

    // If it can't be used the previous one stays
    async addModel(name, read) {
        const request = ++this.#model_request;
        try {
            const model = await read();
            let renderer, result;
            do {
                renderer = this.renderer;
                result = await renderer.addMesh(model_mesh, model);
            } while (renderer !== this.renderer); // another one was chosen in the meantime
            if (request !== this.#model_request) { // and another graph or mesh
                if (this.#model) await renderer.addMesh(model_mesh, this.#model);
                return;
            }
            this.#model = model;
            this.view.mesh = model_mesh;
            this.has_no_uvs = result?.has_uvs === false;
            this.#options.onChange();
        } catch (error) {
            console.warn(error);
            if (request === this.#model_request) this.#options.onError(`${name} could not be used: ${error.message || error}`);
        }
    }

    // If there is one, and if it is the one that is seen
    get has_model() {
        return !!this.#model;
    }

    get shows_model() {
        return this.has_model && this.view.mesh === model_mesh;
    }

    get model_size() {
        return this.#model ? getModelSize(this.#model) : 0;
    }

    packModel() {
        return packModel(this.#model);
    }

    forgetUvs() {
        this.has_no_uvs = false;
        this.#options.onChange();
    }

    // ---- Images of what is seen

    // Until it is seen with these images, or a few seconds if something does not load
    async wait(image_names) {
        if (await this.#textures.wait(image_names)) await this.renderer.material_result;
        await this.renderer?.environment_result;
    }

    // A copy, without the grid and the skybox if `is_clean`. A canvas can only be read just after it is drawn.
    // `from` is {position, zoom, mesh}, to see it in another way than the person, who does not notice it
    capture(width, is_clean, from) {
        const { renderer } = this;
        const view = { ...this.view, ...(is_clean && { show_grid: false, show_skybox: false }), ...(from && { mesh: from.mesh }) };
        if (from) renderer.lookFrom(from.position, from.zoom, () => renderer.render(view));
        else renderer.render(view);
        const source = renderer.canvas;
        const copy = document.createElement('canvas');
        copy.width = Math.min(width, source.width);
        copy.height = Math.max(1, Math.round(copy.width * source.height / source.width));
        const context = copy.getContext('2d');
        context.imageSmoothingQuality = 'high';
        context.drawImage(source, 0, 0, copy.width, copy.height);
        this.render();
        return copy;
    }

    // A clean copy in a square, that can be bigger than what the person sees. Nothing is seen on the screen in the meantime
    captureSquare(size) {
        const { clientWidth, clientHeight } = this.renderer.canvas;
        this.renderer.resize(size, size);
        try {
            return this.capture(size, true);
        } finally {
            this.renderer.resize(clientWidth, clientHeight);
            this.render();
        }
    }
}

function readCamera({ camera }) {
    return Array.isArray(camera) && camera.length === 3 && camera.every(Number.isFinite) ? camera : null;
}
