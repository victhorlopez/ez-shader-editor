/**
 * A graph as text that fits in an address: its JSON, compressed and in base64. What goes after the # of an address is not sent
 * to the server, so the graph only goes from one person to another.
 *
 * The images are not inside. A graph only says the name of the ones that come with the editor, and when it is opened they are
 * looked for in the list. An address that somebody wrote in a snippet is never used.
 */
import { getCurrentName, paths } from './assets.js';
import { default_mesh, model_mesh } from './scene.js';

const MAX_TEXT = 1e6; // characters of a snippet. The ones of the examples have less than 10 000
const MAX_CONTENT = 5e6; // bytes of its JSON: something small can be huge when it is not compressed
const start = '#graph=';

async function read(stream, max) {
    const chunks = [];
    let size = 0;
    for (const reader = stream.getReader(); ;) {
        const { done, value } = await reader.read();
        if (done) return new Blob(chunks);
        size += value.length;
        if (size > max) {
            reader.cancel().catch(() => {});
            throw new Error('it is too big');
        }
        chunks.push(value);
    }
}

async function compress(text) {
    const blob = await read(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw')), Infinity);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function decompress(snippet) {
    if (snippet.length > MAX_TEXT) throw new Error('it is too big');
    const binary = atob(snippet.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return (await read(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')), MAX_CONTENT)).text();
}

// Calls `callback` with each {name, texture_url} of a graph: in its nodes, in the ones of its materials, and in the values of a material
function forEachImage(value, callback) {
    if (!value || typeof value !== 'object') return;
    if (Object.hasOwn(value, 'texture_url')) callback(value);
    for (const child of Object.values(value)) forEachImage(child, callback);
}

// The address of an image that comes with the editor. `images` is {texture, cubemap}, the names of the files
function findImage(images, name) {
    for (const kind of ['texture', 'cubemap']) {
        const file = images[kind].find((file) => file.replace(/\.\w+$/, '') === name);
        if (file) return paths[kind] + file;
    }
    return null;
}

const is_environment = (name) => name === 'cube_default'; // the one that is chosen in the properties

/**
 * Takes out of a graph what can't go with it to another person, that gets only the names of the images
 *
 * @param {Object} content what getContent of the editor returns, it is changed
 * @return {Object} what was lost: missing, names of images, and has_mesh if the mesh was a file
 */
export function takeImages(content, images) {
    const missing = new Set();
    forEachImage(content, (image) => {
        const { name, texture_url } = image;
        image.texture_url = '';
        if (!name || is_environment(name)) return;
        const url = findImage(images, name);
        if (url && url === texture_url) return;
        missing.add(name);
        if (url) image.name = `${name}_2`; // an image of the person, that is not the one of the editor with the same name
    });
    const has_mesh = content.mesh === model_mesh;
    if (has_mesh) content.mesh = default_mesh;
    return { missing: [...missing], has_mesh };
}

// The other way: gives their addresses to the images of a graph that comes from someone else, and never uses the ones that it has.
// Returns the names of the ones that the editor does not have
export function putImages(content, images) {
    const missing = new Set();
    forEachImage(content, (image) => {
        const name = typeof image.name === 'string' ? image.name : '';
        const url = is_environment(name) ? '' : findImage(images, getCurrentName(name));
        image.texture_url = url || '';
        if (url) image.name = getCurrentName(name);
        if (name && url === null) missing.add(name);
    });
    if (content.mesh === model_mesh) content.mesh = default_mesh;
    return [...missing];
}

// The graph as text, with what takeImages returns: {snippet, missing, has_mesh}. content is changed
export async function pack(content, images) {
    const lost = takeImages(content, images);
    return { snippet: await compress(JSON.stringify(content)), ...lost };
}

/**
 * @param {String} text a snippet, or an address with one
 * @return {Promise<Object>} content, not checked yet, and missing, the names of the images that were not in the snippet
 */
export async function unpack(text, images) {
    text = text.trim();
    const index = text.indexOf(start);
    const snippet = (index === -1 ? text : text.slice(index + start.length)).replace(/=+$/, '');
    if (!/^[\w+/-]+$/.test(snippet)) throw new Error('it is not the link of a graph');
    let json;
    try {
        json = await decompress(snippet);
    } catch (error) {
        throw new Error(error.message === 'it is too big' ? error.message : 'it is not complete, or it is not the link of a graph');
    }
    let content;
    try {
        content = JSON.parse(json);
    } catch {
        throw new Error('it is not complete, or it is not the link of a graph');
    }
    if (!content || typeof content !== 'object') throw new Error('it is not a graph');
    return { content, missing: putImages(content, images) };
}

// The link of a snippet, without what this page has in its address
export function createLink(snippet) {
    return `${location.origin}${location.pathname}${start}${snippet}`;
}

export function hasLink() {
    return location.hash.startsWith(start);
}

// When the graph is not the one of the address anymore
export function clearLink() {
    if (hasLink()) window.history.replaceState(null, '', location.pathname + location.search);
}
