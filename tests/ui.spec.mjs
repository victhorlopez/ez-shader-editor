// The panels, controls and popups around the graph. They do not depend on the renderer, so they are tested with one.
// Things are found by their text and position, not by how they are made.
import fs from 'node:fs';
import { test, expect, useMenu, usePreviewSwitch } from './editor.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer !== 'three'));

const visible = (page, text) => page.getByText(text, { exact: true }).filter({ visible: true });

async function box(locator) {
    const { x, y, width, height } = await locator.boundingBox();
    return [x, y, width, height].map(Math.round);
}

const graphBox = (page) => box(page.locator('canvas#graph'));
const previewBox = (page) => box(page.locator('#preview_canvas'));

async function drag(page, from, to) {
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 5 });
    await page.mouse.up();
}

function row(page, panel, name) {
    return page.locator(`${panel} li.cr[data-name="${name}"]`);
}

// Adds a node to an empty graph and selects it
async function openWithNode(editor, type, properties = {}) {
    await editor.open('empty_graph.json');
    await editor.page.evaluate(({ type, properties }) => {
        const node = LiteGraph.createNode(type);
        node.pos = [40, 100];
        Object.assign(node.properties, properties);
        testGraph.add(node);
        testGraph.findNodesByType('core/Output')[0].pos = [450, 100];
        testGraph.list_of_graphcanvas[0].draw(true, true);
    }, { type, properties });
    await editor.select(type);
}

const property = (page, type, name) => page.evaluate(([type, name]) => testGraph.findNodesByType(type)[0].properties[name], [type, name]);

test('the panels have their sizes', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    expect(await graphBox(page)).toEqual([330, 48, 617, 672]);
    expect(await previewBox(page)).toEqual([948, 48, 332, 336]);
    await page.setViewportSize({ width: 1600, height: 900 });
    await expect.poll(() => graphBox(page)).toEqual([330, 48, 854, 852]);
    await expect.poll(() => previewBox(page)).toEqual([1185, 48, 415, 426]);
});

test('the borders between panels can be dragged', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await drag(page, [330, 500], [430, 500]);
    await expect.poll(() => graphBox(page)).toEqual([430, 48, 517, 672]);
    await drag(page, [947, 500], [847, 500]);
    await expect.poll(() => graphBox(page)).toEqual([430, 48, 417, 672]);
    await expect.poll(async () => (await previewBox(page))[2]).toBe(432);
    const [, , , height] = await previewBox(page);
    await drag(page, [1100, 384], [1100, 484]);
    await expect.poll(async () => (await previewBox(page))[3] - height).toBe(100);
    // the graph keeps a minimum size
    await drag(page, [430, 500], [1200, 500]);
    await expect.poll(async () => (await graphBox(page))[2]).toBeLessThan(215);
    expect((await graphBox(page))[2]).toBeGreaterThan(50);
});

test('the icons of the left open and close the drawer, that is the same in the next visit', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await expect(page.locator('.search')).toBeVisible();
    await page.locator('#rail_Properties').click();
    await expect(page.locator('#Properties')).toBeVisible();
    await expect(page.locator('.search')).toBeHidden();
    await page.locator('#rail_Agent').click();
    await expect(page.locator('#Agent')).toBeVisible();
    await expect.poll(() => graphBox(page)).toEqual([330, 48, 617, 672]);
    await page.locator('#rail_Agent').click();
    await expect(page.locator('#Agent')).toBeHidden();
    await expect.poll(() => graphBox(page)).toEqual([60, 48, 887, 672]);
    await editor.open('empty_graph.json');
    await expect.poll(() => graphBox(page)).toEqual([60, 48, 887, 672]);
    await page.locator('#rail_Palette').click();
    await expect(page.locator('.search')).toBeVisible();
});

test('Full Screen leaves the preview and the properties', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.locator('#full_screen').click();
    await expect(page.locator('canvas#graph')).toBeHidden();
    await expect(page.locator('#Properties')).toBeVisible();
    await expect.poll(async () => (await previewBox(page))[3]).toBeGreaterThan(600);
    const [, , width] = await previewBox(page);
    expect(width).toBeGreaterThan(900);
    await expect(page.locator('#full_screen')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('#full_screen')).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => graphBox(page)).toEqual([330, 48, 617, 672]);
    await expect.poll(() => previewBox(page)).toEqual([948, 48, 332, 336]);
    await expect(page.locator('.search')).toBeVisible();
});

test('the Code tab hides the graph and comes back', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await visible(page, 'Code').click();
    await expect(page.locator('canvas#graph')).toBeHidden();
    await expect(page.locator('#code')).toBeVisible();
    await visible(page, 'Graph').click();
    await expect(page.locator('canvas#graph')).toBeVisible();
    await expect(page.locator('#code')).toBeHidden();
});

test('a number can be typed and dragged', async ({ editor, page }) => {
    await openWithNode(editor, 'constants/Number');
    const input = editor.property('value').locator('input');
    await expect(input).toHaveValue('1');
    await input.fill('2.34567');
    await input.press('Enter');
    expect(await property(page, 'constants/Number', 'value')).toBe(2.34567);
    await expect(input).toHaveValue('2.34567'); // with Enter it is not rounded
    await input.fill('3.14159');
    await input.blur();
    expect(await property(page, 'constants/Number', 'value')).toBe(3.1); // without it, it is
    await expect(input).toHaveValue('3.1');
    await input.fill('nothing');
    await input.blur();
    expect(await property(page, 'constants/Number', 'value')).toBe(3.1);

    await input.fill('1');
    await input.press('Enter');
    const { x, y } = await input.boundingBox();
    await drag(page, [x + 20, y + 5], [x + 20, y - 15]); // 20 pixels up, in steps of 0.1
    expect(await property(page, 'constants/Number', 'value')).toBeCloseTo(3, 5);
    await expect(input).toHaveValue('3');
    expect(await page.evaluate(() => testGraph.findNodesByType('constants/Number')[0].outputs[0].label)).toBe('3.000');
});

test('a slider follows the mouse', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.locator('#preview_menu').click();
    const light = row(page, '#preview_settings', 'light_dir_x');
    const slider = light.locator('.slider');
    const { x, y, width, height } = await slider.boundingBox();
    await page.mouse.click(x + width / 4, y + height / 2);
    const value = await page.evaluate(() => vik.app.document.scene_properties.light_dir_x);
    expect(value).toBeCloseTo(-0.5, 1);
    await expect(light.locator('input')).toHaveValue('-0.5');
    await drag(page, [x + 5, y + 5], [x + width + 200, y + 5]);
    expect(await page.evaluate(() => vik.app.document.scene_properties.light_dir_x)).toBe(1); // the maximum
    await page.mouse.move(x + 5, y + 5); // it was released over the graph
    expect(await page.evaluate(() => vik.app.document.scene_properties.light_dir_x)).toBe(1);
    await light.locator('input').fill('-7');
    await light.locator('input').press('Enter');
    expect(await page.evaluate(() => vik.app.document.scene_properties.light_dir_x)).toBe(-1);
});

test('the flags of the material can be changed', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.locator('#rail_Properties').click();
    const flags = () => page.evaluate(() => [vik.app.preview.view.flags.blending, vik.app.preview.view.flags.blending_mode, vik.app.preview.view.flags.two_sided]);
    const before = await flags();
    await row(page, '#Properties', 'blending').locator('span').first().click(); // the whole row can be clicked
    await row(page, '#Properties', 'two_sided').locator('input').click();
    await row(page, '#Properties', 'blending_mode').locator('select').selectOption('screen');
    expect(await flags()).toEqual([!before[0], 'screen', !before[2]]);
});

test('the color picker changes the color', async ({ editor, page }) => {
    await openWithNode(editor, 'constants/Color');
    const color = editor.property('color');
    const selector = color.locator('.selector');
    await expect(selector).toBeHidden();
    await color.locator('input').hover();
    await expect(selector).toBeVisible();
    const field = await color.locator('.saturation-field').boundingBox();
    await page.mouse.click(field.x + field.width - 1, field.y + 1);
    const [r, g, b] = (await property(page, 'constants/Color', 'color')).match(/[^#]{2}/g).map((part) => parseInt(part, 16));
    expect(r > 245 && g < 10 && b < 10, `red expected, got ${[r, g, b]}`).toBe(true);
    const hue = await color.locator('.hue-field').boundingBox();
    await drag(page, [hue.x + 7, hue.y + 10], [hue.x + 7, hue.y + hue.height / 3]); // the top is red, then blue
    const blue = (await property(page, 'constants/Color', 'color')).match(/[^#]{2}/g).map((part) => parseInt(part, 16));
    expect(blue[2] > 240 && blue[0] < 40 && blue[1] < 40, `blue expected, got ${blue}`).toBe(true);
    await color.locator('input').fill('#abc');
    await color.locator('input').press('Enter');
    expect(await property(page, 'constants/Color', 'color')).toBe('#aabbcc');
    await color.locator('input').fill('not a color');
    await color.locator('input').press('Enter');
    await expect(color.locator('input')).toHaveValue('#aabbcc');
});

test('a global property is also in Properties, with its name', async ({ editor, page }) => {
    await openWithNode(editor, 'constants/Number');
    await expect(editor.property('global_name')).toHaveCount(0);
    await editor.property('is_global').locator('input').click();
    await expect(editor.property('global_name')).toHaveCount(1);
    await page.locator('#rail_Properties').click();
    const global = page.locator('#Properties li.folder li.folder');
    await expect(global).toHaveCount(1);
    await expect(global.locator('li.title')).toHaveText('Number');
    const input = global.locator('li.cr[data-name=value]').locator('input');
    await input.fill('5');
    await input.press('Enter');
    await expect(editor.property('value').locator('input')).toHaveValue('5'); // both show the same
    await global.locator('li.cr[data-name=is_global]').locator('input').click();
    await expect(global).toHaveCount(0);
    expect(await property(page, 'constants/Number', 'is_global')).toBe(false);
});

test('removing a global node takes it from Properties', async ({ editor, page }) => {
    await openWithNode(editor, 'constants/Number');
    await editor.property('is_global').locator('input').click();
    await expect(page.locator('#Properties li.folder li.folder')).toHaveCount(1);
    await editor.select('constants/Number');
    await page.keyboard.press('Delete');
    await expect(page.locator('#Properties li.folder li.folder')).toHaveCount(0);
    await expect(editor.property('value')).toHaveCount(0);
    await expect(editor.property('based_on')).toHaveCount(1); // without a node, it shows Output
});

test('Node Details shows Output when nothing is selected', async ({ editor, page }) => {
    await openWithNode(editor, 'constants/Number');
    const empty = await editor.graphPoint([150, 400]);
    await expect(editor.property('based_on')).toHaveCount(0);
    const input = editor.property('value').locator('input');
    await input.fill('7');
    await page.mouse.click(empty.x, empty.y);
    await expect(editor.property('based_on')).toHaveCount(1);
    await expect(page.locator('#material_select')).toHaveCount(0); // the raw shaders do not have it
    expect(await property(page, 'constants/Number', 'value')).toBe(7); // what was being written is kept
    await editor.select('constants/Number');
    await expect(editor.property('value').locator('input')).toHaveValue('7');
});

test('the globals of a graph are listed when it is opened', async ({ editor, page }) => {
    await editor.open('lava.json');
    await expect(page.locator('#Properties li.folder li.folder > div > ul > li.title')).toHaveText(['inner speed', 'outter speed', 'lava texture']);
});

test('folders open and close', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const color = page.locator('#palette [id="constants/Color"]');
    await expect(color).toBeHidden(); // the ones of the palette start closed
    await visible(page, 'Constants').click();
    await expect(color).toBeVisible();
    await visible(page, 'Constants').click();
    await expect(color).toBeHidden();
});

test('the options of a texture depend on its type', async ({ editor, page }) => {
    await openWithNode(editor, 'texture/TextureSample');
    await expect(editor.property('normal_map_type')).toHaveCount(0);
    await editor.property('texture_type').locator('select').selectOption('Normal map');
    await expect(editor.property('normal_map_type')).toHaveCount(1);
});

test('a texture is chosen in a popup', async ({ editor, page }) => {
    await openWithNode(editor, 'texture/TextureSample');
    await editor.property('Texture').locator('button').click();
    await expect(page.getByText('Choose a texture')).toBeVisible();
    await page.locator('#popup-list').getByText('lava.jpg').click();
    await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    await expect(editor.property('name').locator('input')).toHaveValue('lava');
    expect(await property(page, 'texture/TextureSample', 'texture_url')).toBe('assets/textures/texture/lava.jpg');
});

test('the environment is chosen in a popup', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.locator('#preview_menu').click();
    await page.locator('#preview_settings').getByText('Image: default').click();
    await expect(page.getByText('Choose an environment')).toBeVisible();
    await page.locator('#popup-list').getByText('grimmnight_large.jpg').click();
    await page.locator('#preview_menu').click();
    await expect(page.locator('#preview_settings')).toContainText('Image: grimmnight_large');
    expect(await page.evaluate(() => vik.app.document.scene_properties.environment_name)).toBe('grimmnight_large');
});

test('a popup can be moved, and closes outside of it', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await useMenu(page, 'load_graph');
    const popup = page.locator('#w2ui-popup');
    await expect(popup).toBeVisible();
    await expect.poll(() => box(popup)).toEqual([280, 36, 720, 600]); // it grows when it opens
    await drag(page, [600, 60], [650, 90]);
    expect(await box(popup)).toEqual([330, 66, 720, 600]);
    await page.mouse.click(100, 600);
    await expect(popup).toHaveCount(0);
});

test('About is a window in the editor, and also a page with the same text', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await useMenu(page, 'about');
    const title = 'Node Based Shader Editor for three.js';
    await expect(page.locator('#w2ui-popup').getByRole('heading', { name: title })).toBeVisible();
    await expect(page).toHaveURL(/graph=empty_graph\.json/);
    for (const address of ['/about.html', '/readme.html']) {
        await page.goto(address);
        await expect(page).toHaveURL(/about\.html$/);
        await expect(page.getByRole('heading', { name: title })).toBeVisible();
    }
    const examples = await page.locator('a[href*="graph="]').evaluateAll((links) => links.map((link) => new URL(link.href).searchParams.get('graph')));
    expect(examples.length).toBeGreaterThan(0);
    for (const name of examples) expect((await page.request.get(`/graphs/${name}`)).ok(), name).toBe(true);
});

test('About can be maximized', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await useMenu(page, 'about');
    await expect(page.getByText('final degree', { exact: false })).toBeVisible();
    const popup = page.locator('#w2ui-popup');
    const before = [240, 36, 800, 600];
    await expect.poll(() => box(popup)).toEqual(before);
    await popup.getByRole('button', { name: 'Max' }).click();
    await expect.poll(() => box(popup)).toEqual([5, 3, 1270, 710]);
    await expect(popup).toHaveCSS('transition-property', 'opacity, transform'); // it is not changing its size
    await popup.getByRole('button', { name: 'Max' }).click();
    await expect.poll(() => box(popup)).toEqual(before);
    await expect(popup).toHaveCSS('transition-property', 'opacity, transform'); // it is not changing its size
    await popup.getByRole('button', { name: 'Close' }).click();
    await expect(popup).toHaveCount(0);
});

test('New can be refused', async ({ editor, page }) => {
    await editor.open();
    await useMenu(page, 'clean_graph');
    await expect(page.locator('#w2ui-popup')).toHaveCSS('opacity', '1');
    await page.mouse.click(50, 650); // outside, it has to be answered
    await expect(page.locator('#new_material')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    expect(await editor.nodeTypes()).toHaveLength(11);
});

test('a mesh dropped on the preview is shown', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const mesh = fs.readFileSync(new URL('../assets/meshes/suzanne_low.obj', import.meta.url)).toString('base64');
    await page.evaluate((base64) => {
        const data = new DataTransfer();
        data.items.add(new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], 'mine.obj'));
        document.getElementById('preview_canvas').dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
    }, mesh);
    await expect.poll(() => page.evaluate(() => vik.app.preview.view.mesh)).toBe('drop_mesh');
    await page.locator('#mesh_select').selectOption('box');
    expect(await page.evaluate(() => vik.app.preview.view.mesh)).toBe('box');
    await page.locator('#mesh_select').selectOption('drop_mesh');
    expect(await page.evaluate(() => vik.app.preview.view.mesh)).toBe('drop_mesh');
});

test('the search box brings the folders back', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.locator('.search').fill('fresnel');
    await expect(visible(page, 'Constants')).toHaveCount(0);
    await page.locator('.search').fill('');
    await expect(visible(page, 'Constants')).toHaveCount(1);
    await expect(page.locator('#palette [id="constants/Color"]')).toBeHidden(); // closed, as it was
});

test('the search of nodes is over the panels, and adds the one clicked', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const [x, y] = await graphBox(page);
    await page.mouse.dblclick(x + 150, y + 300);
    await page.keyboard.type('voronoi');
    const result = page.locator('.litesearchbox .lite-search-item').first();
    await expect(result).toHaveText('procedural/Voronoi');
    // a real click, that fails if something covers it
    await result.click({ timeout: 3000 });
    expect(await editor.nodeTypes()).toContain('procedural/Voronoi');
});

test('the work that a graph is based on is shown, and saved with it', async ({ editor, page }) => {
    const url = 'https://www.donmccurdy.com/2019/03/17/three-nodematerial-introduction/';
    const credits = page.locator('#credits');
    const getSaved = () => page.evaluate(() => JSON.parse(decodeURIComponent(vik.app.files.saveGraph().url.split(',').slice(1).join(',')))
        .nodes.find((node) => node.type === 'core/Output').properties.based_on);
    await editor.open('wobbly_ball.json');
    await expect(credits).toHaveText(`based on: ${url}`);
    await expect(credits.locator('a')).toHaveAttribute('href', url);
    await credits.locator('a').click({ trial: true }); // nothing covers it
    expect(await getSaved()).toBe(url);

    // it can be written, and only web pages are links
    const selectOutput = () => page.evaluate(() => vik.app.inspector.select(vik.app.graph.findNodesByType('core/Output')[0]));
    await selectOutput();
    await editor.openCredits();
    const field = row(page, '#Details', 'based_on').locator('input');
    await expect(field).toHaveValue(url);
    await field.fill('javascript:alert(1)');
    await expect(credits).toHaveText('based on: javascript:alert(1)');
    await expect(credits.locator('a')).toHaveCount(0);
    expect(await getSaved()).toBe('javascript:alert(1)');
    await field.fill('');
    await expect(credits).toHaveCount(0);
    expect(await getSaved()).toBe('');

    // another graph does not keep it
    await field.fill('someone');
    await page.evaluate(() => vik.app.files.openGraph('glass.json'));
    await expect(credits).toHaveCount(0);
    await selectOutput();
    await expect(field).toHaveValue(''); // it was saved before this property

    // also with a file dropped on the graph
    await page.evaluate((based_on) => {
        const content = testGraph.serialize();
        content.nodes.find((node) => node.type === 'core/Output').properties.based_on = based_on;
        testGraph.list_of_graphcanvas[0].onDropFile(JSON.stringify(content), 'mine.json');
    }, url);
    await expect(credits).toHaveText(`based on: ${url}`);
});

test('the author and the license are shown over the preview, and are in the exported code', async ({ editor, page }) => {
    const credits = page.locator('#credits');
    await editor.open('glass.json');
    await expect(credits).toHaveCount(0);
    await page.evaluate(() => vik.app.inspector.select(vik.app.graph.findNodesByType('core/Output')[0]));
    await editor.openCredits();
    const license = row(page, '#Details', 'license').locator('select');
    await expect(license).toHaveValue('None'); // it was saved before this property
    await row(page, '#Details', 'author').locator('input').fill('Ana');
    await license.selectOption('CC-BY-4.0');
    await row(page, '#Details', 'based_on').locator('input').fill('something');
    await expect(credits).toHaveText('by Ana · CC BY 4.0 · based on: something');
    await expect(credits.locator('a')).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/');

    // it goes with the graph
    const { url } = await page.evaluate(() => vik.app.files.createLink());
    await page.evaluate(() => vik.app.files.openGraph('lava.json'));
    await expect(credits).toHaveCount(0);
    await page.evaluate((url) => vik.app.files.openLink(url), url);
    await expect(credits).toHaveText('by Ana · CC BY 4.0 · based on: something');

    // a file of somebody else can't write code in what is exported
    await page.evaluate(() => {
        const { properties } = vik.app.graph.findNodesByType('core/Output')[0];
        properties.author = 'Ana\nalert(1)\u2028alert(2) --><script>';
        properties.license = '<b>mine</b>';
    });
    const files = await page.evaluate(async () => (await vik.app.createExport({ format: 'material' })).files.map(({ path, text }) => ({ path, text })));
    expect(files[0].text.split(/[\n\u2028]/).slice(0, 4)).toEqual(['// Author: Ana alert(1) alert(2) --><script>', '// License: <b>mine</b>', '// Based on: something', '//']);
    const [page_file] = await page.evaluate(async () => (await vik.app.createExport({ format: 'scene', single: true, images: false, environment: false })).files.map(({ text }) => ({ text })));
    expect(page_file.text.startsWith('<!DOCTYPE html>\n<!--\n    Author: Ana alert(1) alert(2) -script\n    License: bmine/b\n')).toBe(true);
});

test('the skybox is hidden until it is asked for, and a graph can choose it and the grid', async ({ editor, page }) => {
    const shown = () => page.evaluate(() => [vik.app.preview.view.show_grid, vik.app.preview.view.show_skybox]);
    const open = async (name) => {
        await page.evaluate((name) => vik.app.files.openGraph(name), name);
        await expect.poll(() => page.evaluate(() => vik.app.preview.view.mesh)).toBe(name === 'hologram.json' ? 'suzanne' : 'box');
    };
    await editor.open('hologram.json');
    expect(await shown()).toEqual([false, false]);
    const saved = await page.evaluate(() => JSON.parse(decodeURIComponent(vik.app.files.saveGraph().url.split(',').slice(1).join(','))));
    expect([saved.show_grid, saved.show_skybox]).toEqual([false, undefined]); // only what is not the usual

    // the next one has what the person chose
    await open('checkers.json');
    expect(await shown()).toEqual([true, false]);
    await usePreviewSwitch(page, 'grid');
    await usePreviewSwitch(page, 'cubemap');
    await open('hologram.json');
    expect(await shown()).toEqual([false, false]);
    await open('checkers.json');
    expect(await shown()).toEqual([false, true]);

    // the skybox is saved with the graph if it is seen
    const content = await page.evaluate(() => vik.app.document.getContent());
    expect([content.show_grid, content.show_skybox]).toEqual([false, true]);
    await usePreviewSwitch(page, 'cubemap');
    await page.evaluate((content) => vik.app.document.setContent(content), content);
    expect(await shown()).toEqual([false, true]);
});

test('Tab searches a node to add it, only if the graph has the focus', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const [x, y] = await graphBox(page);
    await page.locator('#undo').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('.litesearchbox')).toHaveCount(0);
    await page.mouse.click(x + 150, y + 400);
    await page.keyboard.press('Tab');
    await expect(page.locator('.litesearchbox')).toHaveCount(1);
    await page.keyboard.type('voronoi');
    await page.keyboard.press('Enter');
    await expect.poll(() => editor.nodeTypes()).toContain('procedural/Voronoi');
});

test('the inputs and the outputs of a node say what they are', async ({ editor, page }) => {
    await openWithNode(editor, 'texture/TextureSample');
    const canvas = page.locator('canvas#graph');
    const move = async (target) => {
        const { x, y } = await editor.graphPoint(target);
        await page.mouse.move(x, y);
    };
    await move({ type: 'texture/TextureSample', input: 0 });
    await expect(canvas).toHaveAttribute('title', /TextureCoords/);
    await move([300, 400]);
    await expect(canvas).toHaveAttribute('title', '');
});
