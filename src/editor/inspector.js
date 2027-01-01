// The properties that are shown, and what happens when one of them changes. They are described once, see properties.js.
import { describeNode } from './properties.js';

export class Inspector {
    details = { id: 0, node: null, rows: [] }; // the ones of a node. `id` changes when they are described again
    globals = []; // the ones of all the global nodes, of both graphs: {node, title, rows}
    settings_id = 0; // changes when the settings of the scene have to be described again
    #graphs;
    #options;

    /**
     *   onChange()    there is something new to show
     *   compile(graph)   the code of its shader has to be another one
     *   draw()        only the graph has to be drawn again
     */
    constructor(graphs, options) {
        this.#graphs = graphs;
        this.#options = options;
    }

    // Shows the properties of a node. Without it, the ones of Output: they are the ones of the whole material
    select(node) {
        node ||= this.#graphs.active.getOutputNode();
        this.details = { id: this.details.id + 1, node, rows: node ? describeNode(node) : [] };
        this.#options.onChange();
    }

    setNodeProperty(node, row, value) {
        node.properties[row.name] = value;
        if (row.callback) node[row.callback]();
        if (row.name === 'is_global') {
            if (value) this.#addGlobal(node);
            else this.#removeGlobal(node);
            this.#options.compile(node.graph);
        } else if (node.properties.is_global !== true && !node.isLiveProperty?.(row.name)) {
            this.#options.compile(node.graph);
        } else {
            this.#options.draw(); // the shader reads it, it is not in its code
        }
        this.#options.onChange();
    }

    // For the light and the flags of the material, that are read on each frame
    setSetting(object, name, value) {
        object[name] = value;
        this.#options.onChange();
    }

    // To describe the settings again
    reloadSettings() {
        ++this.settings_id;
        this.#options.onChange();
    }

    // The node is not in the graph any more
    forget(node) {
        this.#removeGlobal(node);
        this.select(null);
    }

    // All the nodes can be others
    reset() {
        this.globals = [];
        for (const node of this.#graphs.all.flatMap(({ _nodes }) => _nodes)) {
            if (!node.properties.is_global) continue;
            this.#addGlobal(node);
            const callback = node.options?.is_global?.callback;
            if (callback) node[callback]();
        }
        ++this.settings_id;
        this.select(null);
    }

    #addGlobal(node) {
        this.globals = [...this.globals, { node, title: node.properties.global_name || node.title + node.id, rows: describeNode(node) }];
    }

    #removeGlobal(node) {
        this.globals = this.globals.filter((global) => global.node !== node);
    }
}
