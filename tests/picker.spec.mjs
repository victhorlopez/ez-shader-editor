// The search and the filters of the examples.
import fs from 'node:fs';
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

test.describe('what is replaced', () => {
    const part = (page, name) => page.locator('#graph_parts').getByRole('checkbox', { name, exact: true });
    const card = (page, name) => page.locator(`#popup-list #${name}`);
    const load = (page) => page.locator('#load_graph').click();
    const types = (page) => page.evaluate(() => ['material', 'postprocess'].map((name) => vik.app.graphs[name]._nodes.map(({ type }) => type).sort()));
    const active = (page) => page.evaluate(() => vik.app.graphs.active_name);
    const saved = (page) => page.evaluate(() => JSON.parse(JSON.stringify(vik.app.document.getContent())));
    const alert = (page) => page.getByRole('dialog', { name: 'Notification' });

    test('each example says what it has, and the ones without it can not be chosen', async ({ editor, page }) => {
        await openMenu(editor, page);
        for (const [name, label] of [['Lava', 'Material'], ['Hair', 'Material'], ['Outline', 'Post-FX'], ['Nebula', 'Material + Post-FX']]) await expect(card(page, name).locator('.parts')).toHaveText(label);
        await expect(part(page, 'Graph')).toBeChecked();
        await expect(part(page, 'Post-FX Graph')).toBeChecked();
        const disabled = () => page.locator('#popup-list li[aria-disabled="true"]').evaluateAll((items) => items.map(({ id }) => id));
        expect(await disabled()).toEqual([]);
        await part(page, 'Post-FX Graph').uncheck();
        await expect(part(page, 'Graph'), 'one has to stay').toBeDisabled();
        expect(await disabled()).toEqual(getNames(catalog.filter(({ graphs }) => !graphs.includes('material'))));
        await part(page, 'Post-FX Graph').check();
        await part(page, 'Graph').uncheck();
        await expect(part(page, 'Post-FX Graph')).toBeDisabled();
        expect(await disabled()).toEqual(getNames(catalog.filter(({ graphs }) => !graphs.includes('postprocess'))));
        expect((await shown(page))[0], 'the ones that can be chosen are the first').toBe('Reactor_core');
        const before = await types(page);
        await card(page, 'Lava').click({ force: true });
        await expect(page.locator('#graph_parts')).toBeVisible();
        expect(await types(page)).toEqual(before);
    });

    test('only the material, or only the post-process', async ({ editor, page, renderer }) => {
        test.skip(renderer !== 'three-nodes', 'only the node materials can draw Nebula');
        await editor.open('lava.json');
        const [lava, nothing] = await types(page);
        await load(page);
        await card(page, 'Nebula').click();
        await expect.poll(async () => (await types(page))[1]).toEqual(['postprocess/Bloom', 'postprocess/SceneColor', 'postprocess/ScreenOutput']);
        const [nebula, glow] = await types(page);
        expect(nebula).not.toEqual(lava);
        expect(await active(page)).toBe('material');

        await load(page);
        await part(page, 'Post-FX Graph').uncheck();
        await card(page, 'Lava').click();
        await expect.poll(() => types(page)).toEqual([lava, glow]);
        await page.evaluate(() => vik.app.history.undo());
        expect(await types(page)).toEqual([nebula, glow]);

        await load(page); // it is both again
        await expect(part(page, 'Post-FX Graph')).toBeChecked();
        await card(page, 'Lava').click();
        await expect.poll(() => types(page)).toEqual([lava, nothing]);

        const { mesh, camera, scene_properties } = await saved(page);
        await load(page);
        await part(page, 'Graph').uncheck();
        await card(page, 'Nebula').click();
        await expect.poll(() => types(page)).toEqual([lava, glow]);
        expect(await active(page)).toBe('postprocess');
        const after = await saved(page);
        expect([after.mesh, after.camera, after.scene_properties], 'the scene is of the material').toEqual([mesh, camera, scene_properties]);
    });

    test('also from a file and a link', async ({ editor, page, renderer }) => {
        test.skip(renderer !== 'three-nodes', 'only the node materials can draw Nebula');
        await editor.open('nebula.json');
        const [nebula, glow] = await types(page);
        const link = await page.evaluate(async () => (await vik.app.files.createLink()).url);
        await editor.open('lava.json');
        const [lava] = await types(page);
        await load(page);
        await part(page, 'Graph').uncheck();
        await page.locator('#graph_link input').fill(link);
        await page.locator('#graph_link button').click();
        await expect.poll(() => types(page)).toEqual([lava, glow]);

        const openFile = async (only, content) => {
            await load(page);
            await part(page, only === 'material' ? 'Post-FX Graph' : 'Graph').uncheck();
            const chooser = page.waitForEvent('filechooser');
            await page.locator('#material_file').click();
            await (await chooser).setFiles({ name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(content)) });
        };
        const read = (name) => JSON.parse(fs.readFileSync(new URL(`../graphs/${name}.json`, import.meta.url), 'utf8'));
        await openFile('material', read('nebula'));
        await expect.poll(() => types(page)).toEqual([nebula, glow]);
        for (const [only, name, message] of [['material', 'empty_postprocess', 'not a material'], ['postprocess', 'lava', 'does not have a post-process']]) {
            await openFile(only, read(name));
            await expect(alert(page)).toContainText(message);
            await page.keyboard.press('Enter');
            await expect(alert(page)).toHaveCount(0);
            expect(await types(page)).toEqual([nebula, glow]);
        }
    });
});
