// The Export popup. What it gives is run outside of the editor, and has to look like the preview.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { test, expect, exportFile } from './editor.mjs';
import { addModel, createGlb, square } from './glb.mjs';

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

const types = { html: 'text/html', js: 'text/javascript', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', obj: 'text/plain', glb: 'model/gltf-binary', hdr: 'application/octet-stream' };
const cdn = /^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.\d+\.0\//;

// Opens the files as a page of their own, with three.js from node_modules. Returns a picture of it: the first one that is like
// `expected`, or the last one if none is. The first frames can still be compiling
async function run(context, files, size, expected = null) {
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
    if (!expected) await page.waitForLoadState('networkidle');
    if (!expected) await page.evaluate(async () => { for (let i = 0; i < 60; ++i) await new Promise(requestAnimationFrame); });
    let image = await page.screenshot();
    for (const end = Date.now() + 10000; expected && !errors.length && Date.now() < end;) {
        if (await compare(page, [expected.image, image]) < expected.limit) break;
        await page.waitForTimeout(100);
        image = await page.screenshot();
    }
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
        vik.app.preview.view.show_grid = false;
        await vik.app.settle();
        for (let i = 0; i < 2; ++i) await new Promise(requestAnimationFrame); // until it is drawn without the grid
        const canvas = document.getElementById('preview_canvas');
        const size = { width: canvas.clientWidth, height: canvas.clientHeight };
        return new Promise((resolve) => requestAnimationFrame(() => {
            vik.app.preview.render(); // it can only be read just after it is drawn
            resolve({ size, data: canvas.toDataURL().split(',')[1] });
        }));
    });
    return { size: result.size, image: Buffer.from(result.data, 'base64') };
}

// Instead of Time, because the two pictures are not taken at the same time
function stopTime(page) {
    return page.evaluate(() => {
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
        vik.app.compiler.compile(true, true);
    });
}

const all = { format: 'scene', single: false, images: true, vite: false, environment: true, controls: true };

// with images, a cubemap, a mesh made with code, copies of it, and the pool
for (const graph of ['snow.json', 'reflection.json', 'instancing_grid.json', 'mossy_bricks.json', 'stylized_water.json']) {
    test(`the scene of ${graph} looks like the preview`, async ({ editor, page, context }) => {
        await editor.open(graph);
        await stopTime(page);
        await editor.expectCompiled();
        const preview = await takePreview(page);
        const files = unzip((await exportFile(page, all)).data);
        expect(Object.keys(files)).toEqual(expect.arrayContaining(['index.html', 'main.js', 'textures.js']));
        const scene = await run(context, files, preview.size, { image: preview.image, limit: 2 });
        await test.info().attach('preview', { body: preview.image, contentType: 'image/png' });
        await test.info().attach('scene', { body: scene, contentType: 'image/png' });
        expect(await compare(page, [preview.image, scene])).toBeLessThan(2);
    });
}

// Changes what the export has to write
async function setLight(page) {
    await page.evaluate(async () => {
        vik.app.setEnvironment('studio.jpg');
        Object.assign(vik.app.document.scene_properties, { environment_intensity: 1.6, environment_rotation: 70, tone_mapping: 'AgX' });
        await vik.app.settle();
    });
    await page.waitForTimeout(500); // the materials are compiled again with it
}

for (const single of [false, true]) {
    test(`the scene has the light of the .hdr and the tone mapping, ${single ? 'in one file' : 'in files'}`, async ({ editor, page, context, renderer }) => {
        test.skip(renderer !== 'three-nodes');
        await editor.open('chrome.json');
        await setLight(page);
        const preview = await takePreview(page);
        const { data } = await exportFile(page, { ...all, single });
        const files = single ? { 'index.html': data } : unzip(data);
        if (!single) expect(Object.keys(files)).toContain('textures/studio.hdr');
        const image = await run(context, files, preview.size, { image: preview.image, limit: 6 });
        expect(await compare(page, [preview.image, image])).toBeLessThan(6);
    });
}

test('the raw shader exports the normal image of the .hdr', async ({ editor, page, context, renderer }) => {
    test.skip(renderer !== 'three');
    await editor.open('chrome.json');
    await setLight(page);
    const preview = await takePreview(page);
    const files = unzip((await exportFile(page, all)).data);
    expect(Object.keys(files)).toContain('textures/studio/px.jpg');
    expect(String(files['stage.js'])).not.toMatch(/HDRLoader|tone_mapping/);
    expect(await compare(page, [preview.image, await run(context, files, preview.size, { image: preview.image, limit: 6 })])).toBeLessThan(6);
});

test('a scene can be only one file', async ({ editor, page, context }) => {
    await editor.open('snow.json');
    await editor.expectCompiled();
    const preview = await takePreview(page);
    const { name, data } = await exportFile(page, { ...all, single: true });
    expect(name).toBe('index.html');
    expect(await compare(page, [preview.image, await run(context, { 'index.html': data }, preview.size, { image: preview.image, limit: 6 })])).toBeLessThan(6);
});

test('an animated scene moves', async ({ editor, page, context }) => {
    await editor.open('lava.json');
    const files = unzip((await exportFile(page, all)).data);
    await run(context, files, { width: 300, height: 300 }); // without errors
    if (files['shader.three.js']) expect(files['main.js'].toString()).toContain('u_time.value = time');
});

test('the scene runs with the skybox and without it', async ({ editor, page, context, renderer }) => {
    await editor.open('wood.json');
    for (const show_skybox of [false, true]) {
        await page.evaluate((show_skybox) => { vik.app.preview.view.show_skybox = show_skybox; }, show_skybox);
        for (const [format, vite] of [['scene', false], ['scene', true], ['react', true]]) {
            const files = unzip((await exportFile(page, { ...all, format, vite })).data);
            const text = Object.entries(files).filter(([name]) => /\.jsx?$/.test(name)).map(([, data]) => data.toString()).join('\n');
            // the raw shader has its own light, so the environment is only what is behind
            expect(text.includes('addEnvironment'), `${show_skybox} ${format} ${vite}`).toBe(renderer === 'three-nodes' || show_skybox);
            expect(/scene\.background = |skybox/.test(text), `${show_skybox} ${format} ${vite}`).toBe(show_skybox);
            if (!vite) await run(context, files, { width: 300, height: 300 }); // without errors
        }
    }
});

test('without images or environment the scene also runs', async ({ editor, page, context }) => {
    await editor.open('snow.json');
    const files = unzip((await exportFile(page, { ...all, images: false, environment: false, controls: false })).data);
    expect(Object.keys(files).filter((name) => name.startsWith('textures/'))).toEqual([]);
    expect(files['main.js'].toString()).not.toContain('OrbitControls');
    await run(context, files, { width: 300, height: 300 });
});

test('the material has its images, in files or inside of it', async ({ editor, page }) => {
    await editor.open('snow.json');
    const { name, data } = await exportFile(page, { images: true, graph: true, single: false });
    expect(name).toBe('material.zip');
    const files = unzip(data);
    expect(files['textures/snow.jpg'].equals(fs.readFileSync('assets/textures/texture/snow.jpg'))).toBe(true);
    expect(JSON.parse(files['graph.json']).nodes.length).toBeGreaterThan(1);
    expect(files['textures.js'].toString()).toContain("u_snow_texture: new URL('./textures/snow.jpg', import.meta.url).href");
    const single = await exportFile(page, { images: true, single: true });
    expect(single.name).toMatch(/^(material|shader)\.three\.js$/);
    const loaded = await page.evaluate(async (content) => {
        const module = await import(URL.createObjectURL(new Blob([content], { type: 'text/javascript' })));
        const textures = await module.loadTextures(module.urls);
        module.createMaterial(textures);
        return textures.u_snow_texture.image.width;
    }, single.data.toString());
    expect(loaded).toBeGreaterThan(1);
});

test('the popup shows the files, and remembers the choices', async ({ editor, page }) => {
    await editor.open('snow.json');
    await page.locator('#export_code').click();
    await expect(page.locator('#export_environment')).toHaveCount(0);
    await page.locator('#export_format_scene').check();
    await page.locator('#export_vite').check();
    const tab = (name) => page.locator('#export_files').getByRole('tab', { name, exact: true });
    await tab('package.json').click();
    await expect(page.locator('#export_text')).toContainText('"vite"');
    await tab('textures/snow.jpg').click();
    await expect(page.locator('#export img')).toBeVisible();
    await expect(page.locator('#export_copy')).toBeDisabled();
    await page.locator('#export_single').check();
    await expect(page.locator('#export_vite')).toBeDisabled();
    await expect(page.locator('#export_files').getByRole('tab')).toHaveText(['index.html']);
    await page.reload();
    await page.locator('#export_code').click();
    await expect(page.locator('#export_format_scene')).toBeChecked();
    await expect(page.locator('#export_single')).toBeChecked();
});

test('the kind can be changed in the popup', async ({ editor, page, renderer }) => {
    editor.changes_renderer = true;
    await editor.open('snow.json');
    await page.locator('#export_code').click();
    const names = { three: 'shader.three.js', 'three-nodes': 'material.three.js' };
    const other = renderer === 'three' ? 'three-nodes' : 'three';
    await expect(page.locator('#export_files')).toContainText(names[renderer]);
    await page.locator('#export_kind').selectOption(other);
    await expect(page.locator('#export_files')).toContainText(names[other]);
    await expect(page.locator('#renderer_select')).toHaveValue(other);
});

// Builds an exported npm project, with the packages of this one
async function buildProject(files, name) {
    const root = test.info().outputPath(name);
    for (const [file, data] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
        fs.writeFileSync(path.join(root, file), data);
    }
    await build({ root, configFile: false, plugins: [react()], logLevel: 'error', build: { minify: false } });
    const dist = path.join(root, 'dist');
    return Object.fromEntries(fs.readdirSync(dist, { recursive: true }).filter((file) => fs.statSync(path.join(dist, file)).isFile())
        .map((file) => [file.replace(/\\/g, '/'), fs.readFileSync(path.join(dist, file))]));
}

for (const single of [false, true]) {
    test(`the scene of a .glb looks like the preview${single ? ', in one file' : ''}`, async ({ editor, page, context }) => {
        await editor.open('checkers.json');
        await stopTime(page);
        // it is not symmetric, so it would be seen if it is turned around
        await addModel(page, createGlb({ nodes: [{ mesh: 0 }, { mesh: 0, translation: [3, 1, 0], scale: [0.5, 2, 1] }], meshes: [square] }));
        await editor.expectCompiled();
        const preview = await takePreview(page);
        const { data } = await exportFile(page, { ...all, single });
        const files = single ? { 'index.html': data } : unzip(data);
        if (!single) expect(Object.keys(files)).toEqual(expect.arrayContaining(['mesh.glb', 'geometry.js']));
        const scene = await run(context, files, preview.size, { image: preview.image, limit: 2 });
        fs.writeFileSync(test.info().outputPath('preview.png'), preview.image);
        fs.writeFileSync(test.info().outputPath('scene.png'), scene);
        expect(await compare(page, [preview.image, scene])).toBeLessThan(2);
    });
}

for (const graph of ['snow.json', 'instancing_grid.json', 'stylized_water.json']) {
    test(`the React component of ${graph} looks like the preview`, async ({ editor, page, context }) => {
        await editor.open(graph);
        await stopTime(page);
        await editor.expectCompiled();
        const preview = await takePreview(page);
        const files = unzip((await exportFile(page, { ...all, format: 'react', vite: true })).data);
        expect(Object.keys(files)).toEqual(expect.arrayContaining(['GraphMaterial.jsx', 'App.jsx', 'main.jsx', 'package.json', 'vite.config.js']));
        const scene = await run(context, await buildProject(files, 'react'), preview.size, { image: preview.image, limit: 2 });
        fs.writeFileSync(test.info().outputPath('preview.png'), preview.image);
        fs.writeFileSync(test.info().outputPath('scene.png'), scene);
        expect(await compare(page, [preview.image, scene])).toBeLessThan(2);
    });
}

test('the React project has the light and the tone mapping', async ({ editor, page, context, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    await editor.open('chrome.json');
    await setLight(page);
    const preview = await takePreview(page);
    const files = unzip((await exportFile(page, { ...all, format: 'react', vite: true })).data);
    const image = await run(context, await buildProject(files, `hdr-${test.info().project.name}`), preview.size, { image: preview.image, limit: 6 });
    expect(await compare(page, [preview.image, image])).toBeLessThan(6);
});

test('the React component alone is only the material', async ({ editor, page }) => {
    await editor.open('snow.json');
    const files = unzip((await exportFile(page, { format: 'react', images: true, vite: false })).data);
    expect(Object.keys(files)).not.toContain('App.jsx');
    expect(files['textures.js'].toString()).not.toContain('environment_urls');
    expect((await exportFile(page, { format: 'react', images: true, single: true })).name).toBe('GraphMaterial.jsx');
});

test('StackBlitz gets a project that is only text', async ({ editor, page, context }) => {
    await editor.open('snow.json');
    let body = null;
    await context.route('https://stackblitz.com/**', (route) => {
        body = route.request().postDataBuffer().toString();
        return route.fulfill({ contentType: 'text/html', body: 'ok' });
    });
    await page.locator('#export_code').click();
    await page.locator('#export_format_material').check();
    await expect(page.locator('#export_stackblitz')).toHaveCount(0);
    await page.locator('#export_format_scene').check();
    await expect(page.locator('#export_stackblitz')).toBeEnabled();
    const [popup] = await Promise.all([context.waitForEvent('page'), page.locator('#export_stackblitz').click()]);
    await popup.waitForURL('https://stackblitz.com/run');
    const fields = Object.fromEntries([...body.matchAll(/name="(.+?)"\r\n\r\n([^]*?)\r\n--/g)].map(([, name, value]) => [name, value]));
    expect(fields['project[template]']).toBe('node');
    expect(JSON.parse(fields['project[files][package.json]']).dependencies.three).toMatch(/^\^0\.\d+\.0$/);
    expect(fields['project[files][textures.js]']).toContain('data:image/jpeg;base64,');
    expect(Object.keys(fields).filter((name) => /\.(jpg|obj)\]$/.test(name))).toEqual([]);
});

// The .glb is opened in a scene with the same light as the preview
function openGlb(page, data, { width, height }) {
    return page.evaluate(async ({ data, width, height }) => {
        const THREE = await import('three/webgpu');
        const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
        const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
        const { scene: model } = await new GLTFLoader().parseAsync(bytes.buffer, '');
        const renderer = new THREE.WebGPURenderer({ antialias: true, forceWebGL: true });
        await renderer.init();
        renderer.setSize(width, height);
        renderer.setClearColor(0x333333);
        const scene = new THREE.Scene();
        model.position.y = 0.5;
        const light = new THREE.DirectionalLight(0xffffff, Math.PI);
        light.position.set(1, 1.5, 1);
        light.target.position.set(0, 0.5, 0);
        scene.add(model, light, light.target, new THREE.AmbientLight(0xffffff, 0.1039));
        const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
        camera.position.set(0, 0.5, 2);
        await renderer.compileAsync(scene, camera);
        renderer.render(scene, camera);
        const image = renderer.domElement.toDataURL().split(',')[1];
        let material;
        model.traverse((object) => { material ??= object.material; });
        return { image, type: material.type, maps: Object.keys(material).filter((name) => material[name]?.isTexture) };
    }, { data: data.toString('base64'), width, height });
}

test.describe('the .glb', () => {
    test.beforeEach(({ renderer }) => test.skip(renderer !== 'three-nodes'));

    // a mesh with normal maps, a pattern in the coordinates of a sphere, and the position in the world
    for (const [graph, mesh, limit] of [['snow.json', null, 4], ['mossy_bricks.json', null, 4], ['mossy_bricks.json', 'sphere', 4], ['material.json', 'torus', 4]]) {
        test(`${graph} looks like the preview, ${mesh || 'with its mesh'}`, async ({ editor, page }) => {
            await editor.open(graph);
            await stopTime(page);
            await page.evaluate((mesh) => {
                testGraph.material = 'standard';
                if (mesh) vik.app.preview.setMesh(mesh);
                Object.assign(vik.app.preview.view, { show_skybox: false, show_environment: false, show_grid: false });
                vik.app.document.scene_properties.light_dir_x = vik.app.document.scene_properties.light_dir_y = vik.app.document.scene_properties.light_dir_z = 1;
                vik.app.document.scene_properties.color = '#ffffff';
                vik.app.compiler.compile(true, true);
            }, mesh);
            await editor.expectCompiled();
            const preview = await takePreview(page);
            const { name, data } = await exportFile(page, { format: 'glb', size: graph === 'snow.json' ? '2048' : '1024' });
            expect(name).toBe('model.glb');
            expect(data.toString('latin1', 0, 4)).toBe('glTF');
            const model = await openGlb(page, data, preview.size);
            fs.writeFileSync(test.info().outputPath('preview.png'), preview.image);
            fs.writeFileSync(test.info().outputPath('model.png'), Buffer.from(model.image, 'base64'));
            const difference = await compare(page, [preview.image, Buffer.from(model.image, 'base64')]);
            test.info().annotations.push({ type: 'difference', description: String(difference) });
            expect(difference, model.maps.join()).toBeLessThan(limit);
        });
    }

    // a diagonal, so a direction that is turned around is another image
    test('keeps the anisotropy and its angle', async ({ editor, page }) => {
        await editor.open('gold.json');
        await page.evaluate(() => {
            testGraph.material = 'physical';
            vik.app.preview.setMesh('sphere');
            Object.assign(vik.app.preview.view, { show_skybox: false, show_environment: false, show_grid: false });
            vik.app.document.scene_properties.light_dir_x = vik.app.document.scene_properties.light_dir_y = vik.app.document.scene_properties.light_dir_z = 1;
            const output = testGraph.findNodesByType('core/Output')[0];
            for (const [input, value] of [['anisotropy', 0.9], ['anisotropy angle', 45]]) {
                const number = LiteGraph.createNode('constants/Number');
                testGraph.add(number);
                number.properties.value = value;
                number.connect(0, output, output.findInputSlot(input));
            }
            vik.app.compiler.compile(true, true);
        });
        const { fragment } = await editor.expectCompiled();
        expect(fragment).toContain('material.anisotropyNode = ');
        const preview = await takePreview(page);
        const { data } = await exportFile(page, { format: 'glb', size: '1024' });
        const model = await openGlb(page, data, preview.size);
        fs.writeFileSync(test.info().outputPath('preview.png'), preview.image);
        fs.writeFileSync(test.info().outputPath('model.png'), Buffer.from(model.image, 'base64'));
        expect(model.maps).toContain('anisotropyMap');
        const difference = await compare(page, [preview.image, Buffer.from(model.image, 'base64')]);
        expect(difference).toBeLessThan(1);
    });

    test('says what it can not have', async ({ editor, page }) => {
        await editor.open('wobbly_ball.json');
        await page.locator('#export_code').click();
        await page.locator('#export_format_glb').check();
        await expect(page.locator('#export_notes')).toContainText('It does not move');
        await expect(page.locator('#export_notes')).toContainText('The vertices are not moved');
        await expect(page.locator('#export_copy')).toBeDisabled();
        await page.getByRole('button', { name: 'Close', exact: true }).click();
        await editor.open('stylized_water.json');
        await page.locator('#export_code').click();
        await expect(page.locator('#export_error')).toContainText('SceneDepth');
        await expect(page.locator('#export_download')).toBeDisabled();
    });
});

test('the .glb is only for node materials', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three');
    await editor.open('snow.json');
    await page.locator('#export_code').click();
    await expect(page.locator('#export_format_glb')).toBeDisabled();
});

// ---- Post-processes

const preview = { limit: 2 };
const onlyNodes = (renderer) => test.skip(renderer !== 'three-nodes', 'only the node materials have them');

// The preview with the post-processes, and without them
async function takeBoth(page) {
    const image = await takePreview(page);
    await page.evaluate(() => vik.app.preview.toggle('show_postprocess'));
    const without = await takePreview(page);
    await page.evaluate(() => vik.app.preview.toggle('show_postprocess'));
    return { ...image, without: without.image };
}

// It is like the preview, and not like the preview without them
async function expectEffect(page, { image, without }, scene) {
    fs.writeFileSync(test.info().outputPath('preview.png'), image);
    fs.writeFileSync(test.info().outputPath('scene.png'), scene);
    const difference = await compare(page, [image, scene]);
    expect(difference).toBeLessThan(preview.limit);
    expect(difference, 'the effect is not seen').toBeLessThan(await compare(page, [without, scene]) / 2);
}

for (const [graph, single] of [['outline.json', false], ['pixelate.json', true], ['chromatic_aberration.json', false], ['vignette.json', true]]) {
    test(`the scene of the post-process ${graph} looks like the preview${single ? ', in one file' : ''}`, async ({ editor, page, context, renderer }) => {
        onlyNodes(renderer);
        await editor.open(graph);
        await stopTime(page);
        await editor.expectCompiled();
        const both = await takeBoth(page);
        const { data } = await exportFile(page, { ...all, single });
        const files = single ? { 'index.html': data } : unzip(data);
        if (!single) expect(Object.keys(files)).toEqual(expect.arrayContaining(['pipeline.js', 'effects/GraphEffect.js', 'material.three.js']));
        await expectEffect(page, both, await run(context, files, both.size, { image: both.image, ...preview }));
    });
}

test('a post-process without a material under it has the grey one', async ({ editor, page, context, renderer }) => {
    onlyNodes(renderer);
    await editor.open('empty_postprocess.json');
    const { size, image } = await takePreview(page);
    const files = unzip((await exportFile(page, all)).data);
    expect(await compare(page, [image, await run(context, files, size, { image, ...preview })])).toBeLessThan(preview.limit);
});

for (const format of ['scene', 'react']) {
    test(`the ${format} of a material can have its post-process`, async ({ editor, page, context, renderer }) => {
        onlyNodes(renderer);
        await editor.open('snow.json');
        await page.evaluate(() => vik.app.files.openGraph('outline.json'));
        await editor.expectCompiled();
        const both = await takeBoth(page);
        const files = unzip((await exportFile(page, { ...all, format, vite: format === 'react', postprocess: true })).data);
        expect(Object.keys(files).filter((name) => name.startsWith('effects/'))).toEqual(['effects/GraphEffect.js']);
        const calls = [...files['pipeline.js'].toString().matchAll(/color = create(\w+)/g)].map(([, name]) => name);
        expect(calls).toEqual(['GraphEffect']);
        const built = format === 'react' ? await buildProject(files, 'react') : files;
        await expectEffect(page, both, await run(context, built, both.size, { image: both.image, ...preview }));

        const without = unzip((await exportFile(page, { ...all, format, vite: format === 'react', postprocess: false })).data);
        expect(Object.keys(without).join()).not.toMatch(/effects|pipeline/);
    });
}

test('a material has the file of its post-process next to it, if it is chosen', async ({ editor, page, renderer }) => {
    onlyNodes(renderer);
    await editor.open('lava.json');
    const before = (await exportFile(page)).data.toString();
    await page.locator('#export_code').click();
    await expect(page.locator('#export_postprocess')).toHaveCount(0);
    await expect(page.locator('#export_format_postprocess')).toHaveCount(0);
    await page.locator('#w2ui-popup').getByRole('button', { name: 'Close', exact: true }).click();
    await page.evaluate(() => vik.app.files.openGraph('empty_postprocess.json'));
    await addTint(page);
    expect((await exportFile(page, { postprocess: false })).data.toString()).toBe(before);
    const files = unzip((await exportFile(page, { postprocess: true, images: true, graph: true })).data);
    expect(Object.keys(files).filter((name) => !name.startsWith('textures/'))).toEqual(['material.three.js', 'postprocess.js', 'textures.js', 'graph.json']);
    expect(files['textures.js'].toString()).toMatch(/export const urls = [^]*export const postProcess_urls = /);
    expect(JSON.parse(files['graph.json'])).toMatchObject({ format: 2, post_process: { kind: 'postprocess' } });
    // in one file, each one has its own images
    const single = unzip((await exportFile(page, { postprocess: true, images: true, single: true })).data);
    expect(Object.keys(single)).toEqual(['material.three.js', 'postprocess.js']);
    expect(single['material.three.js'].toString()).not.toContain('postProcess_urls');
    expect(single['postprocess.js'].toString()).toContain('postProcess_urls');
    await page.locator('#export_code').click();
    await page.locator('#export_format_glb').check();
    await expect(page.locator('#export_notes')).toContainText('The post-process is not in it', { timeout: 15000 });
});

// An image, and a number that can be changed from outside
function addTint(page) {
    return page.evaluate(async () => {
        const { graph } = vik.app;
        const [color, image, number, mix] = ['postprocess/SceneColor', 'texture/TextureSample', 'constants/Number', 'math/Mix'].map((type) => {
            const node = LiteGraph.createNode(type);
            graph.add(node);
            return node;
        });
        Object.assign(image.properties, { name: 'snow', texture_url: 'assets/textures/texture/snow.jpg' });
        number.properties.value = 0.5;
        number.properties.is_global = true;
        number.properties.global_name = 'amount';
        number.callbackIsGlobal?.();
        color.connect(0, mix, 0);
        image.connect(1, mix, 1);
        number.connect(0, mix, 2);
        mix.connect(0, graph.getOutputNode(), 0);
        vik.app.compiler.compile(true, true);
        await vik.app.settle();
    });
}

// A scene that is not ours, with its own objects and its own effect after the one of the file
const others = (main) => ({
    'index.html': Buffer.from(`<!DOCTYPE html><style>body { margin: 0 } canvas { display: block }</style>
<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js",
"three/webgpu": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.webgpu.js", "three/tsl": "https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.tsl.js",
"three/addons/": "https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/" } }</script>
<body><script type="module" src="./main.js"></script></body>`),
    'main.js': Buffer.from(`import * as THREE from 'three/webgpu';
import { pass, vec4 } from 'three/tsl';
import * as file from './postprocess.js';
${main}
const renderer = new THREE.WebGPURenderer({ antialias: true });
await renderer.init();
renderer.setSize(300, 300);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0.2, 0.4, 0.8);
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 50);
camera.position.z = 4;
for (const x of [-1, 1]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    mesh.position.x = x;
    scene.add(mesh);
}
const draw = await create(renderer, scene, camera);
renderer.setAnimationLoop(draw);
document.body.append(renderer.domElement);
`),
});

test('the file works in the scene of someone else, alone or with other effects', async ({ editor, page, context, renderer }) => {
    onlyNodes(renderer);
    test.slow(); // it opens four pages
    await editor.open('outline.json');
    const exported = await exportFile(page, { format: 'postprocess' });
    expect(exported.name).toBe('postprocess.js');
    const size = { width: 300, height: 300 };
    const draw = (main) => run(context, { ...others(main), 'postprocess.js': exported.data }, size);
    const [plain, alone, own, inverted] = [
        await draw('const create = (renderer, scene, camera) => () => renderer.render(scene, camera);'),
        await draw(`const create = (renderer, scene, camera) => {
            const pipeline = file.createPostProcessPipeline(renderer, scene, camera);
            return () => pipeline.render();
        };`),
        await draw(`const create = (renderer, scene, camera) => {
            const scenePass = pass(scene, camera, { samples: 0 });
            const pipeline = new THREE.RenderPipeline(renderer, file.createPostProcess(scenePass, camera));
            return () => pipeline.render();
        };`),
        await draw(`const create = (renderer, scene, camera) => {
            const scenePass = pass(scene, camera, { samples: 0 });
            const color = vec4(scenePass.rgb.oneMinus(), 1);
            const pipeline = new THREE.RenderPipeline(renderer, file.createPostProcess(scenePass, camera, { color }));
            return () => pipeline.render();
        };`),
    ];
    expect(await compare(page, [plain, alone])).toBeGreaterThan(1); // the lines
    expect(await compare(page, [alone, own])).toBeLessThan(0.1);
    expect(await compare(page, [alone, inverted])).toBeGreaterThan(50);
});

test('the effects of three.js are imported, and their tone mapping is the only one', async ({ editor, page, context, renderer }) => {
    onlyNodes(renderer);
    test.slow(); // it opens four pages
    await editor.open('cinematic.json');
    const exported = await exportFile(page, { format: 'postprocess' });
    const text = exported.data.toString();
    for (const name of ['BloomNode', 'DenoiseNode', 'DepthOfFieldNode', 'FXAANode', 'GTAONode']) expect(text).toMatch(new RegExp(`^import \\{ \\w+ \\} from 'three/addons/tsl/display/${name}\\.js';$`, 'm'));
    expect(text).not.toContain('SMAANode');
    const draw = (main) => run(context, { ...others(main), 'postprocess.js': exported.data }, { width: 300, height: 300 });
    const withPipeline = (before) => draw(`const create = (renderer, scene, camera) => {
        ${before}
        const pipeline = file.createPostProcessPipeline(renderer, scene, camera);
        return () => pipeline.render();
    };`);
    const [plain, alone, mapped, own] = [
        await draw('const create = (renderer, scene, camera) => () => renderer.render(scene, camera);'),
        await withPipeline(''),
        await withPipeline('renderer.toneMapping = THREE.AgXToneMapping;'),
        await draw(`const create = (renderer, scene, camera) => {
            const make = () => {
                const scenePass = pass(scene, camera, { samples: 0 });
                const effect = file.createPostProcess(scenePass, camera);
                return { scenePass, effect, pipeline: new THREE.RenderPipeline(renderer, effect) };
            };
            const first = make(); // what it frees can be made again
            first.pipeline.render();
            for (const item of [first.scenePass, first.effect, first.pipeline]) item.dispose();
            const { pipeline } = make();
            return () => pipeline.render();
        };`),
    ];
    expect(await compare(page, [plain, alone])).toBeGreaterThan(5);
    expect(await compare(page, [alone, mapped])).toBeLessThan(0.1);
    expect(await compare(page, [alone, own])).toBeLessThan(0.1);
});

for (const format of ['scene', 'react', 'react_postprocess']) {
    test(`the effects of three.js are in the ${format}`, async ({ editor, page, context, renderer }) => {
        onlyNodes(renderer);
        await editor.open('cinematic.json');
        await page.evaluate(() => { vik.app.graph.scene_properties.tone_mapping = 'AgX'; }); // the graph has another one
        await editor.expectCompiled();
        const both = await takeBoth(page);
        const { name, data } = await exportFile(page, { ...all, format, ...(format === 'scene' ? { single: true } : { vite: true }), postprocess: true });
        const files = name.endsWith('.html') ? { 'index.html': data } : unzip(data);
        await expectEffect(page, both, await run(context, format === 'scene' ? files : await buildProject(files, 'react'), both.size, { image: both.image, ...preview }));
    });
}

for (const single of [false, true]) {
    test(`a post-process has its images and its values, ${single ? 'in one file' : 'in files'}`, async ({ editor, page, context, renderer }) => {
        onlyNodes(renderer);
        await editor.open('empty_postprocess.json');
        await addTint(page);
        await editor.expectCompiled();
        const { name, data } = await exportFile(page, { format: 'postprocess', images: true, single });
        const files = single ? { [name]: data } : unzip(data);
        expect(Object.keys(files)).toEqual(single ? ['postprocess.js'] : ['postprocess.js', 'textures.js', 'textures/snow.jpg']);
        const draw = (amount) => run(context, { ...others(`import { postProcess_urls } from './${single ? 'postprocess' : 'textures'}.js';
            const create = async (renderer, scene, camera) => {
                const textures = await file.loadPostProcessTextures(postProcess_urls);
                const pipeline = file.createPostProcessPipeline(renderer, scene, camera, { textures });
                const { uniforms } = pipeline.effect;
                if (Object.keys(uniforms).length !== 1) throw new Error('it has other values');
                Object.values(uniforms)[0].value = ${amount};
                return () => pipeline.render();
            };`), ...files }, { width: 300, height: 300 });
        const [scene, mixed, image] = [await draw(0), await draw(0.5), await draw(1)];
        expect(await compare(page, [scene, image])).toBeGreaterThan(20);
        expect(await compare(page, [scene, mixed])).toBeGreaterThan(5);
        expect(await compare(page, [mixed, image])).toBeGreaterThan(5);
    });
}

test('the React component of a post-process looks like the preview', async ({ editor, page, context, renderer }) => {
    onlyNodes(renderer);
    await editor.open('pixelate.json');
    await editor.expectCompiled();
    const both = await takeBoth(page);
    const files = unzip((await exportFile(page, { ...all, format: 'react_postprocess', vite: true })).data);
    // React mounts everything twice there, so what it frees has to work again
    files['main.jsx'] = Buffer.from(files['main.jsx'].toString().replace("import { createRoot", "import { StrictMode } from 'react';\nimport { createRoot").replace('<App />', '<StrictMode><App /></StrictMode>'));
    await expectEffect(page, both, await run(context, await buildProject(files, 'react'), both.size, { image: both.image, ...preview }));
    const alone = unzip((await exportFile(page, { format: 'react_postprocess', vite: false })).data);
    expect(Object.keys(alone)).toEqual(['GraphPostProcess.jsx', 'postprocess.js']);
});

test('the popup has what both graphs can be', async ({ editor, page, renderer }) => {
    onlyNodes(renderer);
    editor.changes_renderer = true;
    await editor.open('outline.json');
    await page.locator('#export_code').click();
    const formats = page.locator('[name="export_format"]');
    await expect(formats).toHaveCount(6);
    await expect(page.locator('#export_files')).toContainText('postprocess.js');
    await page.locator('#export_kind').selectOption('three');
    await expect(page.locator('#export_format_postprocess')).toHaveCount(0);
    await expect(page.locator('#export_files')).toContainText('shader.three.js');
    await page.locator('#w2ui-popup').getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.locator('#no_postprocess')).toContainText('only works with node materials');
    await page.getByRole('button', { name: 'Use node materials' }).click();
    await expect(page.locator('#no_postprocess')).toHaveCount(0);
    await editor.expectCompiled();
});
