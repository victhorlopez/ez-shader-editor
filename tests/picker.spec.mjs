// The search and the filters of the examples.
import { readCatalog } from '../catalog.mjs';
import { test, expect } from './editor.mjs';

const catalog = readCatalog();
const getNames = (examples) => examples.map(({ name }) => name);
const shown = (page) => page.locator('#popup-list li:not(#material_file)').evaluateAll((items) => items.map(({ id }) => id));
const filters = (page) => page.locator('#graph_filters');

async function openMenu(editor, page) {
    await editor.open();
    await page.locator('#load_graph').click();
    await expect.poll(() => shown(page)).toEqual(getNames(catalog));
}

test('the features come from the graphs', () => {
    const get = (name) => catalog.find((example) => example.name === name);
    expect(get('Car_paint')).toMatchObject({ material: 'physical', features: ['clearcoat'] });
    expect(get('Glass').features).toEqual(['transparent']);
    expect(get('Leaf').features).toEqual(['cutout']);
    expect(get('Lava_rock').features, 'the lava inside moves').toContain('animated');
    expect(get('Material_physical').features).toEqual(['displaced', 'clearcoat']);
});

test('the examples are found by name, tag, feature and type', async ({ editor, page }) => {
    await openMenu(editor, page);
    const search = filters(page).getByRole('searchbox');
    await expect(search).toBeFocused();
    for (const [text, names] of [
        ['lava ro', ['Lava_rock']],
        ['CAR', ['Car_paint', 'Carbon_fiber', 'Cartoon_water']],
        ['clearcoat flakes', ['Car_paint']],
        ['cutout', ['Leaf', 'Dissolve', 'Explosion', 'Fake_volume']],
        ['basic animated', ['Explosion', 'Fake_volume', 'Hologram', 'Nebula']],
    ]) {
        await search.fill(text);
        await expect.poll(() => shown(page), text).toEqual(names);
    }
    await search.fill('nothing like this');
    await expect(page.locator('#no_examples')).toBeVisible();
    await search.fill('');
    await expect.poll(() => shown(page)).toEqual(getNames(catalog));
});

test('a category and a type filter together', async ({ editor, page }) => {
    await openMenu(editor, page);
    const stones = catalog.filter(({ category }) => category === 'Stone & ground');
    const button = filters(page).getByRole('button', { name: 'Stone & ground' });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => shown(page)).toEqual(getNames(stones));
    await filters(page).getByRole('combobox').selectOption('physical');
    await expect.poll(() => shown(page)).toEqual(['Material_physical', 'Marble', 'Black_opal']);
    await filters(page).getByRole('button', { name: 'All' }).click();
    await expect.poll(() => shown(page)).toEqual(getNames(catalog.filter(({ material }) => material === 'physical')));
    await page.locator('#popup-list #Glass').click();
    await expect.poll(() => editor.nodeTypes()).toContain('math/Fresnel');
});

test('only the categories with examples are shown', async ({ editor, page }) => {
    await openMenu(editor, page);
    const used = [...new Set(catalog.map(({ category }) => category))].sort();
    await expect(filters(page).getByRole('button')).toHaveText(['All', ...used]);
});

test('the demos are hidden when choosing a material', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await editor.dragFromPalette('materials/Material', 250, 200);
    await expect.poll(() => page.evaluate(() => testGraph.findNodesByType('materials/Material').length)).toBe(1);
    await editor.property('graph').locator('button').click();
    await expect.poll(() => shown(page)).toEqual(getNames(catalog.filter(({ kind }) => kind === 'material')));
    await filters(page).getByRole('searchbox').fill('grass');
    await expect(page.locator('#no_examples')).toBeVisible();
    await expect(page.locator('#material_file')).toBeVisible();
    await filters(page).getByRole('checkbox').check();
    await expect.poll(() => shown(page)).toEqual(['Grass']);
});
