/**
 * A mesh with its node material as a .glb, that any 3D program can open. These files do not have shaders, only images and numbers:
 * so each input of the material is drawn in an image, with the texture coordinates of the mesh, and a material of glTF uses them.
 */
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const PADDING = 8; // pixels around each part of the mesh, or the background would be seen in its borders
const { float, vec3, vec4 } = TSL;

const rgb = (node) => vec4(node, 1);
const grey = (node) => vec4(vec3(node), 1);
const alpha = (node) => vec4(1, 1, 1, node);
const direction = (node) => { // its direction in red and green, and its length in blue
    const length = TSL.length(node);
    return vec4(node.div(TSL.max(length, 0.0001)).mul(0.5).add(0.5), length, 1);
};

/**
 * The inputs of the material
 *
 *   node     property of the node material
 *   map      property of the material of glTF with its image
 *   factor   the one that is multiplied by the image. It is the value without the node
 *   write    puts the value in the channel that glTF reads
 *   is_color if the image is in sRGB
 *   min      of the value, 0 if it is not there
 */
const inputs = [
    { node: 'emissiveNode', map: 'emissiveMap', factor: 'emissive', write: rgb, is_color: true },
    { node: 'roughnessNode', map: 'roughnessMap', factor: 'roughness', write: grey },
    { node: 'metalnessNode', map: 'metalnessMap', factor: 'metalness', write: grey },
    { node: 'aoNode', map: 'aoMap', factor: 'aoMapIntensity', write: grey },
    { node: 'specularIntensityNode', map: 'specularIntensityMap', factor: 'specularIntensity', write: alpha },
    { node: 'clearcoatNode', map: 'clearcoatMap', factor: 'clearcoat', write: grey },
    { node: 'clearcoatRoughnessNode', map: 'clearcoatRoughnessMap', factor: 'clearcoatRoughness', write: grey },
    { node: 'sheenNode', map: 'sheenColorMap', factor: 'sheenColor', write: rgb, is_color: true },
    { node: 'sheenRoughnessNode', map: 'sheenRoughnessMap', factor: 'sheenRoughness', write: alpha },
    { node: 'iridescenceNode', map: 'iridescenceMap', factor: 'iridescence', write: grey },
    { node: 'transmissionNode', map: 'transmissionMap', factor: 'transmission', write: grey },
    { node: 'thicknessNode', map: 'thicknessMap', factor: 'thickness', write: grey },
    { node: 'anisotropyNode', map: 'anisotropyMap', factor: 'anisotropy', write: direction, min: -1 },
];
const copied = ['ior', 'sheen', 'envMapIntensity'];

// What the graph can use that an image can't have, by the names of three/tsl in its code
const losses = [
    { names: ['time', 'deltaTime'], note: 'It does not move, it is as it was when it was exported' },
    { names: ['cameraPosition', 'positionView', 'getScreenPosition'], note: 'What changes with the point of view is fixed, as it is seen now' },
    { names: ['instanceIndex'], note: 'There is only one copy of the mesh' },
];

// The triangles one by one, all of them counterclockwise in the image: the ones that are mirrored there would be seen from behind
function unwrap(geometry) {
    const result = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const { uv } = result.attributes;
    let area = 0; // of all the triangles, 1 is the whole image
    let is_outside = false;
    for (let i = 0; i < uv.count; i += 3) {
        const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap((corner) => [uv.getX(i + corner), uv.getY(i + corner)]);
        const signed = ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
        area += Math.abs(signed);
        is_outside ||= [ax, ay, bx, by, cx, cy].some((value) => value < -0.001 || value > 1.001);
        if (signed >= 0) continue;
        for (const attribute of Object.values(result.attributes)) {
            for (let j = 0; j < attribute.itemSize; ++j) {
                const value = attribute.getComponent(i + 1, j);
                attribute.setComponent(i + 1, j, attribute.getComponent(i + 2, j));
                attribute.setComponent(i + 2, j, value);
            }
        }
    }
    return { geometry: result, area, is_outside };
}

// Draws values in the texture coordinates of a mesh
class Baker {
    constructor({ renderer, camera, position }, geometry, size) {
        this.renderer = renderer;
        this.camera = camera;
        this.size = size;
        this.target = new THREE.RenderTarget(size, size, { depthBuffer: false });
        this.scene = new THREE.Scene();
        this.mesh = new THREE.Mesh(geometry);
        this.mesh.position.copy(position);
        this.mesh.frustumCulled = false;
        this.scene.add(this.mesh);
    }

    // The pixels, with the first row at v = 0
    async draw(node) {
        const { renderer, size } = this;
        const material = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending });
        material.vertexNode = vec4(TSL.uv().mul(2).sub(1), 0, 1);
        material.fragmentNode = node;
        this.mesh.material = material;
        // the preview is drawn with the same renderer, so nothing can wait until it is as it was
        const color = renderer.getClearColor(new THREE.Color()).clone();
        const opacity = renderer.getClearAlpha();
        const target = renderer.getRenderTarget();
        try {
            renderer.setRenderTarget(this.target);
            renderer.setClearColor(0x000000, 0);
            renderer.render(this.scene, this.camera);
        } finally {
            renderer.setRenderTarget(target);
            renderer.setClearColor(color, opacity);
        }
        const pixels = new Uint8ClampedArray(await renderer.readRenderTargetPixelsAsync(this.target, 0, 0, size, size));
        material.dispose();
        if (renderer.coordinateSystem === THREE.WebGPUCoordinateSystem) { // it reads them from the top
            const row = size * 4;
            for (let y = 0; y < size >> 1; ++y) {
                const top = pixels.slice(y * row, (y + 1) * row);
                pixels.copyWithin(y * row, (size - 1 - y) * row, (size - y) * row);
                pixels.set(top, (size - 1 - y) * row);
            }
        }
        return pixels;
    }

    // Finds where the mesh is, and for the pixels around it the one that they copy
    async prepare() {
        const { size } = this;
        const pixels = await this.draw(vec4(1));
        const sources = new Int32Array(size * size).fill(-1);
        let border = [];
        for (let i = 0; i < sources.length; ++i) if (pixels[i * 4 + 3]) border.push(sources[i] = i);
        this.coverage = border.length / sources.length;
        for (let step = 0; step < PADDING; ++step) {
            const next = [];
            for (const i of border) {
                const x = i % size;
                for (const j of [x > 0 ? i - 1 : -1, x < size - 1 ? i + 1 : -1, i - size, i + size]) {
                    if (j < 0 || j >= sources.length || sources[j] !== -1) continue;
                    sources[j] = sources[i];
                    next.push(j);
                }
            }
            border = next;
        }
        this.sources = sources;
    }

    async bake(node, is_color) {
        const { size, sources } = this;
        const from = new Uint32Array((await this.draw(node)).buffer);
        const image = new ImageData(size, size);
        const to = new Uint32Array(image.data.buffer);
        sources.forEach((source, i) => { if (source !== -1) to[i] = from[source]; });
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        canvas.getContext('2d').putImageData(image, 0, 0);
        const texture = new THREE.CanvasTexture(canvas);
        texture.flipY = false; // glTF starts at the top
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.colorSpace = is_color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        return texture;
    }

    dispose() {
        this.target.dispose();
        this.mesh.geometry.dispose();
    }
}

// The normal, from the space of the camera to the one of the surface. In the image the derivatives are the directions of u and v
function getTangentNormal(node) {
    const normal = TSL.transformDirection(node, TSL.cameraWorldMatrix);
    const tangent = TSL.normalize(TSL.dFdx(TSL.positionWorld));
    const bitangent = TSL.normalize(TSL.dFdy(TSL.positionWorld));
    const local = vec3(TSL.dot(normal, tangent), TSL.dot(normal, bitangent), TSL.dot(normal, TSL.normalWorldGeometry));
    return rgb(TSL.normalize(local).mul(0.5).add(0.5));
}

async function createMaterial(baker, source, reads_behind, notes) {
    const is_physical = source.isMeshPhysicalNodeMaterial;
    const is_standard = source.isMeshStandardNodeMaterial;
    const is_basic = source.isMeshBasicNodeMaterial;
    const result = is_basic ? new THREE.MeshBasicMaterial() : is_physical ? new THREE.MeshPhysicalMaterial() : new THREE.MeshStandardMaterial();
    if (!is_basic && !is_standard) {
        notes.push('The kind of material is not in this format, so it is a Standard one and the light is different');
        result.metalness = 0;
        result.roughness = 1;
    }
    for (const name of copied) if (typeof source[name] === 'number' && name in result) result[name] = source[name];

    const nodes = Object.fromEntries(inputs.map(({ node }) => [node, source[node]]));
    if (reads_behind) { // the refraction is in the emission, see three_nodes.js of ez-node-shaderlib
        nodes.emissiveNode = null;
        result.transmission = 1;
        result.roughness = source.roughness;
        notes.push('The refraction is the one of the program that opens it');
    }
    if (source.isMeshPhongNodeMaterial) { // how wide its highlight is
        const shininess = source.shininessNode || float(source.shininess);
        nodes.roughnessNode = TSL.sqrt(float(2).div(TSL.max(shininess, 0).add(2)));
    }

    // the color has the opacity in its image
    const { colorNode, opacityNode, maskNode } = source;
    if (colorNode || opacityNode || maskNode) {
        let opacity = opacityNode ? float(opacityNode) : float(1);
        if (maskNode) opacity = opacity.mul(TSL.select(maskNode, 1, 0));
        result.map = await baker.bake(vec4(TSL.sRGBTransferOETF(colorNode ? vec3(colorNode) : vec3(1)), opacity), true);
        result.alphaTest = maskNode ? 0.5 : 0;
    }
    if (source.normalNode && 'normalMap' in result) result.normalMap = await baker.bake(getTangentNormal(source.normalNode), false);
    for (const { node, map, factor, write, is_color, min = 0 } of inputs) {
        if (!(map in result)) continue;
        if (!nodes[node]) {
            if (typeof source[factor] === 'number') result[factor] = source[factor];
            continue;
        }
        result[map] = await baker.bake(write(is_color ? TSL.sRGBTransferOETF(vec3(nodes[node])) : TSL.clamp(nodes[node], min, 1)), is_color);
        if (result[factor].isColor) result[factor].set(0xffffff);
        else result[factor] = 1;
    }
    if (source.iorNode) notes.push(`The refraction index is not in an image, it is ${result.ior}`);
    return result;
}

function toBlob(canvas) {
    return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('An image could not be written'))));
}

/**
 * @param {Object} source renderer, camera, position (where the mesh is in the preview), geometry, material, shader (the output of the
 *                        graph), settings (the flags of the material) and size (pixels of the side of the images)
 * @return {Promise<Object>} blob, images: [{name, blob}], the ones that are inside, and notes: what is not the same
 */
export async function createGlb(source) {
    const { geometry, material, shader, settings, size } = source;
    const uses = (...names) => names.some((name) => shader.imports.includes(name));
    if (!geometry.attributes.uv) throw new Error('The mesh does not have texture coordinates');
    if (uses('viewportDepthTexture')) throw new Error('SceneDepth reads what is behind the mesh, and a .glb can not do it');

    const notes = losses.filter(({ names }) => uses(...names)).map(({ note }) => note);
    if (material.positionNode) notes.push('The vertices are not moved');
    const { geometry: flat, area, is_outside } = unwrap(geometry);
    const baker = new Baker(source, flat, size);
    const textures = [];
    try {
        await baker.prepare();
        if (is_outside) notes.push('Some texture coordinates of the mesh are out of the image, so those parts can be wrong');
        else if (area > baker.coverage * 1.05) notes.push('Some parts of the mesh have the same place in the image, so they are all the same');

        const result = await createMaterial(baker, material, uses('viewportOpaqueMipTexture'), notes);
        textures.push(...Object.entries(result).filter(([, value]) => value?.isTexture));
        result.transparent = settings.transparent;
        result.side = settings.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide;
        if (settings.side === THREE.BackSide) notes.push('The faces are not turned around');
        if (settings.transparent && settings.blending !== THREE.NormalBlending) notes.push('The blending is the normal one');
        const mesh = new THREE.Mesh(geometry, result);
        mesh.name = 'mesh';
        const data = await new GLTFExporter().parseAsync(mesh, { binary: true });
        return {
            blob: new Blob([data], { type: 'model/gltf-binary' }),
            images: await Promise.all(textures.map(async ([name, { image }]) => ({ name, blob: await toBlob(image) }))),
            notes,
        };
    } finally {
        for (const [, texture] of textures) texture.dispose();
        baker.dispose();
    }
}
