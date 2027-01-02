// What the previews made with three.js have in common: the camera, the meshes and the grid.
import * as THREE from 'three';
import { EZShaderLib } from 'ez-node-shaderlib';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as sphere from './meshes/sphere.js';
import * as box from './meshes/box.js';
import * as plane from './meshes/plane.js';
import * as water from './meshes/water.js';
import * as blade from './meshes/blade.js';
import * as gem from './meshes/gem.js';
import { createPool } from './meshes/pool.js';
import { parseGeometry } from './meshes/obj.js';

// The ones made with code. Export gives the file of the one that is seen, so each one is a module that can be used alone.
// Saved graphs depend on their shapes and texture coordinates.
const meshes = {
    sphere: { file: 'sphere.js', ...sphere },
    box: { file: 'box.js', ...box },
    plane: { file: 'plane.js', ...plane },
    floor: { file: 'water.js', ...water },
    pool: { file: 'water.js', ...water },
    grass: { file: 'blade.js', ...blade },
    gem: { file: 'gem.js', ...gem },
};

async function readModule(file) {
    const response = await fetch(new URL(`./meshes/${file}`, import.meta.url));
    if (!response.ok) throw new Error(`${file} could not be loaded`);
    return (await response.text()).replace(/\r\n/g, '\n');
}

// The six faces of a cubemap: +x, -x, +y, -y, +z, -z
export function getFaces(image) {
    const is_cross = image.width > image.height;
    const size = is_cross ? image.width / 4 : image.width;
    const corners = is_cross ? [[2, 1], [0, 1], [1, 0], [1, 2], [1, 1], [3, 1]] : [0, 1, 2, 3, 4, 5].map((row) => [0, row]);
    return corners.map(([column, row]) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        canvas.getContext('2d').drawImage(image, column * size, row * size, size, size, 0, 0, size, size);
        return canvas;
    });
}

// What needs another material when it changes. The numbers of the nodes are not here, they are in shader.values.
function getKey(shader) {
    return JSON.stringify([shader.material_code || [shader.vertex_code, shader.fragment_code], shader.instances, shader.samplers]);
}

const NEEDS_TIME = /\b(u_time|u_frame_time)\b/;

function isAnimated({ material_code, vertex_code, fragment_code }) {
    return [material_code, vertex_code, fragment_code].some((code) => code && NEEDS_TIME.test(code));
}

export class ThreePreview {
    version = 0; // changes with what getState can't see: the images, the meshes and the materials

    // plain_material is used when there is no graph, or it has errors
    constructor(renderer, plain_material) {
        this.renderer = renderer;
        this.canvas = renderer.domElement;
        this.canvas.id = 'preview_canvas';
        renderer.setClearColor(0x333333);

        this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
        this.camera.position.set(0, 0.5, 2);
        this.controls = new OrbitControls(this.camera, this.canvas);
        this.controls.target.set(0, 0.5, 0);
        this.controls.enablePan = false;
        this.controls.update();
        this.controls.saveState(); // for reset

        this.geometries = Object.fromEntries(Object.entries(meshes).map(([name, { createGeometry }]) => [name, createGeometry()]));
        this.mesh_files = {}; // {data, scale} of the ones that come from a file
        this.mesh_requests = {}; // how many times each one was added
        this.loading_meshes = ['torus', 'lee', 'shaderball', 'cloth'].map((name) => this.loadMesh(name, `assets/meshes/${name}.obj`));
        this.loading_meshes.push(this.loadMesh('suzanne', 'assets/meshes/suzanne_low.obj', 0.5));

        this.scene = new THREE.Scene();
        this.plain_material = plain_material;
        this.main = this.createMesh(this.geometries.box, this.plain_material, 1);
        this.scene.add(this.main);

        this.grid = new THREE.LineSegments(new THREE.GridHelper(50, 49).geometry, new THREE.LineBasicMaterial({ color: 0x5c5f66 }));
        this.grid.renderOrder = 1;
        this.scene.add(this.grid);

        this.pool = createPool();
        this.pool.position.copy(this.main.position);
        this.pool.visible = false;
        this.scene.add(this.pool);

        // the images of the nodes: a square, or a sphere for what depends on the mesh, in the place of the mesh of the preview
        this.node_scene = new THREE.Scene();
        this.node_mesh = new THREE.Mesh(this.geometries.sphere, plain_material);
        this.node_mesh.position.copy(this.main.position);
        this.node_scene.add(this.node_mesh);
        this.node_cameras = { plane: new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10), sphere: new THREE.PerspectiveCamera(30, 1, 0.1, 10) };
        for (const camera of Object.values(this.node_cameras)) camera.position.set(0, 0.5, 2);
        this.node_cameras.material = this.node_cameras.sphere;
        this.node_plane = new THREE.PlaneGeometry(1, 1);

        this.time = 0;
        this.last_frame = performance.now();
    }

    async loadMesh(name, url, scale = 1) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(response.status);
            await this.addMesh(name, await response.text(), scale);
        } catch (error) {
            console.error(`${url} could not be loaded`, error);
        }
    }

    // The shaders that are seen
    getShaders() {
        return this.shader ? [this.shader] : [];
    }

    // Everything that changes what render(view) draws, or null if it moves alone
    getState(view) {
        const shaders = this.getShaders(view);
        if (shaders.some(isAnimated)) return null;
        const { position, quaternion, zoom, aspect } = this.camera;
        const values = shaders.map(({ values, globals }) => [values, Object.values(globals).map((global) => EZShaderLib.getGlobalValue(global))]);
        return JSON.stringify([this.version, !!this.next, this.canvas.width, this.canvas.height, view, position.toArray(), quaternion.toArray(), zoom, aspect, values]);
    }

    resize(width, height) {
        ++this.version; // the canvas is empty after it
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // more than 2 is slow and it is not noticed
        this.renderer.setSize(width, height);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    addMesh(name, data, scale = 1) {
        const result = this.readMesh(name, data, scale);
        this.loading_meshes.push(result.catch(() => {})); // for getMesh
        return result;
    }

    async readMesh(name, data, scale) {
        const request = this.mesh_requests[name] = (this.mesh_requests[name] || 0) + 1;
        // what reads a .glb is only loaded if there is one
        const parse = typeof data === 'string' ? parseGeometry : (await import('./meshes/glb.js')).parseGeometry;
        const geometry = (await parse(data)).scale(scale, scale, scale);
        if (request !== this.mesh_requests[name]) return geometry.dispose(); // there is another one since then
        this.geometries[name]?.dispose();
        this.geometries[name] = geometry;
        ++this.version;
        this.mesh_files[name] = { data, scale };
        return { has_uvs: !!geometry.attributes.uv };
    }

    get three_version() {
        return `0.${THREE.REVISION}.0`;
    }

    // The mesh of a view, for Export: the modules that make it, [{path, text}], and its file, {path, data, type}, if it has one
    async getMesh(view) {
        const mesh = meshes[view.mesh];
        if (mesh) {
            const modules = [{ path: 'geometry.js', text: await readModule(mesh.file) }];
            if (view.mesh === 'pool') modules.push({ path: 'pool.js', text: await readModule('pool.js') });
            return { modules, file: null };
        }
        await Promise.all(this.loading_meshes);
        if (!this.mesh_files[view.mesh]) throw new Error('The mesh could not be loaded');
        const { data } = this.mesh_files[view.mesh];
        const [type, mime] = typeof data === 'string' ? ['obj', 'text/plain'] : ['glb', 'model/gltf-binary'];
        return { modules: [{ path: 'geometry.js', text: await readModule(`${type}.js`) }], file: { path: `mesh.${type}`, data, type: mime } };
    }

    /**
     * Code of stage.js: what is around the material, that is different in each renderer.
     *
     *   three         name of the module of THREE
     *   renderer      lines of createRenderer(options), that makes `renderer`
     *   lights        lines that add the lights to `group`
     *   imports       more lines, for what `environment` uses
     *   tone_mapping  its name in THREE, if it has one
     *   environment   lines that use `environment_urls` in `scene`, or null without it
     *   mesh_url      expression with the address of the file of the mesh, or null
     */
    writeStageModule({ shader, view, three, renderer, lights, environment, mesh_url, imports = [], tone_mapping }) {
        const { scale } = this.mesh_files[view.mesh] || {};
        const indent = (lines) => lines.map((line) => line && `    ${line}`).join('\n');
        const numbers = (values) => values.map((value) => Math.round(value * 10000) / 10000).join(', ');
        const has_pool = view.mesh === 'pool';
        return `// Made with ez-shader-editor: what its preview has around the material.
import * as THREE from '${three}';
${imports.map((line) => `${line}\n`).join('')}import { createGeometry } from './geometry.js';
${has_pool ? "import { createPool } from './pool.js';\n" : ''}${environment ? "import { environment_urls } from './textures.js';\n" : ''}
export const view = {
    camera: { position: [${numbers(this.camera.position.toArray())}], fov: 45, near: 0.1, far: 1000 },
    mesh: [${numbers(this.main.position.toArray())}], // where it is, and what the camera looks at
    instances: ${shader.instances > 1 ? shader.instances : 1}, // copies of the mesh, the shader moves each one with its number
${tone_mapping ? `    tone_mapping: THREE.${tone_mapping},\n` : ''}};

// The one that the material needs
export async function createRenderer(options) {
${indent([...renderer, ...(tone_mapping ? ['renderer.toneMapping = view.tone_mapping;'] : [])])}
    renderer.setClearColor(0x333333);
    return renderer;
}

export async function loadGeometry() {
    return createGeometry(${mesh_url ? `${mesh_url}, ${scale}` : ''});
}

// The lights${has_pool ? ', and what is under the water' : ''}
export function createSurroundings() {
    const group = new THREE.Group();
${indent([...lights, ...(has_pool ? ['const pool = createPool();', 'pool.position.set(...view.mesh);', 'group.add(pool);'] : [])])}
    return group;
}
${environment ? `
// The reflections and the background
export async function addEnvironment(scene) {
${indent(environment)}
}
` : ''}`;
    }

    // If it is the same material with other numbers, they only have to be given to it
    setMaterial(shader) {
        const key = shader && getKey(shader);
        if (key && key === this.key) {
            if (this.next) this.next.shader = shader;
            else if (this.shader) this.shader = shader;
        } else {
            this.key = key;
            this.next = { shader };
            this.material_result = this.changeMaterial(this.next);
        }
        return this.material_result;
    }

    // Something that is not in the shader changed, like an image
    resetMaterial() {
        this.key = null;
        this.setMaterial(this.next ? this.next.shader : this.shader);
    }

    // The previous material is seen until the new one is ready. They are compiled one by one, and only the last one that was asked for.
    async changeMaterial(request) {
        while (this.compiling) await this.compiling;
        if (request !== this.next) return this.material_result;
        let material = null;
        let mesh = null;
        let error = 'There is no shader';
        if (request.shader) {
            try {
                material = this.createMaterial(request.shader);
                mesh = this.createMesh(this.main.geometry, material, request.shader.instances);
                Object.assign(material, this.settings);
                this.compiling = this.compileMesh(mesh, this.camera, this.scene);
                error = await this.compiling;
            } catch (err) {
                error = err.message || String(err);
            } finally {
                this.compiling = null;
            }
        }
        if (error || request !== this.next || this.is_disposed) {
            material?.dispose();
            if (mesh?.isInstancedMesh) mesh.dispose();
            material = null;
            if (this.is_disposed) return null;
            if (request !== this.next) return this.material_result;
            mesh = this.createMesh(this.main.geometry, this.plain_material, 1);
        }
        this.next = null;
        this.shader = material ? request.shader : null;
        const previous = this.main;
        this.scene.remove(previous);
        if (previous.isInstancedMesh) previous.dispose();
        if (previous.material !== this.plain_material) previous.material.dispose();
        this.main = mesh;
        this.scene.add(mesh);
        ++this.version;
        return error;
    }

    // The copies are in the same place, the shader moves them with their number
    createMesh(geometry, material, count) {
        const mesh = count > 1 ? new THREE.InstancedMesh(geometry, material, count) : new THREE.Mesh(geometry, material);
        mesh.position.set(0, 0.5, 0);
        mesh.frustumCulled = false; // the vertices can be moved by the shader
        mesh.renderOrder = 2;
        return mesh;
    }

    getNodeGeometry({ shape }) {
        return shape === 'sphere' || shape === 'material' ? this.geometries.sphere : this.node_plane;
    }

    // Where the image of a node is drawn. Here the shaders have their own light
    getNodeScene() {
        return this.node_scene;
    }

    // null if it has errors, the graph has the same ones
    async createPreview(shader) {
        let material = null;
        try {
            material = this.createMaterial(shader);
            const is_scene = shader.shape === 'scene' || shader.shape === 'screen';
            const mesh = this.createMesh(shader.shape === 'scene' ? this.main.geometry : this.getNodeGeometry(shader), material, 1);
            const error = await this.compileMesh(mesh, is_scene ? this.camera : this.node_cameras[shader.shape], is_scene ? this.scene : this.getNodeScene(shader));
            if (!error) return material;
        } catch {
            // the same as with an error
        }
        material?.dispose();
        return null;
    }

    // Only when it has to be another one, the person can move it after that
    setCamera(position) {
        if (this.is_looking_around) return;
        if (this.camera_start === String(position)) return;
        this.camera_start = String(position);
        this.camera.position.fromArray(position);
        this.controls.update();
    }

    // Calls `draw` with the camera in another place, looking at the mesh. The one of the person is the same after it
    lookFrom(position, zoom, draw) {
        const { camera } = this;
        const before = { position: camera.position.clone(), quaternion: camera.quaternion.clone(), zoom: camera.zoom };
        const move = ({ position, quaternion, zoom }) => {
            camera.position.copy(position);
            if (quaternion) camera.quaternion.copy(quaternion);
            else camera.lookAt(this.main.position);
            camera.zoom = zoom;
            camera.updateProjectionMatrix();
            camera.updateMatrixWorld();
        };
        this.is_looking_around = true;
        try {
            move({ position: new THREE.Vector3(...position), zoom });
            draw();
        } finally {
            move(before);
            this.is_looking_around = false;
        }
    }

    // seconds since the last frame
    tick() {
        const now = performance.now();
        const dt = (now - this.last_frame) / 1000;
        this.last_frame = now;
        this.time += dt;
        return dt;
    }

    // Draws the value of a node in the middle of the canvas, where it is at the same place for any renderer. The preview is drawn
    // over it in the same frame, so it is never seen.
    drawPreview(material, shader, side) {
        const size = this.renderer.getSize(new THREE.Vector2());
        side = Math.floor(Math.min(side, size.x, size.y));
        if (side < 16) return null;
        const ratio = this.renderer.getPixelRatio();
        const x = Math.floor((size.x - side) / 2), y = Math.floor((size.y - side) / 2);
        const scene = this.getNodeScene(shader);
        if (this.node_mesh.parent !== scene) scene.add(this.node_mesh);
        this.node_mesh.geometry = this.getNodeGeometry(shader);
        this.node_mesh.material = material;
        this.renderer.setViewport(x, y, side, side);
        this.renderer.render(scene, this.node_cameras[shader.shape]);
        this.renderer.setViewport(0, 0, size.x, size.y);
        // one pixel less at each side: where it starts is rounded
        return { canvas: this.canvas, x: Math.floor(x * ratio) + 1, y: Math.floor(y * ratio) + 1, side: Math.floor(side * ratio) - 2 };
    }

    disposePreview(material) {
        if (this.node_mesh.material === material) this.node_mesh.material = this.plain_material;
        material.dispose();
    }

    updateView(view, target) {
        const geometry = this.geometries[view.mesh];
        this.main.visible = !!geometry && !(this.next && !this.shader); // the first material is not ready
        if (geometry) this.main.geometry = geometry;
        this.settings = Object.fromEntries(Object.entries(target.getMaterialSettings(view.flags))
            .map(([name, value]) => [name, typeof value === 'string' ? THREE[value] : value]));
        Object.assign(this.main.material, this.settings);
        const is_pool = view.mesh === 'pool';
        // the water is horizontal, it has to be seen from above
        this.setCamera(view.camera || (is_pool ? [0, 2, 2.6] : [0, 0.5, 2]));
        this.pool.visible = is_pool;
        this.grid.visible = view.show_grid && !is_pool;
    }

    // As when it was just created, to use it with another graph and its images. The meshes that were loaded are still there
    async reset() {
        this.key = undefined;
        this.setMaterial(null);
        await this.material_result;
        for (const name of this.getTextureNames()) this.setTexture(name, null);
        this.setEnvironment(null);
        this.geometries.drop_mesh?.dispose();
        delete this.geometries.drop_mesh;
        delete this.mesh_files.drop_mesh;
        this.controls.reset(); // where it was created
        this.camera_start = undefined;
        this.time = 0;
        this.canvas.remove();
    }

    dispose() {
        this.is_disposed = true;
        this.controls.dispose();
        this.canvas.remove();
        this.disposeRenderer();
    }

    disposeRenderer() {
        this.renderer.dispose();
        this.renderer.forceContextLoss?.();
    }
}
