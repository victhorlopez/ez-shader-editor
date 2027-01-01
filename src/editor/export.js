/**
 * The files that Export gives: the one of the target, and what the person wants with it. The code that depends on the engine is
 * written by its renderer, see renderers.js.
 */
import { zip } from './zip.js';

/**
 * What can be chosen, apart from the scope, that is 'material' or 'scene'
 *
 *   scope       only for that one
 *   is_on       at the start
 *   excludes    the ones that do nothing with it
 */
export const choices = [
    { id: 'images', label: 'Images', help: 'The textures of the material', is_on: true },
    { id: 'environment', label: 'Environment', help: 'The cubemap, for the reflections and the background', scope: 'scene', is_on: true },
    { id: 'controls', label: 'Mouse controls', help: 'Turn around the mesh and zoom', scope: 'scene', is_on: true },
    { id: 'vite', label: 'npm project', help: 'With Vite: npm install, npm run dev', scope: 'scene' },
    { id: 'graph', label: 'Graph', help: 'To open it again in the editor' },
    { id: 'single', label: 'All in one file', help: 'With the images inside of the code', excludes: ['vite', 'graph'] },
];

const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/bmp': 'bmp', 'image/svg+xml': 'svg', 'image/avif': 'avif' };
const faces = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];

// The names of the images can have anything, they can come from the graph of someone else
const clean = (name) => name.replace(/[^\w-]+/g, '_').slice(0, 60) || 'image';

function toDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
}

function toBlob(canvas) {
    return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('An image could not be written')), 'image/jpeg', 0.95));
}

// The images and the mesh. They are files, or they are inside of the code
class Assets {
    files = []; // {path, blob}
    missing = []; // names of the images that could not be read
    #images = new Map(); // by name, a cubemap can be the environment and also in the material

    constructor({ renderer, textures }, is_single) {
        this.renderer = renderer;
        this.textures = textures;
        this.is_single = is_single;
    }

    // Returns an expression of javascript with its address. Vite also understands it
    async add(path, blob) {
        if (this.is_single) return JSON.stringify(await toDataUrl(blob));
        this.files.push({ path, blob });
        return `new URL('./${path}', import.meta.url).href`;
    }

    // The expression for an image, an array of six if it is a cubemap. null if it could not be read
    async addImage(name, is_cube) {
        const key = name === 'cube_default' ? this.textures.environment : name;
        if (!this.#images.has(key)) {
            const file = await this.textures.getFile(key);
            const is_valid = file && file.cube === !!is_cube;
            if (!is_valid) this.missing.push(key);
            this.#images.set(key, is_valid ? await this.#write(file) : null);
        }
        return this.#images.get(key);
    }

    async #write({ name, image, blob, cube }) {
        const base = `textures/${clean(name)}`;
        let path = base;
        // two names can be the same one for the disk
        for (let i = 2; this.files.some((file) => file.path.toLowerCase().startsWith(`${path.toLowerCase()}.`) || file.path.toLowerCase().startsWith(`${path.toLowerCase()}/`)); ++i) path = `${base}_${i}`;
        if (!cube) return this.add(`${path}.${extensions[blob.type] || 'png'}`, blob);
        const urls = [];
        for (const [i, canvas] of this.renderer.getCubeFaces(image).entries()) urls.push(await this.add(`${path}/${faces[i]}.jpg`, await toBlob(canvas)));
        return `[\n${urls.map((url) => `        ${url},\n`).join('')}    ]`;
    }
}

// The addresses of the images, by uniform. Returns null if there are none
async function writeTextures({ shader, renderer }, assets, has_images, has_environment) {
    if (!shader.samplers.length && !has_environment) return null;
    const lines = [];
    for (const { uniform, name, cube } of shader.samplers) {
        const url = has_images ? await assets.addImage(name, cube) : null;
        lines.push(url ? `    ${uniform}: ${url},\n` : `    // ${uniform}: ${cube ? '[px, nx, py, ny, pz, nz]' : "'...'"}, // ${clean(name)}, it is not included\n`);
    }
    const environment = has_environment ? await assets.addImage('cube_default', true) : null;
    return {
        has_environment: !!environment,
        text: `${shader.samplers.length && renderer.texture_loader ? `${renderer.texture_loader}\n` : ''}${
            shader.samplers.length ? `// The images of the material, for loadTextures\nexport const urls = {\n${lines.join('')}};\n` : ''}${
            environment ? `${shader.samplers.length ? '\n' : ''}export const environment_urls = ${environment.replace(/\n {4}/g, '\n')};\n` : ''}`,
    };
}

// Several modules in only one. The last one is in a block, so its names are not the ones of the others
function join(modules, is_script) {
    const imports = new Set();
    const codes = modules.map((text) => text.replace(/^import .* from '(.+)';\n/gm, (line, from) => {
        if (!from.startsWith('.')) imports.add(line);
        return '';
    }).trim());
    if (is_script) {
        codes.forEach((code, i) => { codes[i] = code.replace(/^export (?=const |function |async )/gm, ''); });
        codes.push(`{\n${codes.pop()}\n}`);
    }
    return `${[...imports].join('')}\n${codes.join('\n\n')}\n`;
}

/**
 * @param {Object} source {shader, file, renderer, textures, view, content}. file is what exportFile of the target returns
 * @param {Object} options scope, and the ids of `choices` that are on
 * @return {Promise<Object>} files: [{path, text or blob}], the first one is the one to look at, and missing: names of images
 */
export async function createExport(source, options) {
    const { shader, file, renderer, view, content } = source;
    const material = { path: file.name, text: file.content };
    const is_single = !!options.single;
    const graph = options.graph && !is_single ? [{ path: 'graph.json', text: JSON.stringify(content, null, 2) }] : [];
    if (!renderer.writeScene) return { files: [material, ...graph], missing: [] };

    const assets = new Assets(source, is_single);
    if (options.scope !== 'scene') {
        const textures = options.images && shader.samplers.length ? await writeTextures(source, assets, true, false) : null;
        if (is_single) return { files: [textures ? { ...material, text: join([material.text, textures.text]) } : material], missing: assets.missing };
        return { files: [material, ...(textures ? [{ path: 'textures.js', text: textures.text }] : []), ...graph, ...assets.files], missing: assets.missing };
    }

    const textures = await writeTextures(source, assets, options.images, options.environment);
    const mesh = await renderer.getMeshFile(view.mesh);
    const main = renderer.writeScene(shader, view, {
        material_file: material.path,
        url: mesh === null ? null : await assets.add('mesh.obj', new Blob([mesh], { type: 'text/plain' })),
        has_environment: !!textures?.has_environment,
        has_controls: !!options.controls,
    });
    if (is_single) {
        const script = join([material.text, ...(textures ? [textures.text] : []), main], true);
        return { files: [{ path: 'index.html', text: renderer.writePage({ script }) }], missing: assets.missing };
    }
    return {
        files: [
            { path: 'main.js', text: main },
            material,
            ...(textures ? [{ path: 'textures.js', text: textures.text }] : []),
            { path: 'index.html', text: renderer.writePage({ has_vite: !!options.vite }) },
            ...(options.vite ? [{ path: 'package.json', text: renderer.writePackage() }] : []),
            ...graph,
            ...assets.files,
        ],
        missing: assets.missing,
    };
}

// One file as it is, or a .zip with all of them: {name, blob}
export async function pack(files, name) {
    if (files.length > 1) return { name: `${name}.zip`, blob: await zip(files.map(({ path, text, blob }) => ({ path, blob: blob || new Blob([text]) }))) };
    const [{ path, text }] = files;
    return { name: path, blob: new Blob([text], { type: path.endsWith('.html') ? 'text/html' : 'text/javascript' }) };
}
