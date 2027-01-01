// The graphs that are used in the Material nodes of another one. They come from the examples or from a file.
import { loadExamples, loadGraph } from './assets.js';
import { readContent } from './format.js';
import { LiteGraph } from './libraries.js';

const getTitle = (example) => example.replace(/_/g, ' ');
const readFile = async (file) => readContent(JSON.parse(await file.text()));

export class Materials {
    #graph;
    #options;

    /**
     *   onChange(node)    the node has another graph
     *   onFile(node)      its material came from a file, and the person has to give it again to updateFromFile
     *   onError(message)
     */
    constructor(graph, options) {
        this.#graph = graph;
        this.#options = options;
    }

    // `name` is one of the examples
    set(node, name) {
        return this.#try(name, async () => this.#setGraph(node, getTitle(name), readContent(await loadGraph(name)), name));
    }

    setFromFile(node, file) {
        return this.#try(file.name, async () => this.#setGraph(node, LiteGraph.removeExtension(file.name), await readFile(file), ''));
    }

    // Reads the original again, for all the nodes that use it
    async update(node) {
        const name = node.properties.material;
        const source = this.#graph.getMaterial(name)?.source || (await loadExamples()).find((example) => getTitle(example) === name);
        if (source) await this.#try(name, async () => this.#replaceGraph(node, readContent(await loadGraph(source))));
        else this.#options.onFile(node);
    }

    updateFromFile(node, file) {
        return this.#try(file.name, async () => this.#replaceGraph(node, await readFile(file)));
    }

    #setGraph(node, name, data, source) {
        if (node.graph !== this.#graph) return; // it was removed while loading
        node.setMaterial(this.#graph.addMaterial(name, data, source));
        this.#graph.updateExecutionOrder();
        this.#options.onChange(node);
    }

    #replaceGraph(node, data) {
        if (node.graph !== this.#graph) return; // it was removed while loading
        this.#graph.updateMaterial(node.properties.material, data);
        this.#options.onChange(node);
    }

    async #try(name, callback) {
        try {
            await callback();
        } catch (error) {
            console.warn(error);
            this.#options.onError(`${name} could not be used as a material: ${error.message || error}`);
        }
    }
}
