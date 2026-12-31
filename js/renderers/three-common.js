// What the previews made with three.js have in common: the camera, the meshes and the grid.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

function createWater() {
    return new THREE.PlaneGeometry(3, 3, 150, 150).rotateX(-Math.PI / 2);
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

        this.geometries = { sphere: createSphere(), box: createBox(), plane: new THREE.PlaneGeometry(1, 1, 100, 100), pool: createWater() };
        for (const name of ['torus', 'lee']) this.loadMesh(name, `assets/meshes/${name}.obj`);

        this.scene = new THREE.Scene();
        this.plain_material = plain_material;
        this.main = new THREE.Mesh(this.geometries.box, this.plain_material);
        this.main.position.set(0, 0.5, 0);
        this.main.frustumCulled = false; // the vertices can be moved by the shader
        this.main.renderOrder = 2;
        this.scene.add(this.main);

        this.grid = new THREE.LineSegments(new THREE.GridHelper(50, 49).geometry, new THREE.LineBasicMaterial({ color: 0xffffff }));
        this.grid.renderOrder = 1;
        this.scene.add(this.grid);

        this.pool = createPool();
        this.pool.position.copy(this.main.position);
        this.pool.visible = false;
        this.scene.add(this.pool);

        this.time = 0;
        this.last_frame = performance.now();
    }

    async loadMesh(name, url) {
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(response.status);
            this.addMesh(name, await response.text());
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

    addMesh(name, text) {
        if (this.geometries[name]) this.geometries[name].dispose();
        this.geometries[name] = parseMesh(text);
    }

    // seconds since the last frame
    tick() {
        const now = performance.now();
        const dt = (now - this.last_frame) / 1000;
        this.last_frame = now;
        this.time += dt;
        return dt;
    }

    updateView(view, target) {
        const geometry = this.geometries[view.mesh];
        this.main.visible = !!geometry;
        if (geometry) this.main.geometry = geometry;
        for (const [name, value] of Object.entries(target.getMaterialSettings(view.flags))) {
            this.main.material[name] = typeof value === 'string' ? THREE[value] : value;
        }
        const is_pool = view.mesh === 'pool';
        if (is_pool !== this.pool.visible) { // the water is horizontal, it has to be seen from above
            this.camera.position.set(0, is_pool ? 2 : 0.5, is_pool ? 2.6 : 2);
            this.controls.update();
        }
        this.pool.visible = is_pool;
        this.grid.visible = view.show_grid && !is_pool;
    }

    dispose() {
        this.controls.dispose();
        this.canvas.remove();
        this.renderer.dispose();
        this.renderer.forceContextLoss?.();
    }
}
