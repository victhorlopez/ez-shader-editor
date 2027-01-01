import fs from 'node:fs';
import { test as base, expect } from '@playwright/test';

export { expect };

// Drives the editor page. The app keeps its graph private, so it is picked up from the
// first graph run after loading, triggered with the Apply button.
class Editor {
    constructor(page, renderer, backend) {
        this.page = page;
        this.renderer = renderer;
        this.backend = backend;
        this.errors = [];
        page.on('pageerror', (error) => this.errors.push(`page error: ${error.message || error}`));
        page.on('console', (message) => {
            if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
                this.errors.push(`console error: ${message.text()}`);
            }
        });
        page.on('response', (response) => {
            const { pathname } = new URL(response.url());
            if (response.status() >= 400 && pathname !== '/favicon.ico') this.errors.push(`${response.status()}: ${pathname}`);
        });
    }

    async open(graph, timeout = 15000) {
        await this.page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
        await this.page.goto(`/?renderer=${this.renderer}${this.backend ? `&backend=${this.backend}` : ''}${graph ? `&graph=${graph}` : ''}`, { waitUntil: 'load' });
        // Loading is done when the code tab is filled. Stop at once if the page crashed instead.
        await expect.poll(async () => this.errors.some((error) => error.startsWith('page error'))
            || this.page.evaluate(() => !!document.querySelector('#fragment_code, #material_code')), { timeout }).toBe(true);
        expect(this.errors.filter((error) => error.startsWith('page error'))).toEqual([]);
        await this.page.evaluate(() => {
            const runStep = LGraph.prototype.runStep;
            LGraph.prototype.runStep = function () {
                window.testGraph = this;
                return runStep.apply(this, arguments);
            };
        });
        await this.apply();
        await this.page.waitForLoadState('networkidle');
        // The tests that build a graph by hand use places of the page, and it opens centered
        if (graph === 'empty_graph.json') await this.page.evaluate(() => {
            const { ds } = testGraph.list_of_graphcanvas[0];
            ds.scale = 1;
            ds.offset[0] = ds.offset[1] = 0;
            testGraph.list_of_graphcanvas[0].draw(true, true);
        });
    }

    apply() {
        return this.page.locator('#apply').click();
    }

    // The app shows a plain material when the generated shader does not compile. A node material has only one code.
    shader() {
        return this.page.evaluate(() => ({
            compiled: vik.app.material_error === null,
            vertex: testGraph.shader_output.material_code || testGraph.shader_output.vertex_code,
            fragment: testGraph.shader_output.material_code || testGraph.shader_output.fragment_code,
        }));
    }

    // three.js builds a node material when it is drawn, and then writes the errors in the console.
    async expectCompiled() {
        await this.page.evaluate(async () => {
            await vik.app.ready;
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        const shader = await this.shader();
        expect(shader.compiled, `shader should compile\n${this.errors.join('\n')}\n${shader.fragment}`).toBe(true);
        return shader;
    }

    nodeTypes() {
        return this.page.evaluate(() => testGraph._nodes.map((node) => node.type).sort());
    }

    // Average colour of the middle of the preview, read in the frame it was drawn.
    previewColor(size = 20) {
        return this.page.evaluate((size) => new Promise((resolve) => requestAnimationFrame(() => {
            const source = document.getElementById('preview_canvas');
            const copy = document.createElement('canvas');
            copy.width = copy.height = 1;
            const context = copy.getContext('2d');
            context.drawImage(source, (source.width - size) / 2, (source.height - size) / 2, size, size, 0, 0, 1, 1);
            resolve([...context.getImageData(0, 0, 1, 1).data].slice(0, 3));
        })), size);
    }

    // Page position of a point of the graph, or of a node's slot.
    async graphPoint(target) {
        const offset = await this.page.evaluate((target) => {
            const canvas = testGraph.list_of_graphcanvas[0];
            let point = target;
            if (target.type) {
                const node = testGraph.findNodesByType(target.type)[0];
                if (target.output !== undefined) point = node.getConnectionPos(false, target.output);
                else if (target.input !== undefined) point = node.getConnectionPos(true, target.input);
                else point = [node.pos[0] + node.size[0] / 2, node.pos[1] - 8];
            }
            const { scale, offset } = canvas.ds;
            return [(point[0] + offset[0]) * scale, (point[1] + offset[1]) * scale];
        }, target);
        const box = await this.page.locator('canvas#graph').boundingBox();
        return { x: box.x + offset[0], y: box.y + offset[1] };
    }

    async dragFromPalette(type, x, y) {
        await this.page.locator(`#palette [id="${type}"]`).dragTo(
            this.page.locator('canvas#graph'), { targetPosition: { x, y } });
    }

    async dragOnGraph(from, to) {
        const start = await this.graphPoint(from);
        const end = await this.graphPoint(to);
        await this.page.mouse.move(start.x, start.y);
        await this.page.mouse.down();
        await this.page.mouse.move(end.x, end.y, { steps: 8 });
        await this.page.mouse.up();
    }

    async select(type) {
        const { x, y } = await this.graphPoint({ type });
        await this.page.mouse.click(x, y);
    }

    // Row of the Node Details panel.
    property(name) {
        return this.page.locator('#Details li.cr').filter({ has: this.page.getByText(name, { exact: true }) });
    }
}

// Chooses what to export, and saves the file. Only the code of the material, without `choices`
export async function exportFile(page, choices = {}) {
    await page.locator('#export_code').click();
    const { format = 'material', size, ...checks } = { images: false, graph: false, single: false, ...choices };
    await page.locator('#export_kind').waitFor();
    await page.locator(`#export_format_${format}`).check();
    if (size) await page.locator('#export_size').selectOption(size);
    for (const [id, is_on] of Object.entries(checks)) {
        const check = page.locator(`#export_${id}`);
        if (await check.count() && await check.isEnabled()) await check.setChecked(is_on);
    }
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(page.locator('#export_download')).toBeEnabled({ timeout: 15000 });
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export_download').click()]);
    await page.locator('#w2ui-popup').getByRole('button', { name: 'Close', exact: true }).click(); // a notice can have another one
    await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    return { name: download.suggestedFilename(), data: fs.readFileSync(await download.path()) };
}

export const test = base.extend({
    renderer: ['ez', { option: true }],
    backend: ['', { option: true }],
    editor: async ({ page, renderer, backend }, use) => {
        const editor = new Editor(page, renderer, backend);
        await use(editor);
        // Only ez-render can use litegl: with another renderer it must not even be loaded.
        if (renderer !== 'ez' && !editor.changes_renderer) {
            expect(await page.evaluate(() => [typeof GL, typeof EZ, typeof gl])).toEqual(['undefined', 'undefined', 'undefined']);
        }
        expect(editor.errors, 'errors reported by the page').toEqual([]);
    },
});
