/**
 * Puts several modules in only one, for the exports of one file. It is not for any code, only for the one that Export writes: each
 * import is in its own line, as `import { a, b } from '...'` or `import * as a from '...'`, and what is exported is declared there.
 */
const import_line = /^import (.+) from '(.+)';\n/gm;

class Imports {
    #names = new Map(); // from: names between braces
    #others = new Set(); // whole lines

    add(line, what, from) {
        if (!what.startsWith('{')) {
            this.#others.add(line);
            return;
        }
        if (!this.#names.has(from)) this.#names.set(from, new Set());
        for (const name of what.slice(1, -1).split(',')) if (name.trim()) this.#names.get(from).add(name.trim());
    }

    toString() {
        return [...this.#others, ...[...this.#names].map(([from, names]) => `import { ${[...names].join(', ')} } from '${from}';\n`)].join('');
    }
}

/**
 * @param {Array} modules texts, each one after the ones that it imports
 * @param {Boolean} is_script if nothing is exported: then the last one is in a block, so its names can't be the ones of the others
 */
export function link(modules, is_script) {
    const imports = new Imports();
    const codes = modules.map((text) => text.replace(import_line, (line, what, from) => {
        if (!from.startsWith('.')) imports.add(line, what, from);
        return '';
    }).trim());
    if (is_script) {
        codes.forEach((code, i) => { codes[i] = code.replace(/^export (?=const |function |async )/gm, ''); });
        codes.push(`{\n${codes.pop()}\n}`);
    }
    return `${imports}\n${codes.join('\n\n')}\n`;
}
