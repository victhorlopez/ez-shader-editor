// The mesh of the person, a .glb or an .obj.
import fs from 'node:fs';
import { test, expect } from './editor.mjs';
import { addModel, createGlb, square } from './glb.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer === 'ez', 'it only reads .obj'));

const obj = fs.readFileSync(new URL('../assets/meshes/suzanne_low.obj', import.meta.url));
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

// The geometry of a .glb, rounded, or the error
function parse(page, buffer) {
    return page.evaluate(async (data) => {
        const { parseGeometry } = await import('/js/renderers/meshes/glb.js');
        try {
            const geometry = await parseGeometry(Uint8Array.from(atob(data), (char) => char.charCodeAt(0)).buffer);
            const read = (name) => {
                const attribute = geometry.attributes[name];
                return attribute && Array.from({ length: attribute.count }, (_, i) => [0, 1, 2].slice(0, attribute.itemSize).map((axis) => Math.round(attribute.getComponent(i, axis) * 1000) / 1000 + 0));
            };
            return { positions: read('position'), normals: read('normal'), uvs: read('uv'), index: [...geometry.index.array] };
        } catch (error) {
            return { error: error.message };
        }
    }, buffer.toString('base64'));
}

// If the faces look to where their normals say
function isOutside({ positions, normals, index }) {
    for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => positions[index[i + k]]);
        const [u, v] = [b, c].map((point) => point.map((value, axis) => value - a[axis]));
        const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        if (cross.reduce((sum, value, axis) => sum + value * normals[index[i]][axis], 0) <= 0) return false;
    }
    return true;
}

test('a .glb is one mesh, in the middle and with the size of the others', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const one = await parse(page, createGlb({ nodes: [{ mesh: 0, translation: [100, 0, 0], scale: [5, 5, 5] }], meshes: [square] }));
    expect(one.positions).toEqual([[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]]);
    expect(one.uvs).toEqual([[0, 0], [1, 0], [1, 1], [0, 1]]); // v goes up
    expect(one.normals[0]).toEqual([0, 0, 1]);

    // one inside of another, turned around the y axis
    const turned = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
    const parts = await parse(page, createGlb({ nodes: [{ mesh: 0, children: [1] }, { mesh: 0, translation: [3, 0, 0], rotation: turned }], roots: [0], meshes: [square] }));
    expect(parts.positions).toHaveLength(8);
    expect(parts.positions[0]).toEqual([-0.5, -0.25, 0]);
    expect(parts.positions[4]).toEqual([0.5, -0.25, 0.25]);
    expect(parts.normals[4]).toEqual([1, 0, 0]);
    expect(isOutside(parts)).toBe(true);

    const mirrored = await parse(page, createGlb({ nodes: [{ mesh: 0, scale: [-1, 1, 1] }], meshes: [square] }));
    expect(isOutside(mirrored)).toBe(true);
});

test('a .glb can have small integers, no index, no normals, and parts without texture coordinates', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const { NORMAL, TEXCOORD_0, ...plain } = square;
    const bytes = { ...square, TEXCOORD_0: { values: TEXCOORD_0.map((uv) => uv.map((value) => value * 255)), type: 5121, normalized: true } };
    const triangle = { POSITION: [[-1, -1, 0], [1, -1, 0], [1, 1, 0]] };
    const result = await parse(page, createGlb({ nodes: [{ mesh: 0 }, { mesh: 1 }], meshes: [bytes, triangle] }));
    expect(result.uvs).toEqual([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0], [0, 0], [0, 0]]);
    expect(result.normals.every(([x, y, z]) => !x && !y && z === 1)).toBe(true);
    expect(result.index).toEqual([0, 1, 2, 0, 2, 3, 4, 5, 6]);

    expect((await parse(page, createGlb({ nodes: [{ mesh: 0 }], meshes: [plain] }))).uvs).toBeUndefined();
});

test('a .glb with bones has the pose of the file', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const turned = [0, Math.SQRT1_2, 0, Math.SQRT1_2]; // the bone looks at +x
    const skinned = { ...square, JOINTS_0: { values: square.POSITION.map(() => [0, 0, 0, 0]), type: 5121 }, WEIGHTS_0: square.POSITION.map(() => [1, 0, 0, 0]) };
    const result = await parse(page, createGlb({ nodes: [{ mesh: 0, skin: 0 }, { rotation: turned, translation: [0, 4, 0] }], meshes: [skinned], skin: { joints: [1], matrices: [identity] } }));
    expect(result.positions[0]).toEqual([0, -0.5, 0.5]);
    expect(result.normals[0]).toEqual([1, 0, 0]);
});

test('the .glb files that can not be used say why, and nothing is asked to other servers', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const requests = [];
    page.on('request', (request) => requests.push(request.url()));
    const make = (others) => createGlb({ nodes: [{ mesh: 0 }], meshes: [square], ...others });
    expect((await parse(page, make({ buffers: [{ byteLength: 200, uri: 'https://example.com/mesh.bin' }] }))).error).toContain('other files');
    expect((await parse(page, make({ extensionsUsed: ['KHR_draco_mesh_compression'], extensionsRequired: ['KHR_draco_mesh_compression'] }))).error).toContain('compressed with Draco');
    expect((await parse(page, createGlb({ nodes: [{}], meshes: [] }))).error).toContain('does not have a mesh');
    expect((await parse(page, Buffer.from('this is not a model'))).error).toBeTruthy();
    // the images of its materials are not read
    const painted = createGlb({ nodes: [{ mesh: 0 }], meshes: [{ ...square, material: 0 }], images: [{ uri: 'https://example.com/a.png' }], textures: [{ source: 0 }],
        materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }] });
    expect((await parse(page, painted)).positions).toHaveLength(4);
    expect(requests.filter((url) => url.includes('example.com'))).toEqual([]);
});

test('a model is chosen, seen, and changed by another one', async ({ editor, page }) => {
    await editor.open('checkers.json');
    await page.locator('#drop_mesh').scrollIntoViewIfNeeded();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#drop_mesh').click()]);
    await chooser.setFiles({ name: 'mine.GLB', mimeType: '', buffer: createGlb({ nodes: [{ mesh: 0 }], meshes: [square] }) });
    await expect.poll(() => page.evaluate(() => vik.app.shows_model)).toBe(true);
    await editor.expectCompiled();
    await page.locator('#box').click();
    expect(await page.evaluate(() => vik.app.shows_model)).toBe(false);
    await page.locator('#drop_mesh').click(); // it is there, so nothing is asked
    expect(await page.evaluate(() => vik.app.shows_model)).toBe(true);

    // a broken one does not remove it
    await page.locator('#model_file_input').setInputFiles({ name: 'bad.glb', mimeType: '', buffer: Buffer.from('nothing') });
    await expect(page.getByText('bad.glb could not be used')).toBeVisible();
    await page.getByRole('button', { name: 'Ok' }).click();
    expect(await page.evaluate(() => vik.app.shows_model)).toBe(true);
    await page.locator('#model_file_input').setInputFiles({ name: 'mine.fbx', mimeType: '', buffer: Buffer.from('nothing') });
    await expect(page.getByText('Only .glb and .obj')).toBeVisible();
    await page.getByRole('button', { name: 'Ok' }).click();

    // without texture coordinates it is seen, and the person knows it
    const { TEXCOORD_0, ...plain } = square;
    await page.locator('#model_file_input').setInputFiles({ name: 'plain.glb', mimeType: '', buffer: createGlb({ nodes: [{ mesh: 0 }], meshes: [plain] }) });
    await expect(page.locator('#no_uvs')).toBeVisible();
    await editor.expectCompiled();

    // and it is there with the other renderer
    await page.evaluate((id) => vik.app.setRenderer(id), editor.renderer === 'three' ? 'three-nodes' : 'three');
    expect(await page.evaluate(() => vik.app.shows_model)).toBe(true);
    expect(editor.errors).toEqual([]);
});

for (const [name, file, buffer] of [['.glb', 'mine.glb', createGlb({ nodes: [{ mesh: 0 }], meshes: [square] })], ['.obj', 'mine.obj', obj]]) {
    test(`a graph can be saved with its ${name}`, async ({ editor, page }) => {
        await editor.open('checkers.json');
        await addModel(page, buffer, file);
        await page.locator('#download_code').click();
        const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('dialog', { name: 'Download' }).getByRole('button', { name: 'Download' }).click()]);
        const saved = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
        expect(saved.model.type).toBe(name.slice(1));
        expect(Buffer.from(saved.model.data, 'base64').equals(buffer)).toBe(true);
        // only there
        expect(await page.evaluate(() => 'model' in vik.app.getContent())).toBe(false);

        // without it
        await page.locator('#download_code').click();
        await page.locator('#download_model').uncheck();
        const [other] = await Promise.all([page.waitForEvent('download'), page.getByRole('dialog', { name: 'Download' }).getByRole('button', { name: 'Download' }).click()]);
        expect(JSON.parse(fs.readFileSync(await other.path(), 'utf8')).model).toBeUndefined();

        // in another visit
        const drop = (content) => page.evaluate((content) => {
            const data = new DataTransfer();
            data.items.add(new File([JSON.stringify(content)], 'graph.json'));
            document.getElementById('graph').dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
        }, content);
        await editor.open('empty_graph.json');
        await drop({ ...saved, model: undefined });
        await expect.poll(() => page.evaluate(() => vik.app.view.mesh)).toBe('lee');
        await drop(saved);
        await expect.poll(() => page.evaluate(() => vik.app.shows_model)).toBe(true);
        expect(await page.evaluate(() => vik.app.history.can_undo)).toBe(true);

        // one that is wrong is not used, and the graph is opened
        await drop({ ...saved, model: { type: 'glb', data: 'AAAA' } });
        await expect(page.getByText('The model of the graph could not be used')).toBeVisible();
    });
}
