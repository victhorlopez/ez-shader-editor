// The meshes of the preview.
import fs from 'node:fs';
import { test, expect } from './editor.mjs';

for (const mesh of ['shaderball', 'cloth']) test(`the mesh ${mesh} can be chosen`, async ({ editor, page }) => {
    await editor.open('checkers.json');
    await page.locator('#mesh_select').selectOption(mesh);
    expect(await page.evaluate(() => vik.app.preview.view.mesh)).toBe(mesh);
    await editor.expectCompiled();
});

// In .glb files v goes down and in .obj files it goes up: if it is not turned around, text is seen as in a mirror
test('images are not mirrored in the shader ball', () => {
    const points = { v: [], vt: [], vn: [] };
    let right = 0, total = 0;
    const sub = (a, b) => a.map((value, i) => value - b[i]);
    for (const line of fs.readFileSync(new URL('../assets/meshes/shaderball.obj', import.meta.url), 'utf8').split(/\r?\n/)) {
        const [kind, ...values] = line.split(' ');
        points[kind]?.push(values.map(Number));
        if (kind !== 'f') continue;
        const corners = values.map((corner) => corner.split('/').map((index) => Number(index) - 1));
        const [p, t] = ['v', 'vt'].map((kind, i) => corners.map((corner) => points[kind][corner[i]]));
        const normal = points.vn[corners[0][2]];
        const [a, b] = [sub(p[1], p[0]), sub(p[2], p[0])];
        const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        const [s, r] = [sub(t[1], t[0]), sub(t[2], t[0])];
        const area = Math.hypot(...cross);
        const is_front = cross.reduce((sum, value, i) => sum + value * normal[i], 0) > 0;
        total += area;
        if ((s[0] * r[1] - r[0] * s[1] > 0) === is_front) right += area;
    }
    expect(right / total).toBeGreaterThan(0.85); // the original has some parts turned around
});

test('the list has the usual meshes, and the other ones only while a graph uses them', async ({ editor, page }) => {
    const list = () => page.locator('#mesh_select option').evaluateAll((options) => options.map(({ value }) => value));
    const usual = ['sphere', 'shaderball', 'box', 'plane', 'cloth', 'floor', 'torus', 'lee', 'open'];
    await editor.open('empty_graph.json');
    expect(await list()).toEqual(usual);
    await page.evaluate(() => vik.app.files.openGraph('diamond.json'));
    await expect(page.locator('#mesh_select')).toHaveValue('gem');
    await page.locator('#mesh_select').selectOption('sphere');
    await expect.poll(list).toEqual(usual);
});

test('the cloth is as tall as the other meshes, and has no holes', () => {
    const text = fs.readFileSync(new URL('../assets/meshes/cloth.obj', import.meta.url), 'utf8');
    const read = (kind) => text.split(/\r?\n/).filter((line) => line.startsWith(`${kind} `)).map((line) => line.split(' ').slice(1));
    const positions = read('v').flat().map(Number);
    expect(positions.every(Number.isFinite)).toBe(true);
    const heights = positions.filter((_, i) => i % 3 === 1);
    expect(Math.max(...heights)).toBeCloseTo(0.5, 1);
    expect(Math.min(...heights)).toBeCloseTo(-0.5, 1);
    // each line between two faces is in both, in opposite directions: its two sides are joined, and all of it looks outside
    const lines = new Set();
    let repeated = 0; // an expect for each one would be very slow
    for (const face of read('f')) {
        const corners = face.map((corner) => corner.split('/')[0]);
        corners.forEach((corner, i) => {
            const line = `${corner} ${corners[(i + 1) % corners.length]}`;
            if (lines.has(line)) ++repeated;
            lines.add(line);
        });
    }
    expect(repeated).toBe(0);
    expect([...lines].filter((line) => !lines.has(line.split(' ').reverse().join(' ')))).toEqual([]);
});
