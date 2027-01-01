// The Export popup. What it gives is run outside of the editor, and has to look like the preview.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { test, expect, exportFile } from './editor.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer === 'ez'));

// With the index at the end, like any program that opens a .zip
function unzip(data) {
    const files = {};
    const end = data.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
    let at = data.readUInt32LE(end + 16);
    for (let i = 0; i < data.readUInt16LE(end + 10); ++i) {
        const size = data.readUInt32LE(at + 20), length = data.readUInt16LE(at + 28), start = data.readUInt32LE(at + 42);
        const name = data.toString('utf8', at + 46, at + 46 + length);
        const from = start + 30 + data.readUInt16LE(start + 26) + data.readUInt16LE(start + 28);
        files[name] = zlib.inflateRawSync(data.subarray(from, from + size));
        expect(zlib.crc32(files[name]), name).toBe(data.readUInt32LE(at + 16));
        at += 46 + length;
    }
    return files;
}

const types = { html: 'text/html', js: 'text/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', obj: 'text/plain' };
const cdn = /^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.\d+\.0\//;

// Opens the files as a page of their own, with three.js from node_modules. Returns a picture of it
async function run(context, files, size) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.route(cdn, (route) => route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' },
        body: fs.readFileSync(path.join('node_modules/three', route.request().url().replace(cdn, ''))) }));
    await page.route('http://127.0.0.1:4999/**', (route) => {
        const name = new URL(route.request().url()).pathname.slice(1);
        if (name === 'favicon.ico') return route.fulfill({ status: 204 });
        return files[name] ? route.fulfill({ contentType: types[name.split('.').pop()], body: files[name] }) : route.fulfill({ status: 404 });
    });
    await page.setViewportSize(size);
    await page.goto('http://127.0.0.1:4999/index.html');
    await expect.poll(() => errors.length || page.locator('canvas').count()).toBeTruthy();
    await page.waitForTimeout(2500); // the first frames can still be compiling
    const image = await page.screenshot();
    expect(errors).toEqual([]);
    await page.close();
    return image;
}

// Average difference between two pictures, from 0 to 255, in small squares
function compare(page, images) {
    return page.evaluate(async (images) => {
        const [a, b] = await Promise.all(images.map(async (data) => {
            const image = new Image();
            image.src = `data:image/png;base64,${data}`;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 32;
            const context = canvas.getContext('2d');
            context.imageSmoothingQuality = 'high';
            context.drawImage(image, 0, 0, 32, 32);
            return context.getImageData(0, 0, 32, 32).data;
        }));
        return a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / (32 * 32 * 3);
    }, images.map((image) => image.toString('base64')));
}

// The preview alone, without the grid
async function takePreview(page) {
    const result = await page.evaluate(async () => {
        vik.app.view.show_grid = false;
        await vik.app.settle();
        const canvas = document.getElementById('preview_canvas');
        const size = { width: canvas.clientWidth, height: canvas.clientHeight };
        return new Promise((resolve) => requestAnimationFrame(() => resolve({ size, data: canvas.toDataURL().split(',')[1] })));
    });
    return { size: result.size, image: Buffer.from(result.data, 'base64') };
}

const all = { scope: 'scene', images: true, environment: true, controls: true, vite: false, single: false };

// with images, a cubemap, a mesh made with code, copies of it, and the pool
for (const graph of ['lee.json', 'reflection.json', 'instancing_grid.json', 'mossy_bricks.json', 'stylized_water.json']) {
    test(`the scene of ${graph} looks like the preview`, async ({ editor, page, context }) => {
        await editor.open(graph);
        // the two pictures are not taken at the same time, so nothing can move
        await page.evaluate(() => {
            for (const time of testGraph.findNodesByType('constants/Time')) {
                const still = LiteGraph.createNode('constants/Number');
                still.properties.value = 2;
                testGraph.add(still);
                for (const id of [...(time.outputs[0].links || [])]) {
                    const { target_id, target_slot } = testGraph.links[id];
                    still.connect(0, testGraph.getNodeById(target_id), target_slot);
                }
                testGraph.remove(time);
            }
            vik.app.compile(true, true);
        });
        await editor.expectCompiled();
        const preview = await takePreview(page);
        const files = unzip((await exportFile(page, all)).data);
        expect(Object.keys(files)).toEqual(expect.arrayContaining(['index.html', 'main.js', 'textures.js']));
        const scene = await run(context, files, preview.size);
        await test.info().attach('preview', { body: preview.image, contentType: 'image/png' });
        await test.info().attach('scene', { body: scene, contentType: 'image/png' });
        expect(await compare(page, [preview.image, scene])).toBeLessThan(2);
    });
}

test('a scene can be only one file', async ({ editor, page, context }) => {
    await editor.open('lee.json');
    await editor.expectCompiled();
    const preview = await takePreview(page);
    const { name, data } = await exportFile(page, { ...all, single: true });
    expect(name).toBe('index.html');
    expect(await compare(page, [preview.image, await run(context, { 'index.html': data }, preview.size)])).toBeLessThan(6);
});

test('an animated scene moves', async ({ editor, page, context }) => {
    await editor.open('animated_material.json');
    const files = unzip((await exportFile(page, all)).data);
    await run(context, files, { width: 300, height: 300 }); // without errors
    if (files['shader.three.js']) expect(files['main.js'].toString()).toContain('u_time.value = time');
});

test('without images or environment the scene also runs', async ({ editor, page, context }) => {
    await editor.open('lee.json');
    const files = unzip((await exportFile(page, { ...all, images: false, environment: false, controls: false })).data);
    expect(Object.keys(files).filter((name) => name.startsWith('textures/'))).toEqual([]);
    expect(files['main.js'].toString()).not.toContain('OrbitControls');
    await run(context, files, { width: 300, height: 300 });
});

test('the material has its images, in files or inside of it', async ({ editor, page }) => {
    await editor.open('lee.json');
    const { name, data } = await exportFile(page, { images: true, graph: true, single: false });
    expect(name).toBe('material.zip');
    const files = unzip(data);
    expect(files['textures/lee.jpg'].equals(fs.readFileSync('assets/textures/texture/lee.jpg'))).toBe(true);
    expect(JSON.parse(files['graph.json']).nodes.length).toBeGreaterThan(1);
    expect(files['textures.js'].toString()).toContain("u_lee_texture: new URL('./textures/lee.jpg', import.meta.url).href");
    const single = await exportFile(page, { images: true, single: true });
    expect(single.name).toMatch(/^(material|shader)\.three\.js$/);
    const loaded = await page.evaluate(async (content) => {
        const module = await import(URL.createObjectURL(new Blob([content], { type: 'text/javascript' })));
        const textures = await module.loadTextures(module.urls);
        module.createMaterial(textures);
        return textures.u_lee_texture.image.width;
    }, single.data.toString());
    expect(loaded).toBeGreaterThan(1);
});

test('the popup shows the files, and remembers the choices', async ({ editor, page }) => {
    await editor.open('lee.json');
    await page.locator('#export_code').click();
    await expect(page.locator('#export_environment')).toHaveCount(0);
    await page.locator('#export_scope_scene').check();
    await page.locator('#export_vite').check();
    const tab = (name) => page.locator('#export_files').getByRole('tab', { name, exact: true });
    await tab('package.json').click();
    await expect(page.locator('#export_text')).toContainText('"vite"');
    await tab('textures/lee.jpg').click();
    await expect(page.locator('#export img')).toBeVisible();
    await expect(page.locator('#export_copy')).toBeDisabled();
    await page.locator('#export_single').check();
    await expect(page.locator('#export_vite')).toBeDisabled();
    await expect(page.locator('#export_files').getByRole('tab')).toHaveText(['index.html']);
    await page.reload();
    await page.locator('#export_code').click();
    await expect(page.locator('#export_scope_scene')).toBeChecked();
    await expect(page.locator('#export_single')).toBeChecked();
});

test('the kind can be changed in the popup', async ({ editor, page, renderer }) => {
    editor.changes_renderer = true;
    await editor.open('lee.json');
    await page.locator('#export_code').click();
    const names = { three: 'shader.three.js', 'three-nodes': 'material.three.js' };
    const other = renderer === 'three' ? 'three-nodes' : 'three';
    await expect(page.locator('#export_files')).toContainText(names[renderer]);
    await page.locator('#export_kind').selectOption(other);
    await expect(page.locator('#export_files')).toContainText(names[other]);
    await expect(page.locator('#renderer_select')).toHaveValue(other);
});
