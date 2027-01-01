// three.js with the shader of the graph as it is, in a RawShaderMaterial. See src/editor/renderers.js for what a renderer has to do.
// The import map of index.html says where three.js is.
import * as THREE from 'three';
import { ThreePreview, getFaces } from './three-common.js';
import { writeMain } from './three-scene.js';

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

// The exported material does not have it. The same settings as setTexture
const textureLoader = `import * as THREE from 'three';

// Loads the images for createMaterial, with the settings of the editor
export async function loadTextures(urls) {
    const result = {};
    await Promise.all(Object.entries(urls).map(async ([uniform, url]) => {
        const texture = await new (Array.isArray(url) ? THREE.CubeTextureLoader : THREE.TextureLoader)().loadAsync(url);
        texture.colorSpace = THREE.NoColorSpace; // the shader uses the values of the image as they are
        if (!texture.isCubeTexture) {
            const { width, height } = texture.image;
            if (THREE.MathUtils.isPowerOfTwo(width) && THREE.MathUtils.isPowerOfTwo(height)) {
                texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
            } else {
                texture.minFilter = THREE.NearestFilter;
                texture.generateMipmaps = false;
            }
        }
        result[uniform] = texture;
    }));
    return result;
}
`;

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

    createMaterial(shader) {
        // Every uniform needs an initial value, updateUniforms sets the real one. The camera is given by three.js.
        const uniforms = {};
        for (const [name, type] of Object.entries(EZShaderLib.getUniforms(shader))) {
            if (type in sizes && name !== target.eye) uniforms[name] = { value: sizes[type] ? new Array(sizes[type]).fill(0) : 0 };
        }
        for (const [name, value] of Object.entries(EZShaderLib.getUniformValues(shader))) uniforms[name] = { value };
        if (shader.values?.length) uniforms.u_values = { value: [] };
        for (const { uniform, name, cube } of shader.samplers) uniforms[uniform] = { value: this.getTexture(name, cube) };

        return createMaterial(shader.vertex_code, shader.fragment_code, uniforms, {});
    }

    // As the exported material reads them
    getCubeFaces(image) {
        return getFaces(image);
    }

    get texture_loader() {
        return textureLoader;
    }

    writeScene(shader, view, options) {
        const { has_environment, material_file } = options;
        const has_textures = shader.samplers.length > 0;
        const scene = this.describeScene(shader, view, options);
        const names = [...(has_textures ? ['loadTextures', 'urls'] : []), ...(has_environment ? ['environment_urls'] : [])];
        const has_skybox = has_environment && view.show_skybox;
        const uniforms = EZShaderLib.getUniforms(shader);
        return writeMain({
            ...scene,
            three: 'three',
            imports: [...scene.imports, `import { createMaterial } from './${material_file}';`,
                ...(names.length ? [`import { ${names.join(', ')} } from './textures.js';`] : [])],
            renderer: ['const renderer = new THREE.WebGLRenderer({ antialias: true });'],
            setup: [
                ...(scene.pool ? [
                    '// Only for the pool, the shader has its own light',
                    'const light = new THREE.DirectionalLight(0xffffff, 2.5);',
                    'light.position.set(1, 1, 1);',
                    'scene.add(light, new THREE.AmbientLight(0xffffff, 0.8));',
                ] : []),
                ...(has_skybox ? [
                    'const cubemap = await new THREE.CubeTextureLoader().loadAsync(environment_urls);',
                    'cubemap.colorSpace = THREE.NoColorSpace;',
                    'const skybox = new THREE.Mesh(new THREE.BoxGeometry(50, 50, 50), new THREE.RawShaderMaterial({',
                    '    glslVersion: THREE.GLSL3,',
                    '    side: THREE.BackSide,',
                    '    depthTest: false,',
                    '    depthWrite: false,',
                    '    uniforms: { u_cubemap: { value: cubemap } },',
                    `    vertexShader: \`${simpleVertexShader}\`,`,
                    `    fragmentShader: \`${skyboxFragmentShader}\`,`,
                    '}));',
                    'skybox.frustumCulled = false;',
                    'skybox.renderOrder = -1; // it does not use the depth, so it has to be the first',
                    'scene.add(skybox);',
                ] : []),
            ],
            material: has_textures ? 'createMaterial(await loadTextures(urls))' : 'createMaterial()',
            update: [
                ...(uniforms.u_time || uniforms.u_frame_time ? ['const time = now / 1000;'] : []),
                ...(uniforms.u_frame_time ? ['material.uniforms.u_frame_time.value = time - (material.userData.time ?? time);', 'material.userData.time = time;'] : []),
                ...(uniforms.u_time ? ['material.uniforms.u_time.value = time;'] : []),
                ...(has_skybox ? ['skybox.position.copy(camera.position);'] : []),
            ],
        });
    }

    async compileMesh(mesh, camera, scene) {
        await this.renderer.compileAsync(mesh, camera, scene);
        // three.js checks a program the first time that it is used
        this.shader_error = null;
        this.renderer.properties.get(mesh.material).currentProgram?.getUniforms();
        return this.shader_error;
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
        if (uniforms.u_values) uniforms.u_values.value = [...shader.values, 0, 0, 0].slice(0, Math.ceil(shader.values.length / 4) * 4);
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
