// The preview is only drawn when something changes
import { test, expect, inParts } from './editor.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer === 'ez', 'it is always drawn'));

// Counts what is drawn from now on
const count = (page) => page.evaluate(() => {
    const { renderer } = vik.app.preview;
    const { render } = Object.getPrototypeOf(renderer);
    window.draws = 0;
    renderer.render = function (view) {
        ++window.draws;
        return render.call(this, view);
    };
});

// Nothing is drawn in some frames
const waitForIdle = (page) => expect.poll(() => page.evaluate(async () => {
    window.draws = 0;
    for (let i = 0; i < 10; ++i) await new Promise(requestAnimationFrame);
    return window.draws;
}), { timeout: 15000 }).toBe(0);

const changes = {
    mesh: () => vik.app.preview.setMesh('box'),
    grid: () => vik.app.preview.toggle('show_grid'),
    skybox: () => vik.app.preview.toggle('show_skybox'),
    camera: () => { vik.app.preview.view.camera = [1, 1, 2]; },
    size: () => { const { renderer } = vik.app.preview; renderer.resize(300, 200); },
    environment: () => vik.app.setEnvironment(vik.app.images.cubemap.find((file) => !file.startsWith(vik.app.textures.environment))),
    image: () => { const name = Object.keys(vik.app.textures.entries).find((name) => !vik.app.textures.entries[name].cube); vik.app.textures.update(name); },
    material: () => vik.app.compiler.compile(true, true),
    graph: () => vik.app.files.openGraph('checkers.json'),
    light: () => vik.app.preview.toggle('show_light'),
    tones: () => { vik.app.document.scene_properties.tone_mapping = 'Neutral'; },
};
const ONLY_NODES = ['light', 'tones']; // the raw shader has its own light

for (const [part, names] of inParts(Object.keys(changes), 4)) test(`it is not drawn if nothing changes, and it is with any change, part ${part}`, async ({ editor, page, renderer }) => {
    await editor.open('lee.json');
    await count(page);
    await waitForIdle(page);
    for (const name of names) {
        if (ONLY_NODES.includes(name) && renderer !== 'three-nodes') continue;
        if (name === 'material') await page.evaluate(() => { // other code
            const node = LiteGraph.createNode('constants/Color');
            vik.app.graph.add(node);
            node.connect(0, vik.app.graph.getOutputNode(), 0);
        });
        await page.evaluate(changes[name]);
        await expect.poll(() => page.evaluate(() => window.draws), name).toBeGreaterThan(0);
        await waitForIdle(page);
    }

    // the mouse
    const box = await page.locator('#preview_canvas').boundingBox();
    await page.mouse.move(box.x + 50, box.y + 50);
    await page.mouse.down();
    await page.mouse.move(box.x + 90, box.y + 50, { steps: 3 });
    await page.mouse.up();
    await expect.poll(() => page.evaluate(() => window.draws), 'mouse').toBeGreaterThan(0);
});

test('what uses the time is always drawn', async ({ editor, page }) => {
    await editor.open('animated_material.json');
    await count(page);
    await page.waitForTimeout(1500); // more than what it is drawn after a change
    expect(await page.evaluate(async () => {
        window.draws = 0;
        for (let i = 0; i < 20; ++i) await new Promise(requestAnimationFrame);
        return window.draws;
    })).toBeGreaterThanOrEqual(19);
});

test('a post-process that does not move is not drawn again, until a number of it changes', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes', 'only the node materials can draw them');
    await editor.open('outline.json');
    await count(page);
    await waitForIdle(page);
    await page.evaluate(() => {
        const node = vik.app.graph.findNodesByType('constants/Number')[0];
        node.properties.value += 0.1;
        vik.app.compiler.compile(true, true);
    });
    await expect.poll(() => page.evaluate(() => window.draws)).toBeGreaterThan(0);
    await waitForIdle(page);
    await page.locator('#postprocess').click();
    await expect.poll(() => page.evaluate(() => window.draws)).toBeGreaterThan(0);

    // the grain of this one moves
    await editor.open('vignette.json');
    await count(page);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(async () => {
        window.draws = 0;
        for (let i = 0; i < 20; ++i) await new Promise(requestAnimationFrame);
        return window.draws;
    })).toBeGreaterThanOrEqual(19);
});
