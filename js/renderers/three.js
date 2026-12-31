// three.js. See js/renderers.js for what a renderer has to do.
// The import map of index.html says where three.js is.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const target = EZShaderLib.targets.three;
const sizes = { float: 0, vec2: 2, vec3: 3, vec4: 4 };

export async function create(width, height) {
    return new ThreeRenderer(width, height);
}

// Colors are never converted: the shaders of the editor work with the values of the images as they are.
function createMaterial(vertexShader, fragmentShader, uniforms, settings) {
    return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, ...settings });
}

const simpleVertexShader = `precision highp float;
in vec3 position;
in vec3 normal;
out vec3 v_pos;
out vec3 v_normal;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
void main() {
    v_pos = position;
    v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// Used when the shader of the graph does not compile
const plainFragmentShader = `precision highp float;
in vec3 v_normal;
out vec4 frag_color;
void main() {
    frag_color = vec4(vec3(max(0.0, normalize(v_normal).x)), 1.0);
}`;

const skyboxFragmentShader = `precision highp float;
in vec3 v_pos;
out vec4 frag_color;
uniform samplerCube u_cubemap;
void main() {
    frag_color = texture(u_cubemap, v_pos);
}`;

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
function getFaces(image) {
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

function createPlaceholder(color, cube) {
    const pixel = () => new THREE.DataTexture(new Uint8Array([...color, 255]), 1, 1);
    const texture = cube ? new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(pixel)) : pixel();
    texture.needsUpdate = true;
    return texture;
}

class ThreeRenderer {
    constructor(width, height) {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.canvas = this.renderer.domElement;
        this.canvas.id = 'preview_canvas';
        this.renderer.setClearColor(0x333333);
        this.renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
            this.shader_error = [gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment), gl.getProgramInfoLog(program)]
                .filter(Boolean).join('\n') || 'The shader does not compile';
        };
        this.shader_error = null;

        this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
        this.camera.position.set(0, 0.5, 2);
        this.controls = new OrbitControls(this.camera, this.canvas);
        this.controls.target.set(0, 0.5, 0);
        this.controls.enablePan = false;
        this.controls.update();

        this.textures = {};
        this.environment = null;
        this.white = createPlaceholder([255, 255, 255], false);
        this.grey_cube = createPlaceholder([34, 34, 34], true);

        this.geometries = { sphere: createSphere(), box: createBox(), plane: new THREE.PlaneGeometry(1, 1, 100, 100) };
        for (const name of ['torus', 'lee']) this.loadMesh(name, `assets/meshes/${name}.obj`);

        this.scene = new THREE.Scene();
        this.plain_material = createMaterial(simpleVertexShader, plainFragmentShader, {}, {});
        this.shader = null;
        this.main = new THREE.Mesh(this.geometries.box, this.plain_material);
        this.main.position.set(0, 0.5, 0);
        this.main.frustumCulled = false; // the vertices can be moved by the shader
        this.main.renderOrder = 2;
        this.scene.add(this.main);

        this.grid = new THREE.LineSegments(new THREE.GridHelper(50, 49).geometry, new THREE.LineBasicMaterial({ color: 0xffffff }));
        this.grid.renderOrder = 1;
        this.scene.add(this.grid);

        this.box = new THREE.Mesh(this.geometries.box, createMaterial(simpleVertexShader, skyboxFragmentShader,
            { u_cubemap: { value: this.grey_cube } }, { side: THREE.BackSide, depthTest: false, depthWrite: false }));
        this.box.scale.setScalar(50);
        this.box.frustumCulled = false;
        this.scene.add(this.box);

        this.time = 0;
        this.last_frame = performance.now();
        this.resize(width, height);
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
        this.renderer.setSize(width, height);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    addMesh(name, text) {
        if (this.geometries[name]) this.geometries[name].dispose();
        this.geometries[name] = parseMesh(text);
    }

    setTexture(name, source, cube) {
        if (this.textures[name]) this.textures[name].dispose();
        delete this.textures[name];
        if (!source) return;
        if (source instanceof ArrayBuffer) {
            console.warn(`${name}: .dds images only work with ez-render`);
            return;
        }
        const is_pot = (size) => THREE.MathUtils.isPowerOfTwo(size);
        let texture;
        if (cube) {
            texture = new THREE.CubeTexture(getFaces(source));
        } else {
            texture = new THREE.Texture(source);
            // the same as ez-render, so the preview does not change with the renderer
            if (is_pot(source.width) && is_pot(source.height)) {
                texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
            } else {
                texture.minFilter = THREE.NearestFilter;
                texture.generateMipmaps = false;
            }
        }
        texture.needsUpdate = true;
        this.textures[name] = texture;
    }

    getTexture(name, cube) {
        const texture = this.textures[name === 'cube_default' ? this.environment : name];
        return texture && !!texture.isCubeTexture === !!cube ? texture : cube ? this.grey_cube : this.white;
    }

    setEnvironment(name) {
        this.environment = name;
    }

    setMaterial(shader) {
        const previous = this.main.material;
        const material = shader && this.compile(shader);
        this.shader = material ? shader : null;
        this.main.material = material || this.plain_material;
        if (previous !== this.plain_material) previous.dispose();
        return material ? null : this.shader_error || 'There is no shader';
    }

    compile(shader) {
        // Every uniform needs an initial value, updateUniforms sets the real one. The camera is given by three.js.
        const uniforms = {};
        for (const [name, type] of Object.entries(EZShaderLib.getUniforms(shader))) {
            if (type in sizes && name !== target.eye) uniforms[name] = { value: sizes[type] ? new Array(sizes[type]).fill(0) : 0 };
        }
        for (const [name, value] of Object.entries(EZShaderLib.getUniformValues(shader))) uniforms[name] = { value };
        for (const { uniform, name, cube } of shader.samplers) uniforms[uniform] = { value: this.getTexture(name, cube) };

        const material = createMaterial(shader.vertex_code, shader.fragment_code, uniforms, {});
        this.shader_error = null;
        // three.js checks a program the first time that it is used
        const mesh = new THREE.Mesh(this.geometries.box, material);
        this.renderer.compile(mesh, this.camera, this.scene);
        this.renderer.properties.get(material).currentProgram.getUniforms();
        if (!this.shader_error) return material;
        material.dispose();
        return null;
    }

    updateUniforms(dt) {
        const { uniforms } = this.main.material;
        if (!this.shader) return;
        if (uniforms.u_time) uniforms.u_time.value = this.time;
        if (uniforms.u_frame_time) uniforms.u_frame_time.value = dt;
        for (const global of Object.values(this.shader.globals)) {
            if (uniforms[global.name]) uniforms[global.name].value = EZShaderLib.getGlobalValue(global);
        }
        for (const { uniform, name, cube } of this.shader.samplers) uniforms[uniform].value = this.getTexture(name, cube);
    }

    render(view) {
        const now = performance.now();
        const dt = (now - this.last_frame) / 1000;
        this.last_frame = now;
        this.time += dt;
        this.updateUniforms(dt);

        const geometry = this.geometries[view.mesh];
        this.main.visible = !!geometry;
        if (geometry) this.main.geometry = geometry;
        for (const [name, value] of Object.entries(target.getMaterialSettings(view.flags))) {
            this.main.material[name] = typeof value === 'string' ? THREE[value] : value;
        }
        this.grid.visible = view.show_grid;
        this.box.visible = view.show_skybox;
        this.box.position.copy(this.camera.position);
        this.box.material.uniforms.u_cubemap.value = this.getTexture('cube_default', true);
        this.renderer.render(this.scene, this.camera);
    }

    dispose() {
        this.controls.dispose();
        this.canvas.remove();
        this.renderer.dispose();
        this.renderer.forceContextLoss();
    }
}
