// The layout of a small screen, with fingers. It does not depend on the renderer, so it is tested with one.
import { test, expect } from './editor.mjs';
import { createFingers } from './fingers.mjs';

const portrait = { width: 412, height: 839 };
const landscape = { width: 839, height: 380 };
test.use({ hasTouch: true, isMobile: true, viewport: portrait });
test.beforeEach(({ renderer }) => test.skip(renderer !== 'three'));

async function open(editor, page, graph = 'empty_graph.json') {
    await editor.open(graph);
    return createFingers(page);
}

const box = (page, selector) => page.locator(selector).boundingBox();
const center = ({ x, y, width, height }) => ({ x: x + width / 2, y: y + height / 2 });
const inside = (inner, outer) => inner.x >= outer.x - 1 && inner.y >= outer.y - 1
    && inner.x + inner.width <= outer.x + outer.width + 1 && inner.y + inner.height <= outer.y + outer.height + 1;
const row = (page, panel, name) => page.locator(`${panel} li.cr`).filter({ has: page.getByText(name, { exact: true }) });

async function addAndSelect(page, type, properties = {}) {
    await page.evaluate(([type, properties]) => {
        const node = LiteGraph.createNode(type);
        node.pos = [40, 60];
        Object.assign(node.properties, properties);
        testGraph.add(node);
        testGraph.list_of_graphcanvas[0].processNodeSelected(node);
    }, [type, properties]);
}

const property = (page, type, name) => page.evaluate(([type, name]) => testGraph.findNodesByType(type)[0].properties[name], [type, name]);

test('the preview is above the graph, or at its left when the phone is turned', async ({ editor, page }) => {
    await open(editor, page);
    let [preview, graph] = [await box(page, '#preview_canvas'), await box(page, 'canvas#graph')];
    expect(preview.y + preview.height).toBeLessThan(graph.y);
    expect(graph.width).toBeGreaterThan(390);
    expect(graph.height).toBeGreaterThan(350);

    await page.evaluate(() => { document.getElementById('graph').is_same = document.getElementById('preview_canvas').is_same = true; });
    await page.setViewportSize(landscape);
    await expect.poll(async () => (await box(page, 'canvas#graph')).height).toBeLessThan(340);
    [preview, graph] = [await box(page, '#preview_canvas'), await box(page, 'canvas#graph')];
    expect(preview.x + preview.width).toBeLessThan(graph.x);
    expect(graph.height).toBeGreaterThan(300);

    await page.setViewportSize({ width: 1280, height: 720 }); // and the big one
    await expect(page.locator('#phone_bar')).toHaveCount(0);
    await expect(page.locator('#top_bar')).toBeVisible();
    expect(await page.evaluate(() => document.getElementById('graph').is_same && document.getElementById('preview_canvas').is_same)).toBe(true);
});

for (const size of [portrait, landscape]) {
    test(`nothing is out of the screen, with ${size.width} pixels`, async ({ editor, page }) => {
        await page.setViewportSize(size);
        await open(editor, page);
        const screen = { x: 0, y: 0, ...size };
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(size.width);
        for (const id of ['phone_bar', 'phone_tabs', 'graph_tools', 'touch_tools']) expect(inside(await box(page, `#${id}`), screen), id).toBe(true);
        for (const tab of ['Palette', 'Details', 'Properties', 'Code', 'Agent']) {
            await page.locator(`#tab_${tab}`).tap();
            expect(inside(await box(page, '#sheet_header'), screen), tab).toBe(true);
            await expect(page.locator(tab === 'Code' ? '#code' : tab === 'Palette' ? '#palette' : `#${tab}`)).toBeVisible();
        }
        await page.locator('#sheet_close').tap();
        for (const id of ['main_menu', 'preview_menu']) {
            await page.locator(`#${id}`).tap();
            expect(inside(await box(page, `#${id}_content`), screen), id).toBe(true);
            await page.locator(`#${id}`).tap();
        }
    });
}

test('the preview changes its size, and is hidden and seen with a tap', async ({ editor, page }) => {
    const fingers = await open(editor, page);
    const before = await box(page, 'canvas#graph');
    const grip = center(await box(page, '.splitter'));
    await fingers.drag([grip], [{ x: grip.x, y: grip.y + 100 }]);
    await expect.poll(async () => Math.round((await box(page, 'canvas#graph')).height - before.height)).toBe(-100);
    await page.locator('.splitter').tap();
    await expect(page.locator('#preview_canvas')).toBeHidden();
    await page.locator('.splitter').tap();
    await expect(page.locator('#preview_canvas')).toBeVisible();
    await page.locator('#full_screen').tap();
    await expect(page.locator('canvas#graph')).toBeHidden();
    await page.locator('#full_screen').tap();
    await expect(page.locator('canvas#graph')).toBeVisible();
});

test('a sheet leaves the preview visible, and its title makes it bigger or closes it', async ({ editor, page }) => {
    const fingers = await open(editor, page);
    await page.locator('#tab_Properties').tap();
    const preview = await box(page, '#preview_canvas');
    const header = await box(page, '#sheet_header');
    expect(header.y).toBeGreaterThan(preview.y + preview.height);
    await page.locator('.sheet-title').tap();
    expect((await box(page, '#sheet_header')).y).toBeLessThan(60);
    const drag = async (distance) => {
        const from = center(await box(page, '.sheet-title'));
        await fingers.drag([from], [{ x: from.x, y: from.y + distance }]);
    };
    await drag(200);
    expect((await box(page, '#sheet_header')).y).toBe(header.y);
    await drag(200);
    await expect(page.locator('#sheet_header')).toHaveCount(0);
});

test('the last setting can be reached', async ({ editor, page }) => {
    await open(editor, page);
    await page.locator('#preview_menu').tap();
    const last = row(page, '#preview_settings', 'light_dir_z');
    await last.scrollIntoViewIfNeeded();
    expect((await last.boundingBox()).y + 44).toBeLessThanOrEqual(portrait.height);
});

test('a node is added from its sheet, that closes to see it', async ({ editor, page }) => {
    await open(editor, page);
    await page.locator('#tab_Palette').tap();
    await page.locator('#palette input').fill('fresnel');
    await page.locator('#palette [id="math/Fresnel"], #palette li.cr:visible span').first().tap();
    await expect(page.locator('#sheet_header')).toHaveCount(0);
    expect(await editor.nodeTypes()).toHaveLength(2);
    await expect(page.locator('#tab_Details')).not.toHaveText('Node'); // it has the name of the node
    await page.locator('#phone_undo').tap();
    await expect.poll(async () => (await editor.nodeTypes()).length).toBe(1);
});

test('a slider moves with a finger, and not when it scrolls', async ({ editor, page }) => {
    const fingers = await open(editor, page);
    await page.locator('#preview_menu').tap();
    const slider = row(page, '#preview_settings', 'light_dir_x').locator('.slider');
    const value = () => page.evaluate(() => vik.app.document.scene_properties.light_dir_x);
    const { x, y, width, height } = await slider.boundingBox();
    const at = (part) => ({ x: x + width * part, y: y + height / 2 });
    await fingers.drag([at(0.5)], [at(0.9)]);
    expect(await value()).toBeCloseTo(0.8, 1);
    await page.waitForTimeout(400); // the browser ignores a tap just after a swipe
    await page.touchscreen.tap(at(0.25).x, at(0.25).y);
    expect(await value()).toBeCloseTo(-0.5, 1);
    await fingers.drag([at(0.6)], [{ ...at(0.6), y: at(0.6).y - 120 }]);
    expect(await value()).toBeCloseTo(-0.5, 1);
});

test('a number changes with a finger to the sides, and a tap writes it', async ({ editor, page }) => {
    const fingers = await open(editor, page);
    await addAndSelect(page, 'constants/Number', { value: 1 });
    await page.locator('#tab_Details').tap();
    const input = row(page, '#Details', 'value').locator('input').last();
    await expect(input).toBeVisible();
    const from = center(await input.boundingBox());
    await fingers.drag([from], [{ x: from.x + 60, y: from.y }]);
    expect(await property(page, 'constants/Number', 'value')).toBeGreaterThan(1);
    await page.waitForTimeout(400); // the browser ignores a tap just after a swipe
    await input.tap();
    await expect(input).toBeFocused();
    await input.fill('3');
    await input.press('Enter');
    expect(await property(page, 'constants/Number', 'value')).toBe(3);
});

test('a color is chosen with a finger', async ({ editor, page }) => {
    await open(editor, page);
    await addAndSelect(page, 'constants/Color');
    await page.locator('#tab_Details').tap();
    const field_row = row(page, '#Details', 'color');
    const input = field_row.locator('input');
    const colors = field_row.locator('.selector');
    await input.tap();
    await expect(colors).toBeVisible();
    await expect(input).not.toBeFocused();
    const field = await field_row.locator('.saturation-field').boundingBox();
    expect(field.width).toBeGreaterThan(180);
    await page.touchscreen.tap(field.x + field.width - 2, field.y + 2);
    const color = await input.inputValue();
    const [low, , high] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)).sort((a, b) => a - b);
    expect(high).toBeGreaterThan(245); // the corner is the brightest and purest one
    expect(low).toBeLessThan(10);
    await input.tap();
    await expect(input).toBeFocused(); // to write it
    await page.locator('.sheet-title').tap();
    await expect(colors).toBeHidden();
});

test('the menu has everything of the big screens', async ({ editor, page }) => {
    await open(editor, page);
    await page.locator('#main_menu').tap();
    await expect(page.locator('#main_menu_content').locator('button, a')).toHaveText(['New', 'Load', 'Save', 'Live update', 'Node previews', 'Docs', 'About', 'Contact', 'Cookies', 'AI Agent']);
    await page.locator('#about').tap();
    await expect(page.locator('#main_menu_content')).toHaveCount(0);
    const popup = page.locator('#w2ui-popup');
    await expect(popup).toHaveCSS('opacity', '1');
    await popup.locator('.title-button[title=Close]').tap();
    await expect(popup).toHaveCount(0);

    await page.locator('#phone_export').tap();
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#save_file').tap()]);
    expect(download.suggestedFilename()).toMatch(/\.json$/);
    await expect(popup).toHaveCount(0);

    await page.locator('#phone_export').tap();
    await expect(popup.locator('#export_download')).toBeEnabled();
    await expect.poll(() => popup.boundingBox()).toEqual({ x: 0, y: 0, ...portrait });
    await popup.getByRole('button', { name: 'Close', exact: true }).tap();
    await expect(popup).toHaveCount(0);
});

test('a graph and a mesh are opened from files', async ({ editor, page }) => {
    await open(editor, page);
    const choose = async (press, file) => {
        const [chooser] = await Promise.all([page.waitForEvent('filechooser'), press()]);
        await chooser.setFiles(file);
    };
    await page.locator('#main_menu').tap();
    await page.locator('#load_graph').tap();
    await choose(() => page.locator('#material_file').tap(), 'graphs/gold.json');
    await expect.poll(async () => (await editor.nodeTypes()).length).toBeGreaterThan(1);
    await page.locator('#w2ui-popup').waitFor({ state: 'detached' });

    const mesh = 'v 0 0 0\nv 1 0 0\nv 0 1 0\nvt 0 0\nvt 1 0\nvt 0 1\nvn 0 0 1\nf 1/1/1 2/2/1 3/3/1\n';
    await choose(() => page.locator('#mesh_select').selectOption('open'), { name: 'mine.obj', mimeType: 'text/plain', buffer: Buffer.from(mesh) });
    await expect.poll(() => page.evaluate(() => vik.app.preview.view.mesh)).toBe('drop_mesh');
    await choose(() => page.locator('#mesh_select').selectOption('open'), { name: 'mine.fbx', mimeType: 'text/plain', buffer: Buffer.from('') });
    await expect(page.getByText('Only .glb and .obj')).toBeVisible();
});
