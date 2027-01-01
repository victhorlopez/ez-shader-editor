// three.js with a node material, lit by the lights and the environment of the scene. See src/editor/renderers.js for what a renderer has to do.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { EZShaderLib } from 'ez-node-shaderlib';
import { ThreePreview, getFaces } from './three-common.js';
import { PostProcess } from './three-post.js';

const target = EZShaderLib.targets['three-nodes'];

export async function create(width, height) {
    // ?backend=webgl tests what browsers without WebGPU see
    const forceWebGL = new URLSearchParams(document.location.search).get('backend') === 'webgl';
    const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL });
    await renderer.init();
    return new ThreeNodesRenderer(renderer, width, height);
}

// three.js looks at cubemaps from the other side: the sides are swapped and every image is mirrored
function getMirroredFaces(image) {
    const [px, nx, py, ny, pz, nz] = getFaces(image).map((face) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = face.width;
        const context = canvas.getContext('2d');
        context.scale(-1, 1);
        context.drawImage(face, -face.width, 0);
        return canvas;
    });
    return [nx, px, py, ny, pz, nz];
}

// As strong as in the other renderers: the light of three.js is divided by PI, and it is linear. So the shadows of the
// raw shader, that are 0.2 on the screen, need much less than 0.2 here.
const LIGHT = Math.PI;
const AMBIENT = EZShaderLib.toLinear([0.2])[0] * Math.PI;

// The names of src/editor/environment.js in three.js
const TONE_MAPPINGS = { AgX: 'AgXToneMapping', Neutral: 'NeutralToneMapping', 'ACES Filmic': 'ACESFilmicToneMapping' };

const round = (value) => Math.round(value * 10000) / 10000;

class ThreeNodesRenderer extends ThreePreview {
    constructor(renderer, width, height) {
        super(renderer, new THREE.MeshLambertNodeMaterial());
        this.sources = {}; // images by name
        this.textures = {}; // made from them when they are needed, a color and a number are not read in the same way
        this.environment = null;
        this.environment_texture = null;
        this.hdr_url = null; // the environment in a .hdr, if it has one
        this.hdr_texture = null; // null while it is loading
        this.hdrs = {}; // promises of their textures, by url
        this.environment_result = null;
        this.shows_environment = true;
        this.has_lighting = true; // view.show_light and view.show_environment work
        this.shader = null;
        this.compiling_meshes = new Set(); // promises

        this.light = new THREE.DirectionalLight(0xffffff, LIGHT);
        this.light.target.position.copy(this.main.position);
        this.ambient = new THREE.AmbientLight(0xffffff, AMBIENT);
        this.scene.add(this.light, this.light.target, this.ambient);

        // for the images of the nodes that are a whole material: the same light, without the rest of the scene
        this.lit_scene = new THREE.Scene();
        this.lit_scene.light = this.light.clone();
        this.lit_scene.light.target = this.light.target.clone();
        this.lit_scene.ambient = this.ambient.clone();
        this.lit_scene.add(this.lit_scene.light, this.lit_scene.light.target, this.lit_scene.ambient);
        this.tone_mapping = THREE.NoToneMapping; // the one of the scene

        // for the images of the nodes that read the depth of the scene
        this.depth_material = new THREE.MeshBasicNodeMaterial({ colorWrite: false, side: THREE.DoubleSide });
        this.depth_line_material = new THREE.LineBasicNodeMaterial({ colorWrite: false });
        this.screen = new THREE.Mesh(this.node_plane, this.plain_material);
        this.screen.visible = false;
        this.screen.renderOrder = 2;
        this.scene.add(this.screen);

        this.post = new PostProcess(renderer, this.scene, this.camera, (shader) => this.getTextures(shader));
        this.resize(width, height);
    }

    setTexture(name, source, cube) {
        ++this.version;
        for (const color of [true, false]) {
            this.textures[`${name} ${color}`]?.dispose();
            delete this.textures[`${name} ${color}`];
        }
        delete this.sources[name];
        if (source instanceof ArrayBuffer) console.warn(`${name}: .dds images only work with ez-render`);
        else if (source) this.sources[name] = { image: source, cube: !!cube };
        if (name === this.environment) this.updateEnvironment();
        if (this.getShader()?.samplers.some((sampler) => this.getName(sampler.name) === name)) this.resetMaterial();
        if (this.post.shaders.some(({ samplers }) => samplers.some((sampler) => this.getName(sampler.name) === name))) this.post.reset();
    }

    getTextureNames() {
        return Object.keys(this.sources);
    }

    getShader() {
        return this.next ? this.next.shader : this.shader;
    }

    getName(name) {
        return name === 'cube_default' ? this.environment : name;
    }

    // undefined while it is loading, the material has something to use in the meantime
    getTexture(name, cube, color) {
        name = this.getName(name);
        const source = this.sources[name];
        if (!source || source.cube !== !!cube) return undefined;
        const key = `${name} ${!!color}`;
        if (!this.textures[key]) {
            const texture = cube ? new THREE.CubeTexture(getMirroredFaces(source.image)) : new THREE.Texture(source.image);
            if (!cube) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
            texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            texture.needsUpdate = true;
            this.textures[key] = texture;
        }
        return this.textures[key];
    }

    setEnvironment(name, hdr_url = null) {
        this.environment = name;
        this.hdr_url = hdr_url;
        this.hdr_texture = null; // the cubemap is seen while it is loading
        this.updateEnvironment();
        this.environment_result = hdr_url && this.loadHdr(hdr_url).then((texture) => {
            if (this.hdr_url !== hdr_url) return; // there is another one now
            this.hdr_texture = texture;
            this.updateEnvironment();
        });
        if (this.getShader()?.samplers.some((sampler) => sampler.name === 'cube_default')) this.resetMaterial();
        if (this.post.shaders.some(({ samplers }) => samplers.some(({ name }) => name === 'cube_default'))) this.post.reset();
    }

    // null if it can't be read, and the cubemap stays
    loadHdr(url) {
        return this.hdrs[url] ??= import('three/addons/loaders/HDRLoader.js').then(({ HDRLoader }) => new HDRLoader().loadAsync(url)).then((texture) => {
            texture.mapping = THREE.EquirectangularReflectionMapping;
            return texture;
        }).catch((error) => {
            console.warn(`${url} could not be loaded`, error);
            delete this.hdrs[url];
            return null;
        });
    }

    async reset() {
        this.post.dispose();
        await super.reset();
        for (const loading of Object.values(this.hdrs)) (await loading)?.dispose();
        this.hdrs = {};
    }

    dispose() {
        this.post.dispose();
        super.dispose();
    }

    updateEnvironment() {
        ++this.version;
        this.environment_texture = this.hdr_texture || this.getTexture('cube_default', true, true) || null;
        if (this.shows_environment) this.scene.environment = this.environment_texture; // what is compiled before the next frame needs it
    }

    getTextures(shader) {
        return Object.fromEntries(shader.samplers.map(({ uniform, name, cube, color }) => [uniform, this.getTexture(name, cube, color)]));
    }

    createMaterial(shader) {
        return target.createMaterial(shader, THREE, TSL, this.getTextures(shader));
    }

    setPostProcess(shaders) {
        ++this.version;
        return this.post.set(shaders);
    }

    getShaders(view) {
        return [...super.getShaders(view), ...(this.post.is_active && view.show_postprocess ? this.post.shaders : [])];
    }

    async createPreview(shader) {
        if (shader.shape !== 'image') return super.createPreview(shader);
        try {
            return this.post.createPreview(shader);
        } catch { // the graph has the same error
            return null;
        }
    }

    disposePreview(material) {
        if (material.render) material.dispose();
        else super.disposePreview(material);
    }

    // The errors of WebGPU are written in the console
    async compileMesh(mesh, camera, scene) {
        // Two materials with the same code share the program. If another one is already compiling it, three.js does not wait for it,
        // and it does not draw what is not ready: so the ones that started before have to end too.
        const before = [...this.compiling_meshes];
        // The skybox would be compiled too. If it changes before that ends three.js deletes its program, and waits for it forever.
        const { background } = scene;
        scene.background = null;
        const compiling = this.renderer.compileAsync(mesh, camera, scene);
        scene.background = background;
        this.compiling_meshes.add(compiling);
        try {
            await compiling;
        } finally {
            this.compiling_meshes.delete(compiling);
        }
        await Promise.allSettled(before);
        return null;
    }

    // three.js keeps asking if the programs that it is compiling are ready, and without them it throws an error
    async disposeRenderer() {
        while (this.compiling_meshes.size) await Promise.allSettled([...this.compiling_meshes]);
        super.disposeRenderer();
    }

    // As the exported material reads them
    getCubeFaces(image) {
        return getMirroredFaces(image);
    }

    writeStage(shader, view, options) {
        const light_dir = EZShaderLib.getGlobalValue(shader.globals.light_dir);
        const color = EZShaderLib.getGlobalValue(shader.globals.light_color).slice(0, 3).map((value) => Math.round(value * 10000) / 10000);
        const { intensity, rotation, tone_mapping } = view.environment;
        return this.writeStageModule({
            shader, view,
            three: 'three/webgpu',
            tone_mapping: TONE_MAPPINGS[tone_mapping],
            renderer: ['const renderer = new THREE.WebGPURenderer(options); // it uses WebGL 2 if there is no WebGPU', 'await renderer.init();'],
            lights: [
                `const light = new THREE.DirectionalLight(new THREE.Color().setRGB(${color.join(', ')}, THREE.SRGBColorSpace), Math.PI);`,
                `light.position.set(${light_dir.join(', ')}).add(new THREE.Vector3(...view.mesh));`,
                'light.target.position.set(...view.mesh);',
                `group.add(light, light.target, new THREE.AmbientLight(0xffffff, ${AMBIENT.toFixed(4)}));`,
            ],
            imports: options.is_hdr ? ["import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';"] : [],
            environment: options.has_environment ? [
                ...(options.is_hdr ? [
                    'const environment = await new HDRLoader().loadAsync(environment_urls[0]);',
                    'environment.mapping = THREE.EquirectangularReflectionMapping;',
                ] : ['const environment = await new THREE.CubeTextureLoader().loadAsync(environment_urls);']),
                'scene.environment = environment;',
                ...(intensity !== 1 ? [`scene.environmentIntensity = ${round(intensity)};`] : []),
                ...(rotation ? [`scene.environmentRotation.y = ${round(rotation)};`] : []),
                ...(view.show_skybox ? [
                    'scene.background = environment;',
                    ...(intensity !== 1 ? [`scene.backgroundIntensity = ${round(intensity)};`] : []),
                    ...(rotation ? [`scene.backgroundRotation.y = ${round(rotation)};`] : []),
                ] : []),
            ] : null,
            mesh_url: options.mesh_url,
        });
    }

    writePipeline(effects) {
        const samples = effects.some(({ shader }) => shader.reads_depth) ? ', { samples: 0 }' : '';
        const loaded = effects.map(({ file, urls_name }) => (file.load ? `{ textures: await ${file.load}(${urls_name}), ` : '{ '));
        const urls = effects.filter(({ file }) => file.load).map(({ urls_name }) => urls_name);
        const maps_tones = effects.some(({ shader }) => shader.maps_tones);
        return `// The post-processes of the scene, in the order that they are drawn: each one changes the image that the one before it gives.
import * as THREE from 'three/webgpu';
import { pass${maps_tones ? ', renderOutput' : ''} } from 'three/tsl';
${effects.map(({ file, path }) => `import { ${[file.create, file.load].filter(Boolean).join(', ')} } from './${path}';\n`).join('')}${urls.length ? `import { ${urls.join(', ')} } from './textures.js';\n` : ''}
export async function createPipeline(renderer, scene, camera) {
    const scenePass = pass(scene, camera${samples});
    const effects = [];
    let color = scenePass;
${effects.map(({ file }, i) => `    effects.push(color = ${file.create}(scenePass, camera, ${loaded[i]}color }));\n`).join('')}    const pipeline = new THREE.RenderPipeline(renderer, color);
${maps_tones ? `    pipeline.outputColorTransform = false; // an effect has its own tone mapping, and the one of the renderer would be added to it
    pipeline.outputNode = renderOutput(color, THREE.NoToneMapping, renderer.outputColorSpace);
` : ''}    return Object.assign(pipeline, { scenePass, effects });
}
`;
    }

    // three.js gives the time to the node materials
    writeUpdate() {
        return [];
    }

    async createGlb(shader, view, options) {
        const { createGlb } = await import('./three-glb.js');
        await Promise.all(this.loading_meshes);
        const geometry = this.geometries[view.mesh];
        if (!geometry) throw new Error('The mesh could not be loaded');
        const material = this.createMaterial(shader);
        this.updateGlobals(material, shader);
        try {
            return await createGlb({ renderer: this.renderer, camera: this.camera, position: this.main.position, geometry, material, shader,
                settings: this.settings, ...options });
        } finally {
            material.dispose();
        }
    }

    drawPreview(material, shader, side) {
        if (shader.shape === 'image') return this.drawImagePreview(material, shader, side);
        this.updateGlobals(material, shader);
        if (shader.shape === 'scene' || shader.shape === 'screen') return this.drawScenePreview(material, shader.shape, side);
        if (shader.shape !== 'material') return super.drawPreview(material, shader, side);
        this.renderer.toneMapping = this.tone_mapping;
        try {
            return super.drawPreview(material, shader, side);
        } finally {
            this.renderer.toneMapping = THREE.NoToneMapping;
        }
    }

    getNodeScene({ shape }) {
        if (shape !== 'material') return this.node_scene;
        const { lit_scene: lit, scene } = this;
        lit.light.position.copy(this.light.position);
        lit.light.color.copy(this.light.color);
        lit.light.intensity = this.light.intensity;
        lit.ambient.intensity = this.ambient.intensity;
        lit.environment = scene.environment;
        lit.environmentIntensity = scene.environmentIntensity;
        lit.environmentRotation.copy(scene.environmentRotation);
        return lit;
    }

    getLightState() {
        const { scene, light, ambient } = this;
        return [scene.environment?.uuid, scene.environmentIntensity, scene.environmentRotation.y, light.intensity, light.color.getHex(), ...light.position,
            ambient.intensity, this.tone_mapping].join();
    }

    // The middle of the scene after a part of the post-process, in the whole canvas
    drawImagePreview(preview, shader, side) {
        const area = this.getSquare(side);
        if (!area) return null;
        this.updateUniforms(); // the material can be new, without its values
        preview.render((effect) => this.updateGlobals(effect, shader));
        return area;
    }

    getSquare(side) {
        const { width, height } = this.canvas;
        const square = Math.min(width, height);
        if (square < 16) return null;
        return { canvas: this.canvas, x: Math.floor((width - square) / 2), y: Math.floor((height - square) / 2), side: square,
            size: Math.min(square, Math.round(side * this.renderer.getPixelRatio())) };
    }

    // What has to be drawn again when it changes: the camera, the meshes, and what gives them their color
    getSceneState() {
        const { width, height } = this.canvas;
        return [width, height, this.main.geometry.uuid, this.main.visible, this.grid.visible, this.pool.visible, ...this.camera.matrixWorld.elements,
            this.main.material.uuid, this.shader?.values, this.scene.background?.uuid, this.scene.environment?.uuid, this.scene.environmentIntensity,
            this.scene.environmentRotation.y, this.light.intensity, this.light.color.getHex(), ...this.light.position].join();
    }

    // The value with the depth of the real scene, seen by its camera. Everything else is drawn without color, only for its depth.
    // The whole canvas is used, because the depth is read by the position in the screen, and the middle of it is the image.
    drawScenePreview(material, shape, side) {
        const area = this.getSquare(side);
        if (!area) return null;
        const is_screen = shape === 'screen';
        const { background } = this.scene;
        const changed = [];
        this.scene.traverse((object) => {
            if (!object.material || object === this.main || object === this.screen) return;
            changed.push([object, object.material]);
            object.material = object.isLine ? this.depth_line_material : this.depth_material;
        });
        const mesh = is_screen ? this.screen : this.main;
        const previous = mesh.material;
        const { visible } = this.main;
        mesh.material = material;
        this.main.visible = visible && !is_screen;
        this.screen.visible = is_screen;
        this.scene.background = null;
        if (is_screen) { // in front of the camera, a bit larger than what it sees
            const distance = this.camera.near * 2;
            const size = 2 * distance * Math.tan(this.camera.fov * Math.PI / 360);
            this.screen.quaternion.copy(this.camera.quaternion);
            this.screen.position.set(0, 0, -distance).applyQuaternion(this.camera.quaternion).add(this.camera.position);
            this.screen.scale.set(size * Math.max(1, this.camera.aspect), size * Math.max(1, this.camera.aspect), 1);
        }
        try {
            this.renderer.render(this.scene, this.camera);
        } finally {
            this.scene.background = background;
            this.screen.visible = false;
            this.main.visible = visible;
            mesh.material = previous;
            for (const [object, own] of changed) object.material = own;
        }
        return area;
    }

    updateGlobals(material, { globals, values }) {
        material.live_values?.forEach((uniform, i) => { uniform.value = values[i]; });
        const uniforms = material.uniforms || {};
        for (const global of Object.values(globals)) {
            const uniform = uniforms[global.name];
            if (!uniform) continue;
            const value = EZShaderLib.getGlobalValue(global);
            if (Array.isArray(value)) uniform.value.fromArray(global.is_color ? EZShaderLib.toLinear(value) : value);
            else uniform.value = value;
        }
    }

    updateUniforms() {
        if (!this.shader) return;
        const { globals } = this.shader;
        this.updateGlobals(this.main.material, this.shader);
        const [x, y, z] = EZShaderLib.getGlobalValue(globals.light_dir);
        this.light.position.set(x, y, z).add(this.main.position);
        this.light.color.setRGB(...EZShaderLib.getGlobalValue(globals.light_color).slice(0, 3), THREE.SRGBColorSpace);
    }

    render(view) {
        this.tick();
        this.updateUniforms();
        this.updateView(view, target);
        // without changing the lights of the scene: with others the materials would be compiled again
        this.light.intensity = view.show_light ? LIGHT : 0;
        this.ambient.intensity = view.show_light ? AMBIENT : 0;
        this.shows_environment = view.show_environment;
        this.scene.environment = view.show_environment ? this.environment_texture : null;
        this.scene.background = view.show_skybox ? this.environment_texture : null;
        const { intensity, rotation, tone_mapping } = view.environment;
        this.scene.environmentIntensity = this.scene.backgroundIntensity = intensity;
        this.scene.environmentRotation.y = this.scene.backgroundRotation.y = rotation;
        // only here: the images of the nodes and the textures of the .glb are values
        this.renderer.toneMapping = this.tone_mapping = THREE[TONE_MAPPINGS[tone_mapping]] ?? THREE.NoToneMapping;
        if (this.post.is_active && view.show_postprocess) {
            // three.js draws the scene of a post-process once in each frame of the page. Without this, a second image in the same frame,
            // like the one of a capture, has the previous camera, material and sky. It has no public way to say it.
            this.renderer._nodes.nodeFrame.update();
            this.post.render((effect, shader) => this.updateGlobals(effect, shader));
        } else this.renderer.render(this.scene, this.camera);
        this.renderer.toneMapping = THREE.NoToneMapping;
    }
}
