// What is chosen to go with the graph: the post-processes over a material, or the material under a post-process. See postprocess.js
import { loadGraph } from './assets.js';
import { readContent } from './format.js';
import { LiteGraph } from './libraries.js';
import { createCopy, kinds, readEffects, readSubject } from './postprocess.js';

const readExample = async (name) => [name.replace(/_/g, ' '), name, await loadGraph(name)];
const readFile = async (file, name = LiteGraph.removeExtension(file.name)) => [name, '', JSON.parse(await file.text())];

export class Effects {
    list = []; // the ones over the material
    subject = null; // the material under the post-process that is open, without it there is a grey one
    #options;

    /**
     *   getRequest()        changes when another graph is opened
     *   compile()           the preview has to be another one
     *   onSubject(content)  a material was chosen, to see it with its mesh and its light
     *   onError(message)
     */
    constructor(options) {
        this.#options = options;
    }

    // The ones of a graph that is opened
    set({ postprocess, subject }, kind) {
        const is_material = kind === 'material';
        this.list = is_material && postprocess ? keepCopies(this.list, readEffects({ postprocess })) : [];
        this.subject = !is_material && subject ? keepCopies([this.subject], [readSubject({ subject })])[0] : null;
    }

    // `name` is one of the examples
    add(name) {
        return this.#try(name, 'postprocess', () => readExample(name), (copy) => this.#add(copy));
    }

    addFromFile(file) {
        return this.#try(file.name, 'postprocess', () => readFile(file), (copy) => this.#add(copy));
    }

    #add(copy) {
        this.list = [...this.list, { ...copy, is_on: true }];
    }

    // Reads the original again. The ones of a file have to be given
    update(effect, file) {
        return this.#try(effect.name, 'postprocess', () => (file ? readFile(file, effect.name) : readExample(effect.source)),
            (copy) => { this.list = this.list.map((other) => (other === effect ? { ...copy, name: effect.name, is_on: effect.is_on } : other)); });
    }

    toggle(effect) {
        this.#change(this.list.map((other) => (other === effect ? { ...effect, is_on: !effect.is_on } : other)));
    }

    remove(effect) {
        this.#change(this.list.filter((other) => other !== effect));
    }

    // `steps` is -1 to draw it before the previous one
    move(effect, steps) {
        const list = this.list.filter((other) => other !== effect);
        list.splice(Math.max(0, this.list.indexOf(effect) + steps), 0, effect);
        this.#change(list);
    }

    #change(list) {
        this.list = list;
        this.#options.compile();
    }

    chooseSubject(name) {
        return this.#try(name, 'material', () => readExample(name), (copy, content) => this.#setSubject(copy, content));
    }

    chooseSubjectFromFile(file) {
        return this.#try(file.name, 'material', () => readFile(file), (copy, content) => this.#setSubject(copy, content));
    }

    #setSubject(copy, content) {
        this.subject = copy;
        this.#options.onSubject(content);
    }

    async #try(name, kind, read, use) {
        const request = this.#options.getRequest();
        try {
            const [title, source, data] = await read();
            const content = readContent(data);
            const copy = createCopy(title, source, content, kind);
            if (request !== this.#options.getRequest()) return; // another graph was opened in the meantime
            use(copy, content);
            this.#options.compile();
        } catch (error) {
            console.warn(error);
            this.#options.onError(`${name} could not be used as a ${kinds[kind]}: ${error.message || error}`);
        }
    }
}

// The ones that did not change are the same objects, so their shaders are not written again
function keepCopies(previous, copies) {
    return copies.map((copy) => previous.find((other) => JSON.stringify(other) === JSON.stringify(copy)) || copy);
}
