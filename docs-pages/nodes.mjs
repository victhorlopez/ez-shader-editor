// The nodes as the editor describes them, without a browser: src/editor/catalog.js also gives them to Node Details and to the agents.
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);

// In the page, index.html says where these are
const libraries = {
    'ez-node-shaderlib': new URL('libs/ez-node-shaderlib/src/core/index.js', root).href,
    'ez-node-shaderlib/litegraph': new URL('libs/ez-node-shaderlib/src/litegraph/index.js', root).href,
};

const source = new URL('src/', root).href;

let catalog;

async function loadCatalog() {
    registerHooks({ resolve: (name, context, next) => {
        if (libraries[name]) return { url: libraries[name], format: 'module', shortCircuit: true };
        const found = next(name, context);
        return found.url.startsWith(source) ? { ...found, format: 'module' } : found; // package.json does not say that they are modules
    } });
    globalThis.window ??= globalThis; // litegraph.js and libraries.js look for it
    vm.runInThisContext(fs.readFileSync(new URL('libs/litegraph.js/src/litegraph.js', root), 'utf8'), { filename: 'litegraph.js' });
    return import('../src/editor/catalog.js');
}

// [{type, category, title, page, kinds, what, use, inputs, outputs, properties}], where kinds are the graphs that accept it
export async function readNodes() {
    const { describeType, getDocsPage, getTypes } = await (catalog ??= loadCatalog());
    const kinds = {};
    for (const kind of ['material', 'postprocess']) {
        for (const type of [...getTypes(kind), 'tools/Reroute']) (kinds[type] ??= []).push(kind);
    }
    return Object.keys(kinds).map((type) => {
        const [category, title] = type.split('/');
        return { ...describeType(type), category, title, page: getDocsPage(type), kinds: kinds[type] };
    });
}
