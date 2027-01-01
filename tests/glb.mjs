// Writes small .glb files for the tests.
import { expect } from '@playwright/test';

// A square of side 2 that looks at +z, with v going down like in any .glb
export const square = {
    POSITION: [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]],
    NORMAL: [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]],
    TEXCOORD_0: [[0, 1], [1, 1], [1, 0], [0, 0]],
    indices: [0, 1, 2, 0, 2, 3],
};

/**
 * @param {Array} nodes the ones of glTF, all of them are in the scene unless `roots` says which ones
 * @param {Array} meshes like `square`. The attributes can also be {values, type: 5121, normalized} for bytes
 * @param {Object} others more fields of the file, or a function that gets the one that was made
 */
export function createGlb({ nodes, meshes, roots, ...others }) {
    const chunks = [], views = [], accessors = [];
    let size = 0;
    const add = (source, is_index) => {
        const { values, type = is_index ? 5123 : 5126, normalized } = Array.isArray(source) ? { values: source } : source;
        const Type = { 5121: Uint8Array, 5123: Uint16Array, 5126: Float32Array }[type];
        const width = Array.isArray(values[0]) ? values[0].length : 1;
        // each vertex has to start in a multiple of 4
        const stride = is_index ? 0 : Math.ceil(width * Type.BYTES_PER_ELEMENT / 4) * 4;
        const data = is_index ? Buffer.from(new Type(values).buffer)
            : Buffer.concat(values.map((value) => Buffer.concat([Buffer.from(new Type([value].flat()).buffer), Buffer.alloc(stride - width * Type.BYTES_PER_ELEMENT)])));
        views.push({ buffer: 0, byteOffset: size, byteLength: data.length, ...(!is_index && { byteStride: stride }) });
        const padded = Buffer.concat([data, Buffer.alloc((4 - data.length % 4) % 4)]);
        chunks.push(padded);
        size += padded.length;
        const edges = (pick) => [values].flat().map((value) => [value].flat()).reduce((a, b) => a.map((x, i) => pick(x, b[i])));
        accessors.push({ bufferView: views.length - 1, componentType: type, count: values.length, type: ['', 'SCALAR', 'VEC2', 'VEC3', 'VEC4', '', '', '', '', '', '', '', '', '', '', '', 'MAT4'][width],
            ...(normalized && { normalized }), ...(!is_index && { min: edges(Math.min), max: edges(Math.max) }) });
        return accessors.length - 1;
    };
    const json = {
        asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: roots || nodes.map((_, i) => i) }], nodes,
        meshes: meshes.map(({ indices, material, ...attributes }) => ({ primitives: [{
            attributes: Object.fromEntries(Object.entries(attributes).map(([name, values]) => [name, add(values)])),
            ...(indices && { indices: add(indices, true) }), ...(material !== undefined && { material }),
        }] })),
        accessors, bufferViews: views,
    };
    const { skin, ...fields } = others;
    if (skin) json.skins = [{ joints: skin.joints, inverseBindMatrices: add(skin.matrices) }];
    Object.assign(json, { buffers: [{ byteLength: size }] }, fields);
    const text = Buffer.from(JSON.stringify(json));
    const first = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, ' ')]);
    const second = Buffer.concat(chunks);
    const header = (...numbers) => Buffer.from(new Uint32Array(numbers).buffer);
    return Buffer.concat([header(0x46546c67, 2, 28 + first.length + second.length), header(first.length, 0x4e4f534a), first, header(second.length, 0x004e4942), second]);
}

export async function chooseModel(page, name, buffer) {
    await page.locator('#open_mesh').scrollIntoViewIfNeeded();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#open_mesh').click()]);
    await chooser.setFiles({ name, mimeType: 'application/octet-stream', buffer });
}

export async function addModel(page, buffer, name = 'mine.glb') {
    await chooseModel(page, name, buffer);
    await expect.poll(() => page.evaluate(() => vik.app.preview.shows_model)).toBe(true);
}
