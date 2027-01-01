// The graphs that the person saves in the browser.
import { test, expect } from './editor.mjs';

const content = (page) => page.evaluate(() => JSON.parse(JSON.stringify(vik.app.document.getContent())));
const types = (page) => page.evaluate(() => ['material', 'postprocess'].map((name) => vik.app.graphs[name]._nodes.map(({ type }) => type).sort()));
const dialog = (page) => page.getByRole('dialog', { name: 'Save in the Browser' });
const cards = (page) => page.locator('#saved_graphs li');
const names = (page) => cards(page).evaluateAll((items) => items.map((item) => item.dataset.name));
const load = (page) => page.locator('#load_graph').click();
const closeWindow = async (page) => {
    await page.locator('#w2ui-popup .title-button').click();
    await expect(page.locator('#w2ui-popup')).toHaveCount(0);
};

async function save(page, name) {
    await page.locator('#save_graph').click();
    await dialog(page).getByRole('textbox').fill(name);
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toHaveCount(0);
}

test('a graph is saved with a name and opened in the next visit', async ({ editor, page }) => {
    await editor.open('lava.json');
    await load(page);
    await expect(page.locator('#popup-list #Lava')).toBeVisible();
    await expect(page.locator('#w2ui-popup h3'), 'there is nothing to separate').toHaveCount(0);
    await closeWindow(page);

    const before = await content(page);
    await save(page, '  My   <b>lava</b> ');
    await expect(page.locator('#graph_saved')).toContainText('My <b>lava</b>');

    await editor.open('empty_graph.json');
    await load(page);
    await expect(page.locator('#w2ui-popup h3')).toHaveText(['Saved in this browser', 'Examples']);
    expect(await names(page)).toEqual(['My <b>lava</b>']);
    expect(await cards(page).locator('img').evaluate(async (image) => { await image.decode(); return image.naturalWidth; })).toBeGreaterThan(50);
    await cards(page).getByRole('button', { name: 'My <b>lava</b>', exact: true }).click();
    await expect.poll(() => content(page), 'as it was, also its places').toEqual(before);

    // the name is there to save it again
    await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    await page.keyboard.press('Control+s');
    await expect(dialog(page).getByRole('textbox')).toHaveValue('My <b>lava</b>');
    await expect(dialog(page).getByRole('button', { name: 'Replace' })).toBeVisible();
});

test('the same name replaces it, and another graph does not have the name', async ({ editor, page }) => {
    await editor.open('lava.json');
    const [lava] = await types(page);
    await save(page, 'One');
    await page.evaluate(() => vik.app.files.openGraph('glass.json'));
    await page.locator('#save_graph').click();
    await expect(dialog(page).getByRole('textbox')).toHaveValue('');
    await expect(dialog(page).getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
    await dialog(page).getByRole('textbox').fill('One');
    await expect(page.locator('#save_replaces')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toHaveCount(0);
    const [glass] = await types(page);
    expect(glass).not.toEqual(lava);

    await page.evaluate(() => vik.app.files.openGraph('lava.json'));
    await load(page);
    await expect.poll(() => names(page)).toEqual(['One']);
    await cards(page).getByRole('button', { name: 'One', exact: true }).click();
    await expect.poll(async () => (await types(page))[0]).toEqual(glass);
});

test('they are searched, hidden by the filters of the examples, and deleted after a question', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await save(page, 'Red car');
    await save(page, 'Blue sea');
    await load(page);
    await expect.poll(() => names(page)).toEqual(['Blue sea', 'Red car']);
    const search = page.locator('#graph_filters').getByRole('searchbox');
    await search.fill('car');
    await expect.poll(() => names(page)).toEqual(['Red car']);
    await search.fill('');
    const category = (name) => page.locator('#graph_filters').getByRole('button', { name });
    await category('Stone & ground').click();
    await expect(cards(page)).toHaveCount(0);
    await category('All').click();
    await expect(cards(page)).toHaveCount(2);

    await page.getByRole('button', { name: 'Delete Red car' }).click();
    await page.getByRole('button', { name: 'Keep' }).click();
    await expect(cards(page)).toHaveCount(2);
    await page.getByRole('button', { name: 'Delete Red car' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect.poll(() => names(page)).toEqual(['Blue sea']);
    await closeWindow(page);
    await load(page);
    await expect.poll(() => names(page)).toEqual(['Blue sea']);
});

test('only one of its graphs can be taken', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes', 'only the node materials can draw Nebula');
    await editor.open('nebula.json');
    const [, glow] = await types(page);
    await save(page, 'Mine');
    await page.evaluate(() => vik.app.files.openGraph('lava.json'));
    const [lava] = await types(page);
    await load(page);
    await page.locator('#graph_parts').getByRole('checkbox', { name: 'Graph', exact: true }).uncheck();
    await cards(page).getByRole('button', { name: 'Mine', exact: true }).click();
    await expect.poll(() => types(page)).toEqual([lava, glow]);
    expect(await page.evaluate(() => vik.app.files.saved_name)).toBe(null);
});

test('without space it says it, and what was saved stays', async ({ editor, page }) => {
    await editor.open('lava.json');
    await save(page, 'One');
    const key = 'ez-shader-editor.saved.One';
    const before = await page.evaluate((key) => localStorage.getItem(key), key);
    await page.evaluate(() => {
        for (let size = 4e6; size >= 1; size = Math.floor(size / 2)) {
            try {
                for (let i = 0; ; ++i) localStorage.setItem(`full.${size}.${i}`, 'x'.repeat(size));
            } catch { /* now with less */ }
        }
    });
    await page.locator('#save_graph').click();
    await dialog(page).getByRole('textbox').fill('Two');
    await page.keyboard.press('Enter');
    await expect(dialog(page).getByRole('alert')).toContainText('no space left');
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(before);
    expect(await page.evaluate(() => localStorage.getItem('ez-shader-editor.saved.Two'))).toBe(null);
});
