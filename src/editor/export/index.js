/**
 * Export: a format makes some files, and they go to a destination. This file only puts them together:
 *
 *   formats.js        what can be exported, and what can be chosen in each one
 *   destinations.js   where the files go
 *   writers/          the code of each framework. What depends on the renderer is written by it, see renderers.js
 *   assets.js         the images and the mesh, as files or inside of the code
 *   linker.js         several modules in only one
 */
import { Assets } from './assets.js';
import { choices, formats } from './formats.js';

export { choices, formats } from './formats.js';
export { destinations } from './destinations.js';

// what any format needs for a kind of graph
const kind_needs = { postprocess: ['writePipeline'] };

const supports = (renderer, { needs = [] }) => needs.every((name) => name in renderer);

/**
 * The formats, as a renderer can make them with a graph
 *
 * @param {Object} source {kind, effects}, see formats.js
 * @return {Array} [{id, label, help, is_available, choices: [{id, label, help, values, with}]}]
 */
export function describeFormats(renderer, source) {
    return Object.entries(formats).filter(([, { kind = source.kind }]) => kind === source.kind).map(([id, format]) => ({
        ...format,
        id,
        is_available: supports(renderer, format) && supports(renderer, { needs: kind_needs[source.kind] }),
        choices: Object.entries(format.choices).filter(([id]) => supports(renderer, choices[id]) && (choices[id].is_possible?.(source) ?? true)).map(([id, rule]) => ({ ...choices[id], ...rule, id })),
    }));
}

// If a choice does something with the other ones
export function isUsed(format, id, options) {
    const choice = format.choices.find((choice) => choice.id === id);
    if (!choice || choice.with && !(options[choice.with] && isUsed(format, choice.with, options))) return false;
    return !format.choices.some((other) => options[other.id] === true && other.excludes?.includes(id));
}

/**
 * @param {Object} source {kind, shader, file, effects, renderer, textures, view, content}, see formats.js. content is the graph
 * @param {Object} options format, and the values of the choices
 * @return {Promise<Object>} files: [{path, text or blob, images}], and notes: what the person has to know
 */
export async function createExport(source, { format: id, is_inline, ...chosen }) {
    const format = describeFormats(source.renderer, source).find((format) => format.id === id);
    if (!format?.is_available) throw new Error('This kind of material does not have it');
    const options = Object.fromEntries(format.choices.map(({ id, initial }) => [id, isUsed(format, id, chosen) ? chosen[id] ?? initial : false]));
    const assets = new Assets(source, is_inline || options.single);
    const { files, notes = [] } = await format.create(source, options, assets);
    return {
        files: [...files, ...(options.graph ? [{ path: 'graph.json', text: JSON.stringify(source.content, null, 2) }] : []), ...assets.files],
        notes: [...notes, ...(assets.missing.length ? [`These images could not be included: ${assets.missing.join(', ')}`] : [])],
    };
}
