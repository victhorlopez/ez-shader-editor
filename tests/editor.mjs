import { test as base, expect } from '@playwright/test';

export { expect };

// Drives the editor page. The app keeps its graph private, so it is picked up from the
// first graph run after loading, triggered with the Apply button.
class Editor {
    constructor(page) {
        this.page = page;
        this.errors = [];
        // Known issue: with nothing in the albedo input the generated shader does not compile.
        // Tests that pass through that state on purpose set this.
        this.allowMissingAlbedo = false;
        page.on('pageerror', (error) => this.errors.push(`page error: ${error.message || error}`));
        page.on('console', (message) => {
            if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
                if (this.allowMissingAlbedo && /'\.' : syntax error/.test(message.text())) return;
                this.errors.push(`console error: ${message.text()}`);
            }
        });
        page.on('response', (response) => {
            const { pathname } = new URL(response.url());
            if (response.status() >= 400 && pathname !== '/favicon.ico') this.errors.push(`${response.status()}: ${pathname}`);
        });
    }

    async open(graph) {
        await this.page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
        await this.page.goto(graph ? `/?graph=${graph}` : '/', { waitUntil: 'load' });
        // Loading is done when the code tab is filled. Stop at once if the page crashed instead.
        await expect.poll(async () => this.errors.some((error) => error.startsWith('page error'))
            || this.page.evaluate(() => !!document.getElementById('fragment_code')), { timeout: 15000 }).toBe(true);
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
    }

    apply() {
        return this.page.locator('#apply').click();
    }

    // The app silently shows the "phong" shader when the generated one does not compile.
    shader() {
        return this.page.evaluate(() => ({
            compiled: !!gl.shaders.current && gl.shaders.current !== gl.shaders.phong,
            vertex: testGraph.shader_output.vertex_code,
            fragment: testGraph.shader_output.fragment_code,
        }));
    }

    async expectCompiled() {
        const shader = await this.shader();
        expect(shader.compiled, `shader should compile\n${this.errors.join('\n')}\n${shader.fragment}`).toBe(true);
        return shader;
    }

    nodeTypes() {
        return this.page.evaluate(() => testGraph._nodes.map((node) => node.type).sort());
    }

    // Average colour of the middle of the preview, read in the frame it was drawn.
    previewColor() {
        return this.page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => {
            const source = document.getElementById('preview_canvas');
            const copy = document.createElement('canvas');
            copy.width = copy.height = 1;
            const context = copy.getContext('2d');
            context.drawImage(source, source.width / 2 - 10, source.height / 2 - 10, 20, 20, 0, 0, 1, 1);
            resolve([...context.getImageData(0, 0, 1, 1).data].slice(0, 3));
        })));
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
            return canvas.convertCanvasToOffset(point);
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

export const test = base.extend({
    editor: async ({ page }, use) => {
        const editor = new Editor(page);
        await use(editor);
        expect(editor.errors, 'errors reported by the page').toEqual([]);
    },
});
