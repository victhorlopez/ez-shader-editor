// The mesh that the person adds: the content of an .obj as a text, or the one of a .glb as an ArrayBuffer.
const LIMIT = 50e6; // bytes, more than this is slow to open and to save

export async function readModelFile(file) {
    const [, type] = /\.(glb|obj)$/i.exec(file.name) || [];
    if (!type) throw new Error('Only .glb and .obj files can be used');
    checkSize(file.size);
    return type.toLowerCase() === 'glb' ? file.arrayBuffer() : file.text();
}

function checkSize(size) {
    if (size > LIMIT) throw new Error(`It has ${(size / 1e6).toFixed(0)} MB, and the limit is ${LIMIT / 1e6}`);
}

export const getModelSize = (model) => new Blob([model]).size;

// How it is saved inside of the file of a graph
export async function packModel(model) {
    const url = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(new Blob([model]));
    });
    return { type: typeof model === 'string' ? 'obj' : 'glb', data: url.slice(url.indexOf(',') + 1) };
}

// The file can come from someone else
export function unpackModel({ type, data }) {
    if (!['obj', 'glb'].includes(type) || typeof data !== 'string') throw new Error('It is not valid');
    checkSize(data.length * 0.75);
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
    return type === 'obj' ? new TextDecoder().decode(bytes) : bytes.buffer;
}
