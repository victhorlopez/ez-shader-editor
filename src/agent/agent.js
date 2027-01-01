// Runs the tools for whoever is connected, one at a time, and remembers what was done to show it to the person.
import { ToolError } from './names.js';
import { tools } from './tools.js';

const LIMIT = 50; // of the list for the person
const WAIT = 30000;

// What a change was, in a few words for the person
function summarize({ name, title }, input) {
    if (name === 'edit_graph' && Array.isArray(input.changes)) {
        const count = (...kinds) => input.changes.filter((change) => kinds.includes(change?.do)).length;
        const parts = [[count('add'), 'new'], [count('set', 'connect', 'disconnect', 'rename'), 'changed'], [count('remove'), 'removed'], [count('group', 'ungroup'), 'grouped']];
        return `${title}: ${parts.filter(([number]) => number).map(([number, text]) => `${number} ${text}`).join(', ')}`;
    }
    if (name === 'set_scene') return `${title}: ${Object.keys(input).join(', ').replace(/_/g, ' ')}`;
    if (name === 'look_at_nodes' && Array.isArray(input.nodes)) return `${title}: ${input.nodes.join(', ')}`;
    if (name === 'look_at_preview' && Object.keys(input).length) return `${title}: ${Object.entries(input).map(([name, value]) => (name === 'zoom' ? `zoom ${value}` : value)).join(', ')}`;
    const detail = input.example ?? (Array.isArray(input.types) ? input.types.join(', ') : '');
    return detail ? `${title}: ${detail}` : title;
}

// Only what the schemas of tools.js use. Agents do not always respect them
function check(schema, value, path) {
    const fail = (wanted) => { throw new ToolError(`${path || 'The input'} has to be ${wanted}`); };
    if (schema.type === 'object') {
        if (!value || typeof value !== 'object' || Array.isArray(value)) fail('an object');
        for (const name of schema.required || []) if (value[name] === undefined) throw new ToolError(`${path ? `${path}.` : ''}${name} is missing`);
        for (const [name, item] of Object.entries(value)) {
            const inside = Object.hasOwn(schema.properties || {}, name) ? schema.properties[name] : null;
            if (inside && item !== undefined) check(inside, item, path ? `${path}.${name}` : name);
            else if (!inside && schema.additionalProperties === false) throw new ToolError(`${path || 'The input'} has nothing called "${name}", only ${Object.keys(schema.properties).join(', ') || 'an empty object'}`);
        }
    } else if (schema.type === 'array') {
        if (!Array.isArray(value)) fail('a list');
        if (value.length < (schema.minItems ?? 0) || value.length > (schema.maxItems ?? Infinity)) fail(`a list with ${schema.minItems ?? 0} to ${schema.maxItems ?? 'any number of'} items`);
        value.forEach((item, i) => check(schema.items, item, `${path}[${i}]`));
    } else if (typeof value !== schema.type) {
        fail(`a ${schema.type}`);
    } else if (schema.type === 'number' && !(value >= (schema.minimum ?? -Infinity) && value <= (schema.maximum ?? Infinity))) {
        fail(`a number from ${schema.minimum} to ${schema.maximum}`);
    } else if (schema.enum && !schema.enum.includes(value)) {
        fail(`one of ${schema.enum.join(', ')}`);
    }
}

function withLimit(promise) {
    let timer = null;
    const limit = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new ToolError('The editor did not finish. The tab of the editor has to be visible')), WAIT);
    });
    return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

export class Agent {
    tools = tools;
    actions = []; // the last one first: {id, text, error, images: [{title, url}], is_change}
    connection = null; // what webmcp.js says: 'ready' or 'none'
    #editor;
    #queue = Promise.resolve();
    #last_id = 0;
    #version = 0;
    #listeners = new Set();

    constructor(editor) {
        this.#editor = editor;
    }

    subscribe = (listener) => {
        this.#listeners.add(listener);
        return () => this.#listeners.delete(listener);
    };

    getVersion = () => this.#version;

    #notify() {
        ++this.#version;
        for (const listener of this.#listeners) listener();
    }

    setConnection(connection) {
        this.connection = connection;
        this.#notify();
    }

    forget() {
        this.actions = [];
        this.#notify();
    }

    /**
     * Returns {result, images}. It never fails: if something is not right the result is {error}, that says how to solve it.
     */
    run(name, input) {
        const answer = this.#queue.then(() => this.#run(name, input ?? {}));
        this.#queue = answer;
        return answer;
    }

    async #run(name, input) {
        const tool = tools.find((tool) => tool.name === name);
        let result = null;
        let images = [];
        try {
            if (!tool) throw new ToolError(`There is no tool "${name}"`);
            check(tool.input, input, '');
            ({ images = [], ...result } = await withLimit((async () => tool.run(input, this.#editor))()));
        } catch (error) {
            if (!(error instanceof ToolError)) console.warn(error);
            result = { error: error.message || String(error) };
        }
        this.#add({
            text: tool ? summarize(tool, input) : name,
            error: result.error || null,
            is_change: !!tool && !tool.reads && !result.error,
            images: images.map(({ title, canvas }) => ({ title, url: canvas.toDataURL('image/jpeg', 0.85) })),
        });
        return { result, images };
    }

    #add(action) {
        this.actions = [{ id: ++this.#last_id, ...action }, ...this.actions].slice(0, LIMIT);
        this.#notify();
    }
}
