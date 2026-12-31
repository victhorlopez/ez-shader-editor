// The renderer menu, and the code that is shown and exported for each renderer.
import fs from 'node:fs';
import { test, expect } from './editor.mjs';

const code = (page) => page.locator('#fragment_code, #material_code').textContent();

async function exportShader(page) {
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export_code').click()]);
    return { name: download.suggestedFilename(), content: fs.readFileSync(await download.path(), 'utf8') };
}

const others = { ez: 'three', three: 'three-nodes', 'three-nodes': 'three' };
const names = { ez: 'shader.webgl.js', three: 'shader.three.js', 'three-nodes': 'material.three.js' };

test('changing the renderer keeps the graph and the view', async ({ editor, page, renderer }) => {
    editor.changes_renderer = true;
    await editor.open('reflection.json');
    const nodes = await editor.nodeTypes();
    const before = await editor.expectCompiled();
    const view = await page.evaluate(() => JSON.stringify(vik.app.view));
    for (const next of [others[renderer], renderer]) {
        const canvas = await page.locator('#preview_canvas').elementHandle();
        await page.locator('#renderer_select').selectOption(next);
        await expect.poll(() => canvas.evaluate((element) => element.isConnected)).toBe(false);
        await expect(page.locator('#preview_canvas')).toHaveCount(1);
        const shader = await editor.expectCompiled();
        if (next === renderer) expect(shader).toEqual(before);
        else expect(shader.fragment).not.toBe(before.fragment);
        expect(await editor.nodeTypes()).toEqual(nodes);
        expect(await page.evaluate(() => JSON.stringify(vik.app.view))).toBe(view);
    }
});

test('the renderer is remembered', async ({ editor, page, renderer }) => {
    editor.changes_renderer = true;
    await editor.open('lee.json');
    await page.locator('#renderer_select').selectOption(others[renderer]);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('ez-shader-editor.export'))).toBe(others[renderer]);
    await page.goto('/?graph=lee.json');
    await expect(page.locator('#renderer_select')).toHaveValue(others[renderer]);
    await expect(page.locator('#preview_canvas')).toBeVisible();
});

test('the code that is shown and exported is the one of the renderer', async ({ editor, page, renderer }) => {
    editor.changes_renderer = true;
    await editor.open('lee.json');
    const check = async (current) => {
        expect(await code(page)).toBe((await editor.shader()).fragment);
        const file = await exportShader(page);
        expect(file.name).toBe(names[current]);
        // the code of a material is inside of a function
        expect(file.content.replace(/^    /gm, '')).toContain((await code(page)).replace(/^    /gm, ''));
    };
    await check(renderer);
    const before = await code(page);
    await page.locator('#renderer_select').selectOption(others[renderer]);
    await expect.poll(() => code(page)).not.toBe(before);
    await check(others[renderer]);
});

test('Export for WebGL', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'ez');
    await editor.open('lee.json');
    const file = await exportShader(page);
    expect(file.name).toBe('shader.webgl.js');
    const shader = await page.evaluate(async (content) => {
        const module = await import(URL.createObjectURL(new Blob([content], { type: 'text/javascript' })));
        return { fragment: module.fragmentShader, textures: module.textures, light: module.uniforms.u_light_dir };
    }, file.content);
    expect(shader.fragment).toBe(await code(page));
    expect(shader.textures.u_lee_texture).toEqual({ name: 'lee', cube: false });
    expect(shader.light).toEqual([1, 1, 1]);
});

for (const graph of ['lee.json', 'glass.json', 'leaf.json']) {
    test(`Export for three.js, ${graph}`, async ({ editor, page, renderer }) => {
        test.skip(renderer !== 'three');
        await editor.open(graph);
        const file = await exportShader(page);
        expect(file.name).toBe('shader.three.js');
        // Used like in any other three.js project
        const result = await page.evaluate(async (content) => {
            const THREE = await import('three');
            const { createMaterial } = await import(URL.createObjectURL(new Blob([content], { type: 'text/javascript' })));
            const material = createMaterial();
            const renderer = new THREE.WebGLRenderer();
            let error = null;
            renderer.debug.onShaderError = (gl, program) => { error = gl.getProgramInfoLog(program) || 'error'; };
            const scene = new THREE.Scene();
            scene.add(new THREE.Mesh(new THREE.SphereGeometry(), material));
            const camera = new THREE.PerspectiveCamera();
            camera.position.z = 3;
            renderer.render(scene, camera);
            const { calls } = renderer.info.render;
            renderer.dispose();
            return { error, calls };
        }, file.content);
        expect(result).toEqual({ error: null, calls: 1 });
    });
}

test('ez-render is hidden, and node materials are the default', async ({ page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    await page.addInitScript(() => localStorage.setItem('ez-shader-editor.renderer', 'ez')); // chosen in an old version
    await page.goto('/');
    await expect(page.locator('#renderer_select')).toHaveValue('three-nodes');
    expect(await page.locator('#renderer_select option').allTextContents()).toEqual(['Node material', 'Raw shader (expert)']);
    await expect(page.locator('#material_select')).toBeVisible();
    await page.locator('#renderer_select').selectOption('three');
    await expect(page.locator('#material_select')).toBeHidden();
});

test('without node materials the raw shader is used', async ({ page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    await page.route('**/three.webgpu.js', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('#renderer_select')).toHaveValue('three');
    await expect(page.locator('#preview_canvas')).toBeVisible();
});
