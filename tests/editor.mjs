import fs from 'node:fs';
import { test as base, expect as baseExpect } from '@playwright/test';

// It looks more often than the one of Playwright, that soon waits for a second
export const expect = new Proxy(baseExpect, {
    get: (target, name) => (name !== 'poll' ? target[name]
        : (read, options) => target.poll(read, { intervals: [20, 50, 100], ...(typeof options === 'string' ? { message: options } : options) })),
});

// The raw shaders do not have these nodes yet, they say it with an error
export const only_node_materials = ['procedural/Volume'];

// Only the node materials can draw a post-process, or those nodes
export const canDraw = (renderer, file) => {
    if (renderer === 'three-nodes') return true;
    const { kind, nodes } = JSON.parse(fs.readFileSync(new URL(`../graphs/${file}`, import.meta.url), 'utf8'));
    return kind !== 'postprocess' && !nodes.some(({ type }) => only_node_materials.includes(type));
};

// A list that is too long for one test: [part, its items]. They are mixed, because the slow ones are often together
export const inParts = (list, count) => Array.from({ length: count }, (_, part) => [part + 1, list.filter((item, i) => i % count === part)]);

// Until something of the page is true, looking at each frame
async function waitFor(page, condition) {
    await page.evaluate(async () => { for (let i = 0; i < 2; ++i) await new Promise(requestAnimationFrame); });
    await page.waitForFunction(condition, null, { timeout: 15000 });
}

// The material is ready with its images, and it was drawn
export async function waitForMaterial(page) {
    await page.evaluate(async () => {
        await vik.app.settle();
        for (let i = 0; i < 3; ++i) await new Promise(requestAnimationFrame);
    });
}

// The nodes that are seen have the image of what they are now. Some never have one, without something in their inputs
export async function waitForPreviews(page) {
    await page.evaluate(() => vik.app.compiler.ready);
    await waitFor(page, () => vik.app.previews.isDone(testGraph.list_of_graphcanvas[0]));
}

// What was done is already a step, if it is one
export const waitForHistory = (page) => waitFor(page, () => !vik.app.history.is_waiting);

// Loading the page is most of the work of a test, so each worker has only one and the editor starts again inside it: everything of
// the editor is new, and only the libraries and the meshes stay. The page is loaded again after anything that could change those,
// see `must_load`.
class SharedPage {
    context = null;
    page = null;
    must_load = true;

    constructor(browser) {
        this.browser = browser;
    }

    async get(options) {
        const key = JSON.stringify(options);
        if (this.page && (this.key !== key || this.page.isClosed())) await this.close();
        if (!this.page) {
            this.key = key;
            this.context = await this.browser.newContext(options);
            this.page = await this.context.newPage();
            this.must_load = true;
            // it only works in the next load, and it can't be removed
            const addInitScript = this.page.addInitScript.bind(this.page);
            this.page.addInitScript = (...args) => {
                this.must_load = this.must_close = true;
                return addInitScript(...args);
            };
        }
        return this.page;
    }

    // Leaves it without anything of the test
    async clean(viewport) {
        const { page, context } = this;
        if (this.must_close || page.isClosed()) return this.close();
        for (const other of context.pages()) if (other !== page) await other.close();
        for (const event of ['pageerror', 'console', 'response', 'request', 'requestfailed', 'requestfinished', 'dialog', 'download', 'popup', 'crash']) page.removeAllListeners(event);
        await page.unrouteAll({ behavior: 'ignoreErrors' });
        await context.unrouteAll({ behavior: 'ignoreErrors' });
        await context.clearPermissions();
        if (JSON.stringify(page.viewportSize()) !== JSON.stringify(viewport)) await page.setViewportSize(viewport);
        await page.mouse.move(0, 0);
        const is_clean = await page.evaluate(async () => {
            if (!window.vik?.start || !window.test_names) return false;
            window.test_kept = await vik.stop(true);
            localStorage.clear();
            sessionStorage.clear();
            history.replaceState(null, '', '/?between_tests'); // going to the same address with another # would not load it
            for (const name of Object.keys(window)) if (!test_names.has(name)) delete window[name];
            return true;
        });
        // what a page that is not the editor saved
        if (!is_clean && page.url().startsWith('http')) await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
        this.must_load ||= !is_clean;
    }

    async close() {
        await this.context?.close();
        this.context = this.page = null;
        this.must_close = false;
    }
}

// Drives the editor page.
class Editor {
    constructor(page, renderer, backend, shared) {
        this.page = page;
        this.renderer = renderer;
        this.backend = backend;
        this.shared = shared;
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

    // The same as loading the page with this address, if it is possible without doing it
    async load(address) {
        if (!this.shared.must_load && await this.page.evaluate(async (address) => {
            if (!window.vik?.start) return false; // it is another page
            const kept = window.test_kept || await vik.stop(true);
            window.test_kept = null;
            window.scrollTo(0, 0);
            history.replaceState(null, '', address);
            vik.start(kept);
            return true;
        }, address)) return;
        await this.page.goto(address, { waitUntil: 'load' });
        this.shared.must_load = false;
    }

    // Waits for something of the page, or stops at once if there is one of these errors
    async #wait(condition, timeout, isError = (error) => error.startsWith('page error')) {
        for (const end = Date.now() + timeout; !this.errors.some(isError);) {
            if (await this.page.evaluate(condition)) return;
            expect(Date.now(), `waiting for ${condition}\n${this.errors.join('\n')}`).toBeLessThan(end);
            await new Promise((resolve) => setTimeout(resolve, 10));
        }
    }

    address(graph) {
        return `/?renderer=${this.renderer}${this.backend ? `&backend=${this.backend}` : ''}${graph ? `&graph=${graph}` : ''}`;
    }

    async open(graph, timeout = 15000) {
        await this.load(this.address(graph));
        // Loading is done when the first graph is open and the code tab is filled. Stop at once if the page crashed instead.
        await this.#wait(async () => !!window.vik?.app.started && await vik.app.started.then(() => true)
            && !!document.querySelector('#fragment_code, #material_code'), timeout);
        expect(this.errors.filter((error) => error.startsWith('page error'))).toEqual([]);
        await this.#wait(() => Object.values(vik.app.textures.entries).every(({ source }) => source), 15000, () => true);
        const has_images = !this.errors.length; // without one of them, settle waits for it until its limit
        await this.page.evaluate(async ([is_empty, has_images]) => {
            await (has_images ? vik.app.settle() : vik.app.compiler.ready);
            for (let i = 0; i < 2; ++i) await new Promise(requestAnimationFrame); // it is seen
            Object.defineProperty(window, 'testGraph', { configurable: true, get: () => vik.app.graph }); // the one that is seen
            window.test_names ||= new Set([...Object.keys(window), 'test_names', 'test_kept']);
            // The tests that build a graph by hand use places of the page, and it opens centered
            if (!is_empty) return;
            const { ds } = testGraph.list_of_graphcanvas[0];
            ds.scale = 1;
            ds.offset[0] = ds.offset[1] = 0;
            testGraph.list_of_graphcanvas[0].draw(true, true);
        }, [graph === 'empty_graph.json', has_images]);
    }

    // Compiles now, also without the live update
    apply() {
        return this.page.evaluate(() => { vik.app.compiler.compile(true); });
    }

    // The app shows a plain material when the generated shader does not compile. A node material has only one code.
    shader() {
        return this.page.evaluate(() => ({
            compiled: vik.app.compiler.material_error === null,
            vertex: testGraph.shader_output.material_code || testGraph.shader_output.vertex_code,
            fragment: testGraph.shader_output.material_code || testGraph.shader_output.fragment_code,
        }));
    }

    // three.js builds a node material when it is drawn, and then writes the errors in the console.
    async expectCompiled() {
        await this.page.evaluate(async () => {
            await vik.app.compiler.ready;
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
            vik.app.preview.render(); // it can only be read just after it is drawn
            const source = document.getElementById('preview_canvas');
            const copy = document.createElement('canvas');
            copy.width = copy.height = size;
            const context = copy.getContext('2d');
            context.drawImage(source, (source.width - size) / 2, (source.height - size) / 2, size, size, 0, 0, size, size);
            // drawing it in only one pixel would not be the average, the browser does not read all of them
            const { data } = context.getImageData(0, 0, size, size);
            const sum = [0, 0, 0];
            for (let i = 0; i < data.length; i += 4) for (let j = 0; j < 3; ++j) sum[j] += data[i + j];
            resolve(sum.map((value) => Math.round(value / (size * size))));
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
        const item = this.page.locator(`#palette [id="${type}"]`);
        const title = this.page.locator('#palette ul[data-closed]').filter({ has: this.page.locator(`[id="${type}"]`) }).locator('li.title');
        if (await title.count()) await title.click(); // the folders start closed
        await item.dragTo(
            this.page.locator('canvas#graph'), { targetPosition: { x, y } });
    }

    // The graph takes two presses in less than 300 ms as a double click, also in different places, and that does not move a node
    async #waitForPress() {
        await this.page.waitForFunction(() => LiteGraph.getTime() - testGraph.list_of_graphcanvas[0].last_mouseclick > 300);
    }

    async dragOnGraph(from, to) {
        await this.#waitForPress();
        const start = await this.graphPoint(from);
        const end = await this.graphPoint(to);
        await this.page.mouse.move(start.x, start.y);
        await this.page.mouse.down();
        await this.page.mouse.move(end.x, end.y, { steps: 8 });
        await this.page.mouse.up();
    }

    async select(type) {
        await this.#waitForPress();
        const { x, y } = await this.graphPoint({ type });
        await this.page.mouse.click(x, y);
    }

    // The author, the license and the work that it is based on are in a folder that starts closed
    async openCredits() {
        const title = this.page.locator('#Details li.title').filter({ hasText: 'Credits' });
        await title.waitFor();
        if (await title.locator('xpath=..').getAttribute('data-closed') !== null) await title.click();
    }

    // Row of the details of the node.
    property(name) {
        return this.page.locator(`#Details li.cr[data-name="${name}"]`);
    }
}

// One of the commands of the menu
export async function useMenu(page, id) {
    await page.locator('#main_menu').click();
    await page.locator(`#main_menu_content #${id}`).click();
}

// One of the switches in the settings of the preview
export async function usePreviewSwitch(page, id) {
    await page.locator('#preview_menu').click();
    await page.locator(`#preview_settings #${id}`).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('#preview_settings')).toHaveCount(0);
}

// The same as the list "Kind" of the window to export
export const chooseKind = (page, id) => page.evaluate((id) => { vik.app.preview.chooseRenderer(id); }, id);
export const getKind = (page) => page.evaluate(() => vik.app.preview.renderer_id);

// What is in the window to export that is not code: save_file, share
export async function useExport(page, id) {
    await page.locator('#export_code').click();
    await page.locator(`#export #${id}`).click();
}

// Chooses what to export, and saves the file. Only the code of the material, without `choices`
export async function exportFile(page, choices = {}) {
    await page.locator('#export_code').click();
    const { format = 'material', size, ...checks } = { images: false, graph: false, single: false, ...choices };
    await page.locator('#export_kind').waitFor();
    // without waiting for the popup to stop moving, export.spec also does it with the mouse
    const choose = (id, is_on) => page.locator(id).evaluate((element, is_on) => { if (element.checked !== is_on) element.click(); }, is_on);
    await choose(`#export_format_${format}`, true);
    await expect(page.locator(`#export_format_${format}`)).toBeChecked();
    if (size) await page.locator('#export_size').selectOption(size);
    for (const [id, is_on] of Object.entries(checks)) {
        const check = page.locator(`#export_${id}`);
        if (!await check.count() || !await check.isEnabled()) continue;
        await choose(`#export_${id}`, is_on);
        await expect(check).toBeChecked({ checked: is_on });
    }
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(page.locator('#export_download')).toBeEnabled({ timeout: 15000 });
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export_download').click()]);
    await page.locator('#w2ui-popup').getByRole('button', { name: 'Close', exact: true }).click(); // a notice can have another one
    await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    return { name: download.suggestedFilename(), data: fs.readFileSync(await download.path()) };
}

export const test = base.extend({
    renderer: ['three-nodes', { option: true }],
    backend: ['', { option: true }],
    shared: [async ({ browser }, use) => {
        const shared = new SharedPage(browser);
        await use(shared);
        await shared.close();
    }, { scope: 'worker' }],
    page: async ({ shared, baseURL, viewport, deviceScaleFactor, hasTouch, isMobile }, use, testInfo) => {
        await use(await shared.get({ baseURL, viewport, deviceScaleFactor, hasTouch, isMobile }));
        // after an error nothing is sure
        if (testInfo.status !== 'skipped' && testInfo.status !== testInfo.expectedStatus) await shared.close();
        else if (hasTouch) await shared.close(); // the browser ignores the first tap if the last test ended with a swipe
        else await shared.clean(viewport);
    },
    context: async ({ page }, use) => use(page.context()),
    editor: async ({ page, renderer, backend, shared }, use) => {
        const editor = new Editor(page, renderer, backend, shared);
        await use(editor);
        if (editor.changes_renderer) shared.must_load = true; // the libraries of the other one are loaded
        if (editor.errors.some((error) => error.startsWith('page error'))) shared.must_load = true;
        expect(editor.errors, 'errors reported by the page').toEqual([]);
    },
});
