// Who made a graph, with which license, and whose work it comes from. It is written in the Output node of each graph, see output.js
// of ez-node-shaderlib. Graphs are files that people share, so nothing of this can be trusted: it is only text.

const licenses = {
    'CC-BY-4.0': { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
    'CC0-1.0': { label: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
    'MIT': { label: 'MIT', url: 'https://opensource.org/license/mit' },
};

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * @param {Object} properties of an Output node
 * @return {Object} {author, license: {label, url} or null, based_on}, or null if it says nothing
 */
export function readCredits(properties = {}) {
    const [author, id, based_on] = [properties.author, properties.license, properties.based_on].map(clean);
    const license = Object.hasOwn(licenses, id) ? licenses[id] : id && id !== 'None' ? { label: id, url: null } : null; // another one, that somebody wrote in the file
    return author || license || based_on ? { author, license, based_on } : null;
}

// The ones to show: of the material, and of the post-process if they are not the same. `graph` says whose they are
export function listCredits({ material, postprocess }) {
    const is_same = JSON.stringify(material) === JSON.stringify(postprocess);
    return [...(material ? [{ graph: 'material', ...material }] : []), ...(postprocess && !is_same ? [{ graph: 'postprocess', ...postprocess }] : [])];
}

// In one line, or it could end the comment and be code that runs where the file is used
const toLine = (text) => text.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').slice(0, 300);

function writeLines({ graph, author, license, based_on }) {
    const lines = [
        ...(author ? [`Author: ${author}`] : []),
        ...(license ? [`License: ${license.label}${license.url ? ` ${license.url}` : ''}`] : []),
        ...(based_on ? [`Based on: ${based_on}`] : []),
    ];
    return lines.map((line) => toLine(graph === 'postprocess' ? `Post-process. ${line}` : line));
}

/**
 * The text of a file with the credits at its start, for the ones of Export
 *
 * @param {String} path to know how its comments are
 * @param {Object} credits {material, postprocess}, what readCredits returns, of the graphs that are in the file
 */
export function addCredits(path, text, credits) {
    const lines = listCredits(credits).flatMap(writeLines);
    if (!lines.length) return text;
    if (/\.jsx?$/.test(path)) return `${lines.map((line) => `// ${line}\n`).join('')}//\n${text}`;
    // `--` and `>` could end this one
    if (/\.html$/.test(path)) return text.replace(/^<!DOCTYPE html>\n/, (start) => `${start}<!--\n${lines.map((line) => `    ${line.replace(/--+/g, '-').replace(/[<>]/g, '')}\n`).join('')}-->\n`);
    return text;
}
