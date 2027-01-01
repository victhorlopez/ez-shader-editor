// What the previews made with three.js have in common: the camera, the meshes and the grid.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { writePackage, writePage } from './three-scene.js';

// Export gives the source of the functions that make the meshes, so they can only use THREE and what they declare

// The same shapes and texture coordinates as ez-render
function createSphere() {
    return new THREE.SphereGeometry(0.5, 128, 128).rotateY(Math.PI);
}

function createBox() {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const { uv } = geometry.attributes;
    for (let i = 12; i < 16; ++i) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i)); // the bottom is turned around
    return geometry;
}

function createPlane() {
    return new THREE.PlaneGeometry(1, 1, 100, 100);
}

function createWater() {
    return new THREE.PlaneGeometry(3, 3, 150, 150).rotateX(-Math.PI / 2);
}

// Thin at the top, with its base at the bottom of the other meshes
function createBlade() {
    const blade = new THREE.PlaneGeometry(0.05, 0.6, 1, 6).translate(0, -0.2, 0);
    const { position, uv } = blade.attributes;
    for (let i = 0; i < position.count; ++i) position.setX(i, position.getX(i) * (1 - 0.9 * uv.getY(i)));
    return blade;
}

// What is under the water: sand that goes from the shore to the deep part, and some rocks
function createPool() {
    const pool = new THREE.Group();
    const sand = new THREE.PlaneGeometry(3, 3, 60, 60).rotateX(-Math.PI / 2);
    const { position } = sand.attributes;
    const getHeight = (x, z) => 0.1 - 0.35 * (z + 1.5) + 0.05 * Math.sin(x * 4 + z * 2) + 0.03 * Math.sin(z * 9 - x * 5);
    for (let i = 0; i < position.count; ++i) position.setY(i, getHeight(position.getX(i), position.getZ(i)));
    sand.computeVertexNormals();
    pool.add(new THREE.Mesh(sand, new THREE.MeshLambertMaterial({ color: 0xd9c08c, side: THREE.DoubleSide })));
    const rocks = [[-0.9, -0.7, 0.24], [0.75, -0.3, 0.2], [-0.3, 0.1, 0.16], [0.35, 0.6, 0.26], [-0.95, 0.8, 0.3], [1.1, -1.1, 0.13]];
    rocks.forEach(([x, z, size], i) => {
        const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(size, 1), new THREE.MeshLambertMaterial({ color: [0x8a5a44, 0x6f7378, 0xa8443a][i % 3], flatShading: true }));
        rock.position.set(x, getHeight(x, z) + size * 0.3, z);
        rock.rotation.set(i, i * 2, 0);
        pool.add(rock);
    });
    return pool;
}

function parseMesh(text) {
    const geometries = [];
    new OBJLoader().parse(text).traverse(({ isMesh, geometry }) => { if (isMesh) geometries.push(geometry); });
    if (!geometries.length) throw new Error('The .obj does not have a mesh');
    // only what all the parts have can be merged
    const common = ['position', 'normal', 'uv'].filter((name) => geometries.every((geometry) => geometry.attributes[name]));
    for (const geometry of geometries) {
        geometry.clearGroups();
        for (const name of Object.keys(geometry.attributes)) if (!common.includes(name)) geometry.deleteAttribute(name);
    }
    const geometry = geometries.length > 1 ? mergeGeometries(geometries) : geometries[0];
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    return geometry;
}

const mesh_functions = { sphere: createSphere, box: createBox, plane: createPlane, floor: createWater, pool: createWater, grass: createBlade };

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

const version = `0.${THREE.REVISION}.0`;

export class ThreePreview {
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

        this.geometries = Object.fromEntries(Object.entries(mesh_functions).map(([name, create]) => [name, create()]));
        this.mesh_files = {}; // {text, scale} of the ones that come from an .obj
        this.loading_meshes = ['torus', 'lee'].map((name) => this.loadMesh(name, `assets/meshes/${name}.obj`));
        this.loading_meshes.push(this.loadMesh('suzanne', 'assets/meshes/suzanne_low.obj', 0.5));

        this.scene = new THREE.Scene();
        this.plain_material = plain_material;
        this.main = this.createMesh(this.geometries.box, this.plain_material, 1);
        this.scene.add(this.main);

        this.grid = new THREE.LineSegments(new THREE.GridHelper(50, 49).geometry, new THREE.LineBasicMaterial({ color: 0xffffff }));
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
        this.node_plane = new THREE.PlaneGeometry(1, 1);

        this.time = 0;
        this.last_frame = performance.now();
    }

    async loadMesh(name, url, scale = 1) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(response.status);
            this.addMesh(name, await response.text(), scale);
        } catch (error) {
            console.error(`${url} could not be loaded`, error);
        }
    }

    resize(width, height) {
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // more than 2 is slow and it is not noticed
        this.renderer.setSize(width, height);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    addMesh(name, text, scale = 1) {
        if (this.geometries[name]) this.geometries[name].dispose();
        this.geometries[name] = parseMesh(text).scale(scale, scale, scale);
        this.mesh_files[name] = { text, scale };
    }

    // The content of the .obj of a mesh, or null if it is made with code
    async getMeshFile(name) {
        if (mesh_functions[name]) return null;
        await Promise.all(this.loading_meshes);
        if (!this.mesh_files[name]) throw new Error('The mesh could not be loaded');
        return this.mesh_files[name].text;
    }

    // What writeMain of three-scene.js needs, that is the same for all. `url` is an expression with the one of the .obj
    describeScene(shader, view, { url, has_controls }) {
        const create = mesh_functions[view.mesh];
        const scale = this.mesh_files[view.mesh]?.scale;
        return {
            imports: create ? [] : ["import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';", "import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';"],
            mesh: create ? { call: `${create.name}()`, functions: [create.toString()] } : {
                call: `parseMesh(await (await fetch(${url})).text())${scale === 1 ? '' : `.scale(${scale}, ${scale}, ${scale})`}`,
                functions: [parseMesh.toString()],
            },
            pool: view.mesh === 'pool' ? createPool.toString() : null,
            instances: shader.instances,
            camera: this.camera.position.toArray(),
            has_controls,
        };
    }

    writePage(options) {
        return writePage(version, options);
    }

    writePackage() {
        return writePackage(version);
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

    // null if it has errors, the graph has the same ones
    async createPreview(shader) {
        let material = null;
        try {
            material = this.createMaterial(shader);
            const is_scene = shader.shape === 'scene' || shader.shape === 'screen';
            const mesh = this.createMesh(shader.shape === 'sphere' ? this.geometries.sphere : shader.shape === 'scene' ? this.main.geometry : this.node_plane, material, 1);
            const error = await this.compileMesh(mesh, is_scene ? this.camera : this.node_cameras[shader.shape], is_scene ? this.scene : this.node_scene);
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
        this.node_mesh.geometry = shader.shape === 'plane' ? this.node_plane : this.geometries.sphere;
        this.node_mesh.material = material;
        this.renderer.setViewport(x, y, side, side);
        this.renderer.render(this.node_scene, this.node_cameras[shader.shape]);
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

    dispose() {
        this.is_disposed = true;
        this.controls.dispose();
        this.canvas.remove();
        this.renderer.dispose();
        this.renderer.forceContextLoss?.();
    }
}
