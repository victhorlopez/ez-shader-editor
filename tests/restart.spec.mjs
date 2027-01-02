// The tests share a page, where the editor starts again for each one (see SharedPage in editor.mjs). It has to be the same as loading it.
import { test, expect, useMenu } from './editor.mjs';

// What is seen and what is saved
function look(page) {
    return page.evaluate(async () => {
        vik.app.preview.view.show_grid = false;
        await vik.app.settle();
        for (let i = 0; i < 5; ++i) await new Promise(requestAnimationFrame);
        const copy = document.createElement('canvas');
        copy.width = copy.height = 32;
        const context = copy.getContext('2d');
        await new Promise((resolve) => requestAnimationFrame(() => {
            vik.app.preview.render(); // it can only be read just after it is drawn
            context.drawImage(document.getElementById('preview_canvas'), 0, 0, 32, 32);
            resolve();
        }));
        const names = (root) => [...root.querySelectorAll('*')].filter(({ id }) => id).map(({ id, hidden }) => `${id} ${hidden}`);
        return {
            pixels: [...context.getImageData(0, 0, 32, 32).data],
            state: {
                content: vik.app.document.getContent(), view: vik.app.preview.view, renderer: vik.app.preview.renderer_id, live_update: vik.app.compiler.live_update,
                previews: vik.app.previews.enabled, model: [vik.app.preview.has_model, vik.app.preview.shows_model, vik.app.preview.model_size], undo: [vik.app.history.can_undo, vik.app.history.can_redo], actions: vik.agent.actions.length,
                copies: vik.app.files.copies.length, saved: vik.app.files.saved_content, storage: { ...localStorage }, images: Object.keys(vik.app.textures.entries).sort(),
                text: document.getElementById('layout').innerText, elements: names(document.getElementById('layout')),
            },
        };
    });
}

test('starting again is the same as loading the page', async ({ editor, page, shared }) => {
    shared.must_load = true;
    await editor.open('snow.json');
    const loaded = await look(page);

    // changes everything that a test can change
    await editor.open('lava.json');
    const box = await page.locator('#preview_canvas').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 30, { steps: 4 });
    await page.mouse.up();
    await page.mouse.wheel(0, 300);
    await page.getByText('Code', { exact: true }).click();
    await page.evaluate(async () => {
        vik.app.setEnvironment('studio.jpg');
        Object.assign(vik.app.document.scene_properties, { environment_intensity: 2, environment_rotation: 90, tone_mapping: 'AgX' });
        vik.app.preview.toggle('show_skybox');
        vik.app.preview.toggle('show_grid');
        vik.app.preview.toggle('show_light');
        vik.app.preview.toggle('show_environment');
        vik.app.compiler.setLiveUpdate(false);
        if (vik.app.preview.has_node_previews) vik.app.togglePreviews();
        await vik.app.preview.addModelFile(new File(['v 0 0 0\nv 1 0 0\nv 0 1 0\nvn 0 0 1\nvt 0 0\nf 1/1/1 2/1/1 3/1/1\n'], 'mine.obj'));
        vik.app.files.keepCopy(vik.app.document.getContent());
        vik.app.graph.add(LiteGraph.createNode('constants/Color'));
        vik.app.history.finish();
        await vik.agent.run('get_graph');
    });
    expect(await page.evaluate(() => vik.app.preview.shows_model)).toBe(true);
    await useMenu(page, 'clean_graph'); // a popup is left open
    await shared.clean(page.viewportSize());
    expect(shared.must_load).toBe(false);

    await editor.open('snow.json');
    const started = await look(page);
    expect(started.state).toEqual(loaded.state);
    const difference = started.pixels.reduce((sum, value, i) => sum + Math.abs(value - loaded.pixels[i]), 0) / started.pixels.length;
    expect(difference).toBeLessThan(0.5);
});

test('the search of nodes does not stay after stopping', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const { x, y } = await editor.graphPoint([150, 300]);
    await page.mouse.dblclick(x, y);
    await expect(page.locator('.litesearchbox')).toBeVisible();
    await editor.open('empty_graph.json');
    await expect(page.locator('.litesearchbox')).toHaveCount(0);
    await page.locator('.search').fill('fresnel');
    await expect(page.locator('.search')).toHaveValue('fresnel');
});
