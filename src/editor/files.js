// Where the graphs come from and where they go: files, links, the last visit, and the copies of what an agent replaced.
import { loadGraphFile } from './assets.js';
import { Autosave } from './autosave.js';
import { Copies } from './copies.js';
import { addCredits } from './credits.js';
import { explain } from '../../libs/ez-gallery/src/messages.js';
import { createExport, describeFormats } from './export/index.js';
import { unpackModel } from './model.js';
import { hasOnlyPostProcess } from './postprocess.js';
import { readSaved, writeSaved } from './saved.js';
import { clearLink, createLink, pack, unpack } from './share.js';

const IMAGE_WIDTH = 280; // of the graphs that are saved in the browser

// lava_rock.json => Lava rock
function readTitle(file) {
    const name = file.replace(/\.json$/i, '').replaceAll('_', ' ').trim();
    return name.charAt(0).toUpperCase() + name.slice(1);
}

export class Files {
    missing_images = []; // names of the ones that were not in the link of the graph
    left_out = []; // names of the post-processes that a file from before had, and now there is only one
    saved_content = null; // the graph of the last visit, until the person says what to do with it
    title = null; // of the graph that is open, if it is known
    saved_name = null; // of the graph that is open, if it is one of saved.js
    is_just_saved = false; // until the person closes the message
    request = 0; // changes when another graph is asked
    #document;
    #preview;
    #gallery;
    #options;
    #autosave;
    #copies = new Copies();

    /**
     * @param {GraphDocument} document
     * @param {Preview} preview
     * @param {Gallery} gallery
     * @param {Object} options
     *   getImages()       names of the files of the editor, by kind
     *   onChange()        there is something new to show
     *   onError(message)
     *   signal            says when to stop
     */
    constructor(document, preview, gallery, options) {
        this.#document = document;
        this.#preview = preview;
        this.#gallery = gallery;
        this.#options = options;
        this.#autosave = new Autosave(() => ({ content: document.getContent(), title: this.title, saved_name: this.saved_name }), options.signal);
    }

    dispose() {
        this.#autosave.finish();
        ++this.request;
    }

    // ---- Open

    // One of the files of the person. In these three, `only` is the name of the graph that is taken from it, or nothing for both
    openFile(file, only) {
        ++this.request;
        return this.open(file.name, async () => JSON.parse(await file.text()), { only, title: file.name.replace(/\.json$/i, '') });
    }

    // One of the files of the editor. The ones with only a post-process go over the material that is open
    async openGraph(file, only) {
        const request = ++this.request;
        await this.open(file, async () => {
            const data = await loadGraphFile(file);
            return request === this.request ? data : null; // another one was chosen in the meantime
        }, { keeps_material: true, only, title: file.startsWith('empty_') ? null : readTitle(file) });
    }

    // Starts again: everything, or only the post-process
    clear(kind = 'material') {
        return this.openGraph(kind === 'postprocess' ? 'empty_postprocess.json' : 'empty_graph.json');
    }

    // A link of createLink, or only its snippet. Returns if it could be opened
    async openLink(text, only) {
        const request = ++this.request;
        let missing = [];
        const is_open = await this.open('The link', async () => {
            const { content, missing: names } = await unpack(text, this.#options.getImages());
            missing = names;
            return request === this.request ? content : null;
        }, { keeps_address: text === location.hash, only });
        if (is_open) this.#sayMissing(missing);
        return is_open;
    }

    // A material of the gallery. Returns if it was opened
    async openCreation(id) {
        const request = ++this.request;
        let missing = [];
        const is_open = await this.open('The material', async () => {
            const read = await this.#gallery.read(id).catch((error) => { throw error.code ? new Error(explain(error)) : error; });
            missing = read.missing;
            return request === this.request ? read.content : null;
        });
        if (is_open) this.#sayMissing(missing);
        return is_open;
    }

    #sayMissing(names) {
        if (!names.length) return;
        this.missing_images = names;
        this.#options.onChange();
    }

    // Returns if it was opened. keeps_address is for the graph that is in the address of the page, and keeps_places for the ones
    // that come back as the person left them. `title` is its name, if it has one. keeps_material and only are explained in setContent
    async open(name, read, { keeps_address = false, keeps_places = false, keeps_material = false, only = null, title = null } = {}) {
        try {
            const data = await read();
            if (!data) return false;
            this.left_out = this.#document.setContent(data, { keeps_places, keeps_material, only });
            this.missing_images = [];
            this.saved_name = null;
            if (!only && !hasOnlyPostProcess(data)) this.title = title; // the material is the one that has the name
            this.#autosave.forgetTab();
            if (!keeps_address) clearLink();
            this.#options.onChange();
            if (data.model && only !== 'postprocess') await this.#preview.addModel('The model of the graph', () => unpackModel(data.model));
            return true;
        } catch (error) {
            console.warn(error);
            this.#options.onError(`${name} could not be opened: ${error.message || error}`);
            return false;
        }
    }

    forgetLeftOut() {
        this.left_out = [];
        this.#options.onChange();
    }

    forgetMissing() {
        this.missing_images = [];
        this.#options.onChange();
    }

    // ---- The graphs that the person saved in the browser, see saved.js

    // Throws an error, to show to the person, if it is not possible
    saveInBrowser(name) {
        const image = this.#preview.renderer ? this.#preview.capture(IMAGE_WIDTH, true).toDataURL('image/jpeg', 0.8) : null;
        writeSaved(name, this.#document.getContent(), image);
        this.saved_name = this.title = name;
        this.is_just_saved = true;
        this.#autosave.updateTab();
        this.#options.onChange();
    }

    // `only` is as in openFile
    async openSaved(name, only) {
        ++this.request;
        const is_open = await this.open(name, () => readSaved(name), { keeps_places: true, only, title: name });
        if (is_open && !only) this.saved_name = name; // with only a part of it, it is another graph
        return is_open;
    }

    forgetJustSaved() {
        this.is_just_saved = false;
        this.#options.onChange();
    }

    // ---- The graph of the last visit

    readSaved() {
        this.saved_content = this.#autosave.read();
    }

    // What this tab had before going to another page and back. Returns if there was something, and it was opened
    async reopen() {
        const saved = this.#autosave.readTab();
        if (!saved) return false;
        const { content, title, saved_name } = saved;
        if (!await this.open('The graph', () => content, { keeps_places: true, keeps_address: true, title })) return false;
        this.saved_name = saved_name;
        this.saved_content = null; // it is this one
        this.#autosave.schedule(); // opening it forgets the copy, and the person can leave again
        this.#options.onChange();
        return true;
    }

    autosave() {
        this.#autosave.schedule();
    }

    restoreSaved() {
        const content = this.saved_content;
        this.forgetSaved(true);
        return this.open('The last graph', () => content, { keeps_places: true });
    }

    forgetSaved(keep) {
        this.saved_content = null;
        if (!keep) this.#autosave.forget();
        this.#options.onChange();
    }

    // ---- The graphs that an agent replaced, the last one first

    get copies() {
        return this.#copies.list;
    }

    keepCopy(content) {
        this.#copies.add(content);
        this.#options.onChange();
    }

    restoreCopy(id) {
        const copy = this.copies.find((copy) => copy.id === id);
        return !!copy && this.open('The graph', () => structuredClone(copy.content), { keeps_places: true });
    }

    // ---- Save. The files are {name, url}

    // The graph as a link: {url, missing, has_mesh}. The last two say what is not in it, see share.js
    async createLink() {
        const { snippet, ...left_out } = await pack(JSON.parse(JSON.stringify(this.#document.getContent())), this.#options.getImages());
        return { url: createLink(snippet), ...left_out };
    }

    saveGraph() {
        return { name: 'graph.json', url: `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(this.#document.getContent()))}` };
    }

    // The same with the mesh of the person inside, if has_model. It is not in getContent, because it would also be in each step of
    // Undo, in the links and in what is kept in the browser
    async saveGraphFile(has_model) {
        const content = this.#document.getContent();
        if (has_model && this.#preview.shows_model) content.model = await this.#preview.packModel();
        return { name: 'graph.json', url: URL.createObjectURL(new Blob([JSON.stringify(content)], { type: 'application/json' })) };
    }

    // `written` is what the compiler writes: {shader, file}
    saveShader({ file }) {
        return { name: file.name, url: `data:text/javascript;charset=utf-8,${encodeURIComponent(addCredits(file.name, file.content, { material: this.#document.credits.material }))}` };
    }

    // What can be exported with this renderer, see export/index.js. source is {has_effect}
    getExportFormats(source) {
        return this.#preview.renderer ? describeFormats(this.#preview.renderer, source) : [];
    }

    // `written` is what writeAll of the compiler returns
    createExport(written, textures, options) {
        const { renderer, view } = this.#preview;
        return createExport({ ...written, renderer, textures, view, content: this.#document.getContent(), credits: this.#document.credits }, options);
    }
}
