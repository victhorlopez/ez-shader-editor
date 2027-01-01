// The post-processes of the preview, one after another, with the pipeline of three.js. Each one reads what the one before it gives,
// and the first one the scene. What makes their nodes is the target, the same code that is exported.
import { EZShaderLib } from 'ez-node-shaderlib';
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { denoise } from 'three/addons/tsl/display/DenoiseNode.js';
import { dof } from 'three/addons/tsl/display/DepthOfFieldNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { gaussianBlur } from 'three/addons/tsl/display/GaussianBlurNode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { smaa } from 'three/addons/tsl/display/SMAANode.js';

const target = EZShaderLib.targets['three-nodes'];
const addons = { ao, bloom, denoise, dof, fxaa, gaussianBlur, smaa }; // the effects that the target can write

export class PostProcess {
    #renderer;
    #scene;
    #camera;
    #getTextures;
    #passes = {}; // of three.js: the scene as it is seen, and with its depth. They are made when they are needed
    #chain = null; // {pipeline, effects, images}
    shaders = [];

    // getTextures(shader) gives its images, by the name of the uniform
    constructor(renderer, scene, camera, getTextures) {
        this.#renderer = renderer;
        this.#scene = scene;
        this.#camera = camera;
        this.#getTextures = getTextures;
    }

    get is_active() {
        return !!this.#chain;
    }

    // A depth with several samples for each pixel can't be read in all the browsers, so what needs it has only one
    #getPass(shaders) {
        const has_depth = shaders.some(({ reads_depth }) => reads_depth);
        return this.#passes[has_depth] ??= TSL.pass(this.#scene, this.#camera, has_depth ? { samples: 0 } : undefined);
    }

    #create(shaders) {
        const scene_pass = this.#getPass(shaders);
        const images = []; // of what is between two effects
        const effects = [];
        let color = scene_pass;
        for (const shader of shaders) {
            if (effects.length) images.push(color = TSL.convertToTexture(color));
            color = target.createEffect(shader, THREE, TSL, this.#getTextures(shader), scene_pass, this.#camera, color, addons);
            effects.push(color);
        }
        const pipeline = new THREE.RenderPipeline(this.#renderer, color);
        if (shaders.some(({ maps_tones }) => maps_tones)) { // then the one of the scene is not used
            pipeline.outputColorTransform = false;
            pipeline.outputNode = TSL.renderOutput(color, THREE.NoToneMapping, this.#renderer.outputColorSpace);
        }
        return { pipeline, effects, images };
    }

    #dispose(chain) {
        chain?.pipeline.dispose();
        for (const node of [...(chain?.effects || []), ...(chain?.images || [])]) node.dispose();
    }

    // Returns null, or what is wrong, and then the scene is seen without any. With the same code only the numbers change
    set(shaders) {
        const getKey = (shaders) => JSON.stringify(shaders.map(({ material_code, samplers }) => [material_code, samplers]));
        const is_same = this.#chain && getKey(shaders) === getKey(this.shaders);
        this.shaders = shaders;
        return is_same ? null : this.reset();
    }

    // Something that is not in the shaders changed, like an image
    reset() {
        this.#dispose(this.#chain);
        this.#chain = null;
        if (!this.shaders.length) return null;
        try {
            this.#chain = this.#create(this.shaders);
            return null;
        } catch (error) {
            return error.message || String(error);
        }
    }

    // `update` gives the values of a shader to its effect. The tone mapping is the one that the renderer has now
    render(update) {
        this.#chain.effects.forEach((effect, i) => update(effect, this.shaders[i]));
        this.#chain.pipeline.render();
    }

    // For the image of a node, that is a post-process alone
    createPreview(shader) {
        const chain = this.#create([shader]);
        return {
            render: (update) => {
                update(chain.effects[0], shader);
                chain.pipeline.render();
            },
            dispose: () => this.#dispose(chain),
        };
    }

    dispose() {
        this.#dispose(this.#chain);
        this.#chain = null;
        this.shaders = [];
        for (const pass of Object.values(this.#passes)) pass.dispose();
        this.#passes = {};
    }
}
