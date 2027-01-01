const LIMIT = 100;
const DELAY = 100; // milliseconds, so what changes together is one step

/**
 * The steps of Undo and Redo. Each one is the whole graph as it is saved. Instead of being told what is done, it looks at the
 * graph after anything that could change it, and if it is not the same there is a new step. While the mouse is pressed or
 * something is being written it waits, so a drag is only one step.
 *
 *   getContent()             the graph, as it is saved
 *   restore(content, same, changed)   shows one of those. `same` is false if it comes from before opening another graph, and `changed` has
 *                            the names of the graphs that are not the same: material, postprocess
 *   onEdit()                 the graph was changed, and not by opening one
 */
export class History {
    #options;
    #undo = [];
    #redo = [];
    #current = null; // {json, key, keys, sizes, document}. `keys` has the one of each graph
    #document = 0; // changes each time that a graph is opened
    #timer = null;
    #is_pressed = false;
    #is_resized = false;
    #version = 0;
    #listeners = new Set();

    constructor(options) {
        this.#options = options;
    }

    // It looks at what the person does until the signal says to stop
    start(signal) {
        const press = () => { this.#is_pressed = true; };
        const release = () => {
            this.#is_pressed = false;
            this.look();
        };
        window.addEventListener('pointerdown', press, { capture: true, signal });
        for (const name of ['pointerup', 'pointercancel', 'dragend']) window.addEventListener(name, release, { capture: true, signal });
        window.addEventListener('blur', release, { signal });
        for (const name of ['keyup', 'focusout', 'drop']) window.addEventListener(name, () => this.look(), { capture: true, signal });
    }

    dispose() {
        clearTimeout(this.#timer);
        this.#current = null;
    }

    // For the buttons. It is apart from the editor, because this changes a bit later than the graph
    subscribe = (listener) => {
        this.#listeners.add(listener);
        return () => this.#listeners.delete(listener);
    };

    getVersion = () => this.#version;

    get can_undo() {
        return this.#undo.length > 0;
    }

    get can_redo() {
        return this.#redo.length > 0;
    }

    // If it did not look yet at the last thing that was done
    get is_waiting() {
        return this.#timer !== null;
    }

    // The sizes of the nodes also change by themselves, so they only count after this
    onResize() {
        this.#is_resized = true;
        this.look();
    }

    // Something could have changed
    look() {
        clearTimeout(this.#timer);
        this.#timer = setTimeout(() => {
            this.#timer = null;
            if (!this.#is_pressed && !isWriting()) this.#record();
        }, DELAY);
    }

    // Before opening a graph
    finish() {
        clearTimeout(this.#timer);
        this.#timer = null;
        if (this.#current) this.#record();
    }

    // After opening it. That is also a step, except for the first one.
    open() {
        const previous = this.#current;
        ++this.#document;
        this.#current = this.#read();
        if (previous) this.#push(previous);
    }

    undo() {
        this.finish();
        this.#move(this.#undo, this.#redo);
    }

    redo() {
        this.finish();
        this.#move(this.#redo, this.#undo);
    }

    #move(from, to) {
        const step = from.pop();
        if (!step) return;
        to.push(this.#current);
        const { document, keys } = this.#current;
        const changed = Object.keys(keys).filter((name) => keys[name] !== step.keys[name]);
        this.#options.restore(JSON.parse(step.json), step.document === document, changed);
        this.#document = step.document;
        this.#current = this.#read();
        this.#options.onEdit();
        this.#notify();
    }

    #record() {
        if (!this.#current) return;
        const next = this.#read();
        const is_same = next.key === this.#current.key && (!this.#is_resized || next.sizes === this.#current.sizes);
        this.#is_resized = false;
        const previous = this.#current;
        this.#current = next; // what is not a step, like the mesh of the preview, is also kept
        if (is_same) return;
        this.#push(previous);
        this.#options.onEdit();
    }

    #push(step) {
        this.#undo.push(step);
        if (this.#undo.length > LIMIT) this.#undo.shift();
        this.#redo = [];
        this.#notify();
    }

    #read() {
        const content = this.#options.getContent();
        return { json: JSON.stringify(content), ...describe(content), document: this.#document };
    }

    #notify() {
        ++this.#version;
        for (const listener of this.#listeners) listener();
    }
}

// What the person can change. The rest of what is saved is calculated, or it is only the order in which the nodes are drawn
function describe({ node_flags, scene_properties, post_process, ...material }) {
    const keys = { material: getKey(material), postprocess: getKey(post_process) };
    return {
        keys,
        key: JSON.stringify([keys, node_flags, scene_properties]),
        sizes: JSON.stringify([material, post_process].map(({ nodes }) => sort(nodes).map(({ size }) => size))),
    };
}

const sort = (nodes) => nodes.toSorted((a, b) => a.id - b.id);

const getKey = ({ nodes, links, groups, material, materials }) => JSON.stringify([
    sort(nodes).map(({ id, type, pos, title, flags, properties }) => [id, type, pos, title, flags, properties]),
    links.map(([, ...ends]) => ends.slice(0, 4)).toSorted((a, b) => a[2] - b[2] || a[3] - b[3]),
    groups, material, materials,
]);

// If the keys go to a field with text
export function isInField() {
    const element = document.activeElement;
    return !!element && (element.localName === 'textarea' || (element.localName === 'input' && ['text', 'search'].includes(element.type)));
}

// If something was written in it, that has its own undo until the person leaves it
let written_field = null;
window.addEventListener('input', ({ target }) => { written_field = target; }, true);
window.addEventListener('focusout', () => { written_field = null; }, true);

export function isWriting() {
    return isInField() && document.activeElement === written_field;
}
