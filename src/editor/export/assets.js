// The files of a format that are not code: the images and the mesh. The code has an expression with the address of each one.
const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/bmp': 'bmp', 'image/svg+xml': 'svg', 'image/avif': 'avif' };
const faces = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];

// The names of the images can have anything, they can come from the graph of someone else
export const clean = (name) => name.replace(/[^\w-]+/g, '_').slice(0, 60) || 'image';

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

export class Assets {
    files = []; // {path, blob}
    missing = []; // names of the images that could not be read
    #images = new Map(); // by name, a cubemap can be the environment and also in the material
    #names = new Set(); // the ones that are used, two can be the same one for the disk

    // is_inline puts them inside of the code, without files
    constructor({ renderer, textures }, is_inline) {
        this.renderer = renderer;
        this.textures = textures;
        this.is_inline = is_inline;
    }

    // Returns an expression of javascript with its address. Vite also understands it
    async add(path, blob) {
        if (this.is_inline) return JSON.stringify(await toDataUrl(blob));
        this.files.push({ path, blob });
        return `new URL('./${path}', import.meta.url).href`;
    }

    // The expressions for an image: one, or six if it is a cubemap. null if it could not be read
    async addImage(name, is_cube) {
        const key = name === 'cube_default' ? this.textures.environment : name;
        if (!this.#images.has(key)) {
            const file = await this.textures.getFile(key);
            const is_valid = file && file.cube === !!is_cube;
            if (!is_valid) this.missing.push(key);
            this.#images.set(key, is_valid ? await this.#addFile(file) : null);
        }
        return this.#images.get(key);
    }

    // The .hdr of the environment, or null if there is none or it could not be read
    async addHdr() {
        const { environment, environment_hdr: url } = this.textures;
        if (!url) return null;
        const blob = await fetch(url).then((response) => response.ok ? response.blob() : null, () => null);
        return blob && [await this.add(`textures/${this.#getName(environment)}.hdr`, blob)];
    }

    #getName(name) {
        const base = clean(name);
        let result = base;
        for (let i = 2; this.#names.has(result.toLowerCase()); ++i) result = `${base}_${i}`;
        this.#names.add(result.toLowerCase());
        return result;
    }

    async #addFile({ name, image, blob, cube }) {
        const path = `textures/${this.#getName(name)}`;
        if (!cube) return [await this.add(`${path}.${extensions[blob.type] || 'png'}`, blob)];
        const urls = [];
        for (const [i, canvas] of this.renderer.getCubeFaces(image).entries()) urls.push(await this.add(`${path}/${faces[i]}.jpg`, await toBlob(canvas)));
        return urls;
    }
}
