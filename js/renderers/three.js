// three.js with the shader of the graph as it is, in a RawShaderMaterial. See src/editor/renderers.js for what a renderer has to do.
// The import map of index.html says where three.js is.
import * as THREE from 'three';
import { ThreePreview, getFaces } from './three-common.js';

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

function createPlaceholder(color, cube) {
    const pixel = () => new THREE.DataTexture(new Uint8Array([...color, 255]), 1, 1);
    const texture = cube ? new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(pixel)) : pixel();
    texture.needsUpdate = true;
    return texture;
}

class ThreeRenderer extends ThreePreview {
    constructor(width, height) {
        super(new THREE.WebGLRenderer({ antialias: true }), createMaterial(simpleVertexShader, plainFragmentShader, {}, {}));
        this.renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
            this.shader_error = [gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment), gl.getProgramInfoLog(program)]
                .filter(Boolean).join('\n') || 'The shader does not compile';
        };
        this.shader_error = null;

        this.textures = {};
        this.environment = null;
        this.white = createPlaceholder([255, 255, 255], false);
        this.grey_cube = createPlaceholder([34, 34, 34], true);

        this.shader = null;
        this.box = new THREE.Mesh(this.geometries.box, createMaterial(simpleVertexShader, skyboxFragmentShader,
            { u_cubemap: { value: this.grey_cube } }, { side: THREE.BackSide, depthTest: false, depthWrite: false }));
        this.box.scale.setScalar(50);
        this.box.frustumCulled = false;
        this.box.renderOrder = -1; // it does not use the depth, so it has to be the first
        this.scene.add(this.box);

        // only for the pool, the shader of the graph has its own light
        const light = new THREE.DirectionalLight(0xffffff, 2.5);
        light.position.set(1, 1, 1);
        this.scene.add(light, new THREE.AmbientLight(0xffffff, 0.8));

        this.resize(width, height);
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
        this.setInstances(material ? shader.instances : 1);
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

    createPreview(shader) {
        const material = this.compile(shader);
        this.shader_error = null;
        return material;
    }

    drawPreview(material, shader, side) {
        this.setUniforms(material, shader, 0);
        return super.drawPreview(material, shader, side);
    }

    updateUniforms(dt) {
        if (this.shader) this.setUniforms(this.main.material, this.shader, dt);
    }

    setUniforms({ uniforms }, shader, dt) {
        if (uniforms.u_time) uniforms.u_time.value = this.time;
        if (uniforms.u_frame_time) uniforms.u_frame_time.value = dt;
        for (const global of Object.values(shader.globals)) {
            if (uniforms[global.name]) uniforms[global.name].value = EZShaderLib.getGlobalValue(global);
        }
        for (const { uniform, name, cube } of shader.samplers) uniforms[uniform].value = this.getTexture(name, cube);
    }

    render(view) {
        this.updateUniforms(this.tick());
        this.updateView(view, target);
        this.box.visible = view.show_skybox;
        this.box.position.copy(this.camera.position);
        this.box.material.uniforms.u_cubemap.value = this.getTexture('cube_default', true);
        this.renderer.render(this.scene, this.camera);
    }
}
