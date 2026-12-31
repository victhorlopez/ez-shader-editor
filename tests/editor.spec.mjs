// Uses the editor the way a person does: mouse, keyboard and panels.
import fs from 'node:fs';
import { test, expect } from './editor.mjs';

const color = 'constants/Color';
const output = 'core/Output';

// Drops a Color node next to Output and wires it to the albedo input.
async function buildColorGraph(editor) {
    await editor.open('empty_graph.json');
    await editor.page.evaluate(() => {
        testGraph.findNodesByType('core/Output')[0].pos = [450, 150];
        testGraph.list_of_graphcanvas[0].draw(true, true);
    });
    await editor.dragFromPalette(color, 120, 200);
    expect(await editor.nodeTypes()).toEqual([color, output]);
    await editor.dragOnGraph({ type: color, output: 0 }, { type: output, input: 0 });
}

async function setProperty(editor, name, value) {
    const input = editor.property(name).locator('input').first();
    await input.fill(value);
    await input.press('Enter');
}

test('opens the default graph and draws the preview', async ({ editor, page }) => {
    await editor.open();
    expect(await editor.nodeTypes()).toHaveLength(5);
    await editor.expectCompiled();
    await page.locator('#cubemap').click(); // hide the skybox, leaving a grey background
    const [red, green, blue] = await editor.previewColor();
    expect(red > green && green > blue, `skin tone expected, got ${[red, green, blue]}`).toBe(true);
});

test('building a graph by hand changes the shader and the preview', async ({ editor }) => {
    await buildColorGraph(editor);
    const white = await editor.expectCompiled();
    expect(white.fragment).toContain('vec4(1.000,1.000,1.000, 1.0)');

    await editor.select(color);
    await setProperty(editor, 'color', '#ff0000');
    const red = await editor.expectCompiled();
    expect(red.fragment).toContain('vec4(1.000,0.000,0.000, 1.0)');
    await expect.poll(async () => {
        const [r, g, b] = await editor.previewColor();
        return r - Math.max(g, b);
    }).toBeGreaterThan(30);
});

test('a global property becomes a uniform', async ({ editor }) => {
    await buildColorGraph(editor);
    await editor.select(color);
    await editor.property('is_global').locator('input').click();
    const { fragment } = await editor.expectCompiled();
    expect(fragment).toMatch(/uniform vec4 vec4_\d+;/);
});

test('Live Update off waits for Apply', async ({ editor, page }) => {
    await buildColorGraph(editor);
    const before = await editor.expectCompiled();
    await page.locator('#live_update').click();
    await editor.select(color);
    await setProperty(editor, 'color', '#00ff00');
    expect(await editor.shader()).toEqual(before);
    await editor.apply();
    expect((await editor.expectCompiled()).fragment).toContain('vec4(0.000,1.000,0.000, 1.0)');
});

test('Live Update off also applies to connections', async ({ editor, page }) => {
    await buildColorGraph(editor);
    const before = await editor.expectCompiled();
    await page.locator('#live_update').click();
    await editor.dragOnGraph({ type: color, output: 0 }, { type: output, input: 2 });
    expect(await editor.shader()).toEqual(before);
    await editor.apply();
    expect((await editor.expectCompiled()).fragment).toMatch(/vec3 emission = vec4_\d+\.xyz;/);
});

test('opening a graph with Live Update off still shows it', async ({ editor, page }) => {
    await editor.open();
    await page.locator('#live_update').click();
    await page.locator('#load_graph').click();
    await page.locator('#popup-list #Reflection').click();
    await expect.poll(async () => (await editor.shader()).fragment).toContain('textureCube');
    await editor.expectCompiled();
});

test('Delete removes the selected node', async ({ editor, page }) => {
    await buildColorGraph(editor);
    await editor.select(color);
    await page.keyboard.press('Delete');
    expect(await editor.nodeTypes()).toEqual([output]);
    await editor.expectCompiled();
});

test('Load menu opens a graph', async ({ editor, page }) => {
    await editor.open();
    await page.locator('#load_graph').click();
    await page.locator('#popup-list #Reflection').click();
    await expect.poll(() => editor.nodeTypes()).toContain('texture/TextureSampleCube');
    await editor.expectCompiled();
});

test('Clean Up empties the graph', async ({ editor, page }) => {
    await editor.open();
    await page.locator('#clean_graph').click();
    await page.getByRole('button', { name: 'Yes' }).click();
    await expect.poll(() => editor.nodeTypes()).toEqual([output]);
    await editor.expectCompiled();
});

test('Download saves the graph', async ({ editor, page }) => {
    await editor.open('reflection.json');
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download_code').click()]);
    const saved = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
    expect(saved.nodes.map((node) => node.type).sort()).toEqual(await editor.nodeTypes());
    expect(saved.mesh).toBe('sphere');
});

test('Code tab shows the generated shader', async ({ editor, page }) => {
    await editor.open('reflection.json');
    await page.getByText('Code', { exact: true }).click();
    await expect(page.locator('#fragment_code')).toBeVisible();
    const squash = (text) => text.replace(/\s+/g, '');
    expect(squash(await page.locator('#fragment_code').textContent())).toBe(squash((await editor.shader()).fragment));
});

test('palette search filters the nodes', async ({ editor, page }) => {
    await editor.open();
    await page.locator('.search').fill('fresnel');
    await expect(page.locator('#palette [id="math/Fresnel"]')).toBeVisible();
    await expect(page.locator('#palette [id="constants/Color"]')).toBeHidden();
});
