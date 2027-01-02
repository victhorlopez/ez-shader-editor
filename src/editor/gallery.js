// The gallery where people share their graphs: nodeshaders.com. What it does is in the repository ez-gallery, in libs/. Its API is
// only downloaded when it is used.
import { getBackend } from '../../libs/ez-gallery/src/settings.js';
import { putImages, takeImages } from './share.js';

const SIZE = 512; // of the image of the card, that is a square
const MAX_IMAGE = 100000; // bytes, the backend does not accept more
const RETURN = 'ez-shader-editor.return';

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

// As small as it can be seen well. Safari gives a PNG when WebP is asked
async function compress(canvas) {
    for (const quality of [0.8, 0.6, 0.4]) {
        let blob = await toBlob(canvas, 'image/webp', quality);
        if (blob?.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', quality);
        if (blob && blob.size <= MAX_IMAGE) return blob;
    }
    throw new Error('The image could not be made');
}

export class Gallery {
    published = null; // {id, title}, until the person closes the message
    #backend = getBackend();
    #api = null;
    #document;
    #preview;
    #options;

    // options are the ones of files.js
    constructor(document, preview, options) {
        this.#document = document;
        this.#preview = preview;
        this.#options = options;
    }

    get is_available() {
        return !!this.#backend;
    }

    // The one of this computer has no GitHub or Google
    get is_local() {
        return !!this.#backend?.is_local;
    }

    // Promise of what api.js of ez-gallery has
    getApi() {
        this.#api ??= import('../../libs/ez-gallery/src/api.js').then(({ createApi }) => createApi(this.#backend));
        this.#api.catch(() => { this.#api = null; }); // it could not be downloaded, so it is tried again the next time
        return this.#api;
    }

    // ---- Sign in. It goes to another page, so the graph waits in this tab

    async signIn(provider, { address, keeps_graph }) {
        const api = await this.getApi();
        if (this.is_local) {
            await api.signInForTests('tester@example.com', 'only-for-tests');
            return;
        }
        if (keeps_graph) sessionStorage.setItem(RETURN, JSON.stringify(this.#document.getContent()));
        await api.signIn(provider, address);
    }

    // The graph that was waiting, or null. Only once
    takeReturned() {
        try {
            const text = sessionStorage.getItem(RETURN);
            sessionStorage.removeItem(RETURN);
            return JSON.parse(text);
        } catch {
            return null;
        }
    }

    // ---- Open

    // {content, missing}: what was published, and the names of the images that this editor does not have
    async read(id) {
        const api = await this.getApi();
        const content = await api.getGraph(id);
        const missing = putImages(content, this.#options.getImages());
        api.countView(id).catch(() => {}); // it is seen also without it
        return { content: { ...content, creation: id }, missing };
    }

    // ---- Publish

    // What is known before asking anything: {person, origin}. origin is the card of the material that this one comes from, or null
    async prepare() {
        const api = await this.getApi();
        const person = await api.getPerson();
        const { creation } = this.#document;
        const origin = person && creation ? await api.getCard(creation).catch((error) => {
            if (error.code === 'not_found') return null; // it was deleted, so this one is new
            throw error;
        }) : null;
        return { person, origin };
    }

    // The image of the card, as a Blob
    async capture() {
        await this.#options.settle();
        return compress(this.#preview.captureSquare(SIZE));
    }

    // {graph, missing, has_mesh}, see takeImages. With something missing it can't be published
    getGraph() {
        const { creation, ...graph } = JSON.parse(JSON.stringify(this.#document.getContent()));
        return { graph, ...takeImages(graph, this.#options.getImages()) };
    }

    // `card` is what publish of the API needs, without the graph. `source` is the card of the material of somebody else that it comes from:
    // the license can ask to name it, also in the code that is exported. Returns what finish needs
    async save(card, source) {
        const { graph } = this.getGraph();
        if (source) {
            const { properties } = graph.nodes.find(({ type }) => type === 'core/Output');
            const others = String(properties.based_on || '').split(/\s+/);
            properties.based_on = [...new Set([location.origin + this.getAddress(source.id), ...others])].join(' ').trim();
        }
        return (await this.getApi()).publish({ ...card, graph });
    }

    // It is seen after this. If it fails, it can be called again without publishing twice
    async finish(saved, image, title) {
        await (await this.getApi()).uploadImage(saved, image);
        this.#document.creation = saved.id; // what is published after this is another version
        this.published = { id: saved.id, title };
        this.#options.onChange();
    }

    getAddress(id) {
        return `/?creation=${encodeURIComponent(id)}`;
    }

    forgetPublished() {
        this.published = null;
        this.#options.onChange();
    }
}
