/**
 * The two graphs of a document: the material, and the post-process that is drawn over it. Both are always there, and there is only
 * one canvas, that shows one of them: the active one.
 *
 * What the person does is for the active one. What needs a certain one, like the compiler or a file, asks for it by its name, and what
 * has to wait for something keeps the graph that it started with.
 */
import { ShaderGraph } from './libraries.js';
import { readPostProcess } from './postprocess.js';

export class Graphs {
    material = new ShaderGraph();
    postprocess = new ShaderGraph();
    active = this.material;

    constructor() {
        this.postprocess.configure(readPostProcess());
    }

    get all() {
        return [this.material, this.postprocess];
    }

    // The name of a graph, one of `kinds` in postprocess.js
    getName(graph) {
        return graph === this.postprocess ? 'postprocess' : 'material';
    }

    get active_name() {
        return this.getName(this.active);
    }
}
