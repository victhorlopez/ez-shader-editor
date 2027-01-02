// Opening and saving graphs, Undo and Redo, and what is kept in the browser.
import fs from 'node:fs';
import { test, expect, canDraw, inParts, waitForHistory as settle, useMenu } from './editor.mjs';

const graphs = fs.readdirSync(new URL('../graphs', import.meta.url)).filter((file) => file.endsWith('.json'));
const undo = '#undo', redo = '#redo';

// The graph without what is only calculated
function content(page) {
    return page.evaluate(() => {
        const { nodes, links, groups, scene_properties, node_flags, material } = JSON.parse(JSON.stringify(vik.app.document.getContent()));
        return {
            nodes: nodes.map(({ id, type, pos, title, properties }) => ({ id, type, pos, title, properties })).sort((a, b) => a.id - b.id),
            links: links.map((link) => link.slice(1, 5).join()).sort(), groups, scene_properties, node_flags, material,
        };
    });
}

async function openWithColor(editor) {
    await editor.open('empty_graph.json');
    await editor.page.evaluate(() => {
        testGraph.findNodesByType('core/Output')[0].pos = [420, 150];
        testGraph.list_of_graphcanvas[0].draw(true, true);
    });
    await settle(editor.page);
    await editor.dragFromPalette('constants/Color', 120, 200);
    await settle(editor.page);
}

const tryContent = (page, data) => page.evaluate((data) => {
    try {
        vik.app.document.setContent(data);
        return null;
    } catch (error) {
        return error.message;
    }
}, data);

test('adding, connecting and moving nodes can be undone', async ({ editor, page }) => {
    await openWithColor(editor);
    const added = await content(page);
    await editor.dragOnGraph({ type: 'constants/Color', output: 0 }, { type: 'core/Output', input: 0 });
    await settle(page);
    const connected = await content(page);
    const code = (await editor.expectCompiled()).fragment;
    await editor.dragOnGraph({ type: 'constants/Color' }, [100, 330]);
    await settle(page);
    const moved = await content(page);
    expect(moved.nodes).not.toEqual(connected.nodes);

    await page.keyboard.press('Control+z');
    expect(await content(page)).toEqual(connected);
    await page.keyboard.press('Control+z');
    expect(await content(page)).toEqual(added);
    await page.keyboard.press('Control+Shift+Z');
    expect(await content(page)).toEqual(connected);
    expect((await editor.expectCompiled()).fragment).toBe(code);
    await page.keyboard.press('Control+y');
    expect(await content(page)).toEqual(moved);
    await settle(page);
    await expect(page.locator(redo)).toBeDisabled();
    await page.locator(undo).click();
    expect(await content(page)).toEqual(connected);
});

test('a removed node comes back with its links, in the same place of the screen', async ({ editor, page }) => {
    await editor.open('lava.json');
    await page.evaluate(() => {
        const { ds } = testGraph.list_of_graphcanvas[0];
        ds.scale = 0.7;
        ds.offset[0] = 33;
    });
    await settle(page);
    const before = await content(page);
    const code = (await editor.expectCompiled()).fragment;
    await page.evaluate(() => {
        const canvas = testGraph.list_of_graphcanvas[0];
        canvas.selectNodes(testGraph._nodes.filter(({ type }) => type !== 'core/Output').slice(0, 4));
        canvas.deleteSelectedNodes();
    });
    await settle(page);
    expect((await content(page)).nodes.length).toBe(before.nodes.length - 4);
    await page.locator(undo).click();
    expect(await content(page)).toEqual(before);
    expect((await editor.expectCompiled()).fragment).toBe(code);
    expect(await page.evaluate(() => { const { ds } = testGraph.list_of_graphcanvas[0]; return [ds.scale, ds.offset[0]]; })).toEqual([0.7, 33]);
});

test('a property that is written or dragged is one step', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        const node = LiteGraph.createNode('constants/Number');
        node.pos = [50, 50];
        testGraph.add(node);
        testGraph.list_of_graphcanvas[0].selectNodes([node]);
        vik.app.inspector.select(node);
    });
    await settle(page);
    const value = () => page.evaluate(() => testGraph.findNodesByType('constants/Number')[0].properties.value);
    const input = editor.property('value').locator('input');
    await input.fill('5');
    await input.press('Enter');
    await settle(page);
    const { x, y } = await input.boundingBox();
    await page.mouse.move(x + 10, y + 5);
    await page.mouse.down();
    await page.mouse.move(x + 10, y - 40, { steps: 5 });
    await settle(page); // stopping in the middle is not a step
    await page.mouse.move(x + 10, y - 95, { steps: 5 });
    await page.mouse.up();
    await settle(page);
    expect(await value()).toBeGreaterThan(5);
    await page.keyboard.press('Control+z');
    expect(await value()).toBe(5);
    await expect(editor.property('value').locator('input')).toHaveValue('5');
    await page.keyboard.press('Control+z');
    expect(await value()).toBe(1);
    await page.keyboard.press('Control+y');
    expect(await value()).toBe(5);
});

test('the light, the flags and the material can be undone', async ({ editor, page, renderer }) => {
    await editor.open('empty_graph.json');
    await settle(page);
    await page.evaluate(() => vik.app.inspector.setSetting(vik.app.document.scene_properties, 'color', '#ff0000'));
    await settle(page);
    await page.evaluate(() => vik.app.inspector.setSetting(vik.app.preview.view.flags, 'two_sided', true));
    await settle(page);
    if (renderer === 'three-nodes') {
        await page.locator('#material_select').selectOption('toon');
        await settle(page);
        await page.locator(undo).click();
        await expect(page.locator('#material_select')).toHaveValue('standard');
    }
    await page.locator(undo).click();
    expect(await page.evaluate(() => [vik.app.preview.view.flags.two_sided, vik.app.document.scene_properties.color])).toEqual([false, '#ff0000']);
    await page.locator(undo).click();
    expect(await page.evaluate(() => vik.app.document.scene_properties.color)).toBe('#ffffff');
    await expect(page.locator(undo)).toBeDisabled();
});

test('New can be undone', async ({ editor, page }) => {
    await editor.open('lava.json');
    await settle(page);
    const before = await content(page);
    await useMenu(page, 'clean_graph');
    await page.locator('#new_material').click();
    await expect.poll(() => editor.nodeTypes()).toEqual(['core/Output']);
    await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    await page.locator(undo).click();
    expect(await content(page)).toEqual(before);
});

for (const [part, files] of inParts(graphs, 6)) {
    test(`looking at a graph is not a step, in any of the examples, part ${part}`, async ({ editor, page, renderer }) => {
        test.setTimeout(90000);
        await editor.open('empty_graph.json');
        for (const graph of files.filter((file) => canDraw(renderer, file))) {
            await page.evaluate((graph) => vik.app.files.openGraph(graph), graph);
            const steps = () => page.evaluate(() => vik.app.history.getVersion());
            const before = await steps();
            await page.evaluate(() => {
                testGraph.list_of_graphcanvas[0].draw(true, true);
                vik.app.inspector.select(testGraph._nodes[0]);
                testGraph.list_of_graphcanvas[0].bringToFront(testGraph._nodes[0]);
                vik.app.compiler.compile(true, true);
            });
            await page.evaluate(async () => {
                await vik.app.compiler.ready;
                for (let i = 0; i < 2; ++i) await new Promise(requestAnimationFrame);
                vik.app.history.finish(); // looks now, without waiting for its timer
            });
            expect(await steps(), graph).toBe(before);
            await expect(page.locator('#w2ui-popup'), `${graph} should open`).toHaveCount(0);
        }
    });
}

test('undo is the one of the field while it is being written', async ({ editor, page }) => {
    await openWithColor(editor);
    await editor.select('constants/Color');
    await page.evaluate(() => vik.app.inspector.select(testGraph.findNodesByType('core/Output')[0]));
    await editor.openCredits();
    const input = editor.property('based_on').locator('input');
    await input.click();
    await page.keyboard.type('hello');
    await page.keyboard.press('Control+z');
    expect(await editor.nodeTypes()).toContain('constants/Color');
    await expect(input).not.toHaveValue('hello');
});

// ---- Format

test('the saved graphs have their format', async ({ editor, page }) => {
    await editor.open('lava_rock.json');
    expect(await page.evaluate(() => vik.app.document.getContent().format)).toBe(2);
    expect(await page.evaluate(() => JSON.parse(decodeURIComponent(vik.app.files.saveGraph().url.split(',')[1])).format)).toBe(2);
});

test('a graph that can not be read is refused, and the other one stays', async ({ editor, page }) => {
    await editor.open('lava_rock.json');
    await settle(page);
    const before = await content(page);
    const saved = await page.evaluate(() => vik.app.document.getContent());
    const unknown = { ...saved, nodes: [...saved.nodes, { ...saved.nodes[0], id: 999, type: 'future/Node' }] };
    const inside = structuredClone(saved);
    Object.values(inside.materials)[0].graph.nodes[0].type = 'future/Inside';
    expect(await tryContent(page, { ...saved, format: 3 })).toMatch(/newer version/);
    expect(await tryContent(page, { ...saved, format: '1' })).toMatch(/not valid/);
    expect(await tryContent(page, unknown)).toMatch(/future\/Node/);
    expect(await tryContent(page, inside)).toMatch(/future\/Inside/);
    for (const data of [null, [], {}, { nodes: {} }, { nodes: [null] }]) expect(await tryContent(page, data)).toMatch(/not a graph/);
    expect(await tryContent(page, { nodes: [{ id: 1, type: 'core/Output', inputs: 5 }], links: 3, groups: 7 }) === null).toBe(false);
    await settle(page);
    expect(await content(page)).toEqual(before);
    await editor.expectCompiled();
});

test('a graph without format is opened, and it can not replace what the graph does', async ({ editor, page }) => {
    await editor.open('lava.json');
    const data = await page.evaluate(() => ({ ...vik.app.document.getContent(), format: undefined, serialize: 1, runStep: 'no', onUpdateExecutionOrder: 3 }));
    expect(await tryContent(page, data)).toBe(null);
    await editor.expectCompiled();
});

test('an old graph with nodes that were removed is opened, also after saving it', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    expect(await tryContent(page, { // as they were saved then
        nodes: [
            { id: 1, type: 'core/Output', pos: [500, 100], inputs: [{ name: 'albedo', type: 'vec3', link: 1 }], properties: {} },
            { id: 2, type: 'operations/Mix', pos: [200, 100], inputs: [{ name: 'A', type: 'vec4', link: null }], outputs: [{ name: 'Result', type: 'vec4', links: [1] }], properties: {} },
        ],
        links: [[1, 2, 0, 1, 0]],
    })).toBe(null);
    const count = await page.evaluate(() => testGraph._nodes.length);
    const saved = await page.evaluate(() => JSON.parse(JSON.stringify(vik.app.document.getContent())));
    expect(saved.missing_nodes).toContain('operations/Mix');
    expect(await tryContent(page, saved)).toBe(null);
    expect(await page.evaluate(() => testGraph._nodes.length)).toBe(count);
    expect(count).toBe(2);
});

test('a dropped graph has its light', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const file = await page.evaluate(() => JSON.stringify({ ...vik.app.document.getContent(), scene_properties: { color: '#00ff00', light_dir_x: 'no' } }));
    await page.evaluate((file) => testGraph.list_of_graphcanvas[0].onDropFile(file, 'green.json'), file);
    await expect.poll(() => page.evaluate(() => [vik.app.document.scene_properties.color, vik.app.document.scene_properties.light_dir_x])).toEqual(['#00ff00', 1]);
});

// ---- Browser

test('the last graph can be restored in the next visit', async ({ editor, page }) => {
    await openWithColor(editor);
    await expect.poll(() => page.evaluate(() => !!localStorage.getItem('ez-shader-editor.graph'))).toBe(true);
    const before = await content(page);
    await editor.open('lava.json');
    await settle(page);
    await page.locator('#saved_graph').getByRole('button', { name: 'Restore' }).click();
    await expect.poll(() => content(page)).toEqual(before);
    await expect(page.locator('#saved_graph')).toHaveCount(0);

    await editor.open('lava.json');
    await page.locator('#saved_graph').getByRole('button', { name: 'Close' }).click();
    await editor.open('lava.json');
    await expect(page.locator('#saved_graph')).toHaveCount(0);
});

// It loads the page, because the browser says how the person came to it
test('the graph is there after going to another page and back', async ({ page, renderer, backend, baseURL }) => {
    const address = `/?renderer=${renderer}${backend ? `&backend=${backend}` : ''}&graph=`;
    const ready = async () => {
        await expect.poll(() => page.evaluate(() => !!window.vik?.app.started)).toBe(true);
        await page.evaluate(() => vik.app.started);
    };
    const count = () => page.evaluate(() => vik.app.graphs.material._nodes.length);
    await page.goto(`${address}lava.json`);
    await ready();
    const before = await count();
    await page.evaluate(() => vik.app.graph.remove(vik.app.graph._nodes.find(({ type }) => type !== 'core/Output')));
    await settle(page);
    for (const leave of [async () => { await page.goto('/about.html'); await page.goBack(); }, () => page.reload()]) {
        await leave();
        await ready();
        expect(await count()).toBe(before - 1);
        await expect(page.locator('#graph_name')).toHaveText('Lava');
        await expect(page.locator('#saved_graph')).toHaveCount(0);
    }

    // a link is another thing, and the last graph can still be restored
    await page.goto('/about.html');
    await page.goto(`${address}lava.json`);
    await ready();
    expect(await count()).toBe(before);
    await expect(page.locator('#saved_graph')).toBeVisible();

    // and what belongs to another tab never comes here
    const other = await page.context().newPage();
    await other.goto(new URL(`${address}gold.json`, baseURL).href);
    await other.reload();
    await expect(other.locator('#graph_name')).toHaveText('Gold');
    await other.close();
});

test('opening an example is not something to restore', async ({ editor, page }) => {
    await editor.open('lava.json');
    await settle(page);
    await page.evaluate(() => { window.dispatchEvent(new Event('pagehide')); }); // it saves what is waiting
    expect(await page.evaluate(() => localStorage.getItem('ez-shader-editor.graph'))).toBe(null);
});

// ---- Errors

test('the error of the material is over the preview until it is fixed', async ({ editor, page }) => {
    await editor.open('lava_rock.json');
    await expect(page.locator('#material_error')).toHaveCount(0);
    await page.evaluate(() => {
        window.materials = testGraph.materials;
        testGraph.materials = {};
        vik.app.compiler.compile(true, true);
    });
    await expect(page.locator('#material_error')).toContainText('does not have the material');
    await page.evaluate(() => {
        testGraph.materials = window.materials;
        vik.app.compiler.compile(true, true);
    });
    await expect(page.locator('#material_error')).toHaveCount(0);
    expect(editor.errors.every((error) => error.includes('does not have the material'))).toBe(true);
    editor.errors.length = 0;
});
