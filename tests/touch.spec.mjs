// The graph with fingers, sent by the browser as real touches.
import { test, expect } from './editor.mjs';

test.use({ hasTouch: true });

// What the fingers do. Each finger is {x, y} in the page
async function createFingers(page) {
    const session = await page.context().newCDPSession(page);
    const send = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(({ x, y }, id) => ({ x, y, id })) });
    const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    return {
        send,
        async tap(point) {
            await send('touchStart', [point]);
            await send('touchEnd', []);
        },
        async hold(point) {
            await send('touchStart', [point]);
            await page.waitForTimeout(650);
            await send('touchEnd', []);
        },
        // `from` and `to` have a point for each finger
        async drag(from, to, steps = 8) {
            await send('touchStart', from);
            for (let i = 1; i <= steps; ++i) await send('touchMove', from.map((point, finger) => between(point, to[finger], i / steps)));
            await send('touchEnd', []);
        },
    };
}

const getView = (page) => page.evaluate(() => {
    const { ds } = testGraph.list_of_graphcanvas[0];
    return { scale: ds.scale, x: ds.offset[0], y: ds.offset[1] };
});
const getSelected = (page) => page.evaluate(() => Object.values(testGraph.list_of_graphcanvas[0].selected_nodes).map(({ type }) => type).sort());
const getPos = (page, type) => page.evaluate((type) => [...testGraph.findNodesByType(type)[0].pos], type);
const countLinks = (page) => page.evaluate(() => testGraph._nodes.flatMap(({ inputs }) => inputs || []).filter(({ link }) => link != null).length);
const move = ({ x, y }, dx, dy) => ({ x: x + dx, y: y + dy });

// Number and Color at the left, far from Output
async function openSmall(editor, page, scale = 1) {
    await editor.open('empty_graph.json');
    await page.evaluate((scale) => {
        const canvas = testGraph.list_of_graphcanvas[0];
        testGraph.findNodesByType('core/Output')[0].pos = [330, 60];
        for (const [type, pos] of [['constants/Number', [40, 100]], ['constants/Color', [40, 220]]]) {
            const node = LiteGraph.createNode(type);
            node.pos = pos;
            testGraph.add(node);
        }
        canvas.ds.scale = scale;
        canvas.deselectAllNodes();
        canvas.draw(true, true);
    }, scale);
    return createFingers(page);
}

test('one finger moves the view', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    const before = await getView(page);
    const from = await editor.graphPoint([250, 400]);
    await fingers.drag([from], [move(from, 60, -40)]);
    const after = await getView(page);
    expect(after.scale).toBe(before.scale);
    expect(after.x - before.x).toBeCloseTo(60, 0);
    expect(after.y - before.y).toBeCloseTo(-40, 0);
});

test('two fingers scale the view around them, also over a node', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    const center = await editor.graphPoint({ type: 'constants/Color' });
    const pos = await getPos(page, 'constants/Color');
    const pinch = (from, to) => fingers.drag([move(center, -from, 0), move(center, from, 0)], [move(center, -to, 0), move(center, to, 0)], 40);
    await pinch(30, 60);
    expect((await getView(page)).scale).toBeCloseTo(2, 1);
    const same = await editor.graphPoint({ type: 'constants/Color' });
    expect(Math.hypot(same.x - center.x, same.y - center.y)).toBeLessThan(2);
    await pinch(60, 20);
    expect((await getView(page)).scale).toBeCloseTo(2 / 3, 1);
    expect(await getPos(page, 'constants/Color')).toEqual(pos); // it was not dragged
});

test('the view does not jump when one of two fingers is released', async ({ editor, page }) => {
    await openSmall(editor, page);
    const a = await editor.graphPoint([230, 380]);
    const b = move(a, 80, 0);
    // the protocol of the browser can't release only one of the fingers
    const send = (type, pointerId, { x, y }) => page.evaluate(({ type, pointerId, x, y }) => document.getElementById('graph').dispatchEvent(
        new PointerEvent(type, { pointerId, pointerType: 'touch', isPrimary: pointerId === 1, clientX: x, clientY: y, bubbles: true, cancelable: true })), { type, pointerId, x, y });
    await send('pointerdown', 1, a);
    await send('pointerdown', 2, b);
    await send('pointermove', 2, move(b, 40, 0));
    const before = await getView(page);
    await send('pointerup', 2, move(b, 40, 0));
    await send('pointermove', 1, move(a, 10, 0));
    await send('pointerup', 1, move(a, 10, 0));
    const after = await getView(page);
    expect(after.scale).toBe(before.scale);
    expect((after.x - before.x) * after.scale).toBeCloseTo(10, 0);
});

test('a tap selects a node, and a tap on the background nothing', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    await fingers.tap(await editor.graphPoint({ type: 'constants/Color' }));
    expect(await getSelected(page)).toEqual(['constants/Color']);
    await expect(editor.property('color')).toBeVisible();
    await fingers.tap(await editor.graphPoint([250, 400]));
    expect(await getSelected(page)).toEqual([]);
});

test('a finger drags a node, and it can be undone', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    await page.waitForTimeout(400); // the history has the nodes
    const before = await getPos(page, 'constants/Color');
    const from = await editor.graphPoint({ type: 'constants/Color' });
    await fingers.drag([from], [move(from, 50, 70)]);
    const after = await getPos(page, 'constants/Color');
    expect(Math.abs(after[0] - before[0] - 50)).toBeLessThanOrEqual(1);
    expect(Math.abs(after[1] - before[1] - 70)).toBeLessThanOrEqual(1);
    await page.waitForTimeout(400);
    await page.locator('#undo').tap();
    expect(await getPos(page, 'constants/Color')).toEqual(before);
});

for (const scale of [1, 0.5]) {
    test(`a link is dragged from near a slot to near another one, with scale ${scale}`, async ({ editor, page }) => {
        const fingers = await openSmall(editor, page, scale);
        const from = move(await editor.graphPoint({ type: 'constants/Color', output: 0 }), 13, 3);
        const to = move(await editor.graphPoint({ type: 'core/Output', input: 0 }), -14, 2);
        await fingers.drag([from], [to]);
        expect(await page.evaluate(() => {
            const link = testGraph.links[testGraph.findNodesByType('core/Output')[0].inputs[0].link];
            return link && testGraph.getNodeById(link.origin_id).type;
        })).toBe('constants/Color');
        await editor.expectCompiled();
    });
}

test('two taps make a link, and the view can be moved between them', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    await fingers.tap(await editor.graphPoint({ type: 'constants/Color', output: 0 }));
    const empty = await editor.graphPoint([250, 400]);
    await fingers.drag([empty], [move(empty, 30, 20)]);
    await fingers.tap(await editor.graphPoint({ type: 'core/Output', input: 0 }));
    expect(await countLinks(page)).toBe(1);

    // and the second one on the background leaves it
    await fingers.tap(await editor.graphPoint({ type: 'constants/Number', output: 0 }));
    await fingers.tap(await editor.graphPoint([250, 400]));
    expect(await countLinks(page)).toBe(1);
    expect(await page.evaluate(() => testGraph.list_of_graphcanvas[0].connecting_node)).toBeNull();

    // a tap on an input does not remove its link, and dragging it away does
    const input = await editor.graphPoint({ type: 'core/Output', input: 0 });
    await fingers.tap(input);
    expect(await countLinks(page)).toBe(1);
    expect(await getSelected(page)).toEqual(['core/Output']);
    await fingers.drag([input], [await editor.graphPoint([250, 420])]);
    expect(await countLinks(page)).toBe(0);
});

test('a link that was started is forgotten when the graph changes', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    await fingers.tap(await editor.graphPoint({ type: 'constants/Color', output: 0 }));
    await page.evaluate(() => vik.app.openGraph('gold.json'));
    const links = await countLinks(page);
    await fingers.tap(await editor.graphPoint({ type: 'core/Output' }));
    expect(await countLinks(page)).toBe(links);
    expect(await getSelected(page)).toEqual(['core/Output']);
});

test('holding opens the menu of a node, and of the background', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    const menu = page.locator('.litecontextmenu');
    await fingers.hold(await editor.graphPoint({ type: 'constants/Color' }));
    await menu.getByText('Remove', { exact: true }).tap();
    expect(await editor.nodeTypes()).toEqual(['constants/Number', 'core/Output']);
    await expect(menu).toHaveCount(0);

    await fingers.hold(await editor.graphPoint([250, 400]));
    await expect(menu.getByText('Add Group')).toBeVisible();
    await fingers.tap(await editor.graphPoint([200, 430]));
    await expect(menu).toHaveCount(0);
});

test('two taps on the background open the search, that stays until it is used', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    const point = await editor.graphPoint([200, 400]);
    await fingers.tap(point);
    await fingers.tap(point);
    const search = page.locator('.litesearchbox');
    await expect(search).toBeVisible();
    await search.locator('input').pressSequentially('fresnel');
    await page.waitForTimeout(700);
    await search.locator('.lite-search-item').first().tap();
    expect((await editor.nodeTypes()).some((type) => /fresnel/i.test(type))).toBe(true);
});

test('several nodes are selected, moved, copied, cloned and deleted', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    const both = ['constants/Color', 'constants/Number'];
    await expect(page.locator('#touch_tools')).toBeVisible();
    await expect(page.locator('#delete_nodes')).toBeDisabled();
    await page.locator('#select_nodes').tap();
    await fingers.tap(await editor.graphPoint({ type: 'constants/Color' }));
    await fingers.tap(await editor.graphPoint({ type: 'constants/Number' }));
    expect(await getSelected(page)).toEqual(both);
    await fingers.tap(await editor.graphPoint({ type: 'constants/Number' }));
    expect(await getSelected(page)).toEqual(['constants/Color']);
    await fingers.tap(await editor.graphPoint({ type: 'constants/Color' }));
    expect(await getSelected(page)).toEqual([]);
    await fingers.drag([await editor.graphPoint([10, 50])], [await editor.graphPoint([200, 330])]); // a rectangle
    expect(await getSelected(page)).toEqual(both);
    await page.locator('#select_nodes').tap();

    const before = [await getPos(page, both[0]), await getPos(page, both[1])];
    const from = await editor.graphPoint({ type: 'constants/Color' });
    await fingers.drag([from], [move(from, 30, 40)]);
    for (const [i, type] of both.entries()) {
        const pos = await getPos(page, type);
        expect(Math.abs(pos[0] - before[i][0] - 30), type).toBeLessThanOrEqual(1);
        expect(Math.abs(pos[1] - before[i][1] - 40), type).toBeLessThanOrEqual(1);
    }
    expect(await getSelected(page)).toEqual(both);

    await page.locator('#copy_nodes').tap();
    await page.locator('#paste_nodes').tap();
    expect(await editor.nodeTypes()).toHaveLength(5);
    await page.locator('#clone_nodes').tap();
    expect(await editor.nodeTypes()).toHaveLength(7);
    await page.locator('#delete_nodes').tap();
    expect(await editor.nodeTypes()).toHaveLength(5);
    await expect(page.locator('#delete_nodes')).toBeDisabled();
});

test('a node and a group change their size from near their corner', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    const sizes = () => page.evaluate(() => [[...testGraph.findNodesByType('constants/Color')[0].size], testGraph._groups[0] && [...testGraph._groups[0].size]]);
    const corner = await page.evaluate(() => {
        const group = new LiteGraph.LGraphGroup('group');
        group.pos = [20, 340];
        group.size = [200, 100];
        testGraph.add(group);
        const { pos, size } = testGraph.findNodesByType('constants/Color')[0];
        return [pos[0] + size[0], pos[1] + size[1]];
    });
    const [node, group] = await sizes();
    const from = move(await editor.graphPoint(corner), 3, 3);
    await fingers.drag([from], [move(from, 40, 30)]);
    expect((await sizes())[0][0]).toBeGreaterThan(node[0] + 30);
    const group_corner = move(await editor.graphPoint([220, 440]), -8, -8);
    await fingers.drag([group_corner], [move(group_corner, 50, 20)]);
    expect((await sizes())[1][0]).toBeGreaterThan(group[0] + 35);
    const inside = await editor.graphPoint([60, 400]);
    await fingers.drag([inside], [move(inside, 25, 0)]);
    expect(await page.evaluate(() => testGraph._groups[0].pos[0])).toBe(45);
});

test('a tap in the palette adds a node in the middle', async ({ editor, page }) => {
    await openSmall(editor, page);
    const row = page.locator('#palette [id="math/Mix"]');
    await row.scrollIntoViewIfNeeded();
    await row.tap();
    await row.tap();
    const places = await page.evaluate(() => testGraph.findNodesByType('math/Mix').map(({ pos }) => [...pos]));
    expect(places).toHaveLength(2);
    expect(places[0]).not.toEqual(places[1]);
    const point = await editor.graphPoint({ type: 'math/Mix' });
    const box = await page.locator('canvas#graph').boundingBox();
    expect(Math.abs(point.x - box.x - box.width / 2)).toBeLessThan(40);
    await row.click(); // it is for the fingers, a mouse drags it
    expect(await page.evaluate(() => testGraph.findNodesByType('math/Mix').length)).toBe(2);
});

test('the mouse works the same after a finger', async ({ editor, page }) => {
    const fingers = await openSmall(editor, page);
    await fingers.tap(await editor.graphPoint({ type: 'constants/Number' }));
    await editor.dragOnGraph({ type: 'constants/Color', output: 0 }, { type: 'core/Output', input: 0 });
    expect(await countLinks(page)).toBe(1);
    const before = await getPos(page, 'constants/Color');
    await editor.dragOnGraph({ type: 'constants/Color' }, [150, 330]);
    expect(await getPos(page, 'constants/Color')).not.toEqual(before);
});

for (const scale of [1, 0.6]) {
    test(`a tap on a preview shows its color, until the view moves, with scale ${scale}`, async ({ editor, page, renderer }) => {
        test.skip(renderer === 'ez', 'it has no previews');
        const fingers = await openSmall(editor, page, scale);
        await page.evaluate(() => {
            const node = LiteGraph.createNode('coordinates/TextureCoords');
            node.pos = [40, 300];
            testGraph.add(node);
            node.connect(0, testGraph.findNodesByType('core/Output')[0], 0);
        });
        const point = () => page.evaluate(() => {
            const node = testGraph.findNodesByType('coordinates/TextureCoords')[0];
            if (!node.preview_height) return null;
            const [x, y, side] = node.getPreviewArea();
            return [node.pos[0] + x + side / 2, node.pos[1] + y + side / 2];
        });
        await expect.poll(point, { timeout: 10000 }).not.toBeNull();
        const place = await editor.graphPoint(await point());
        await expect(async () => {
            await fingers.tap(place);
            await expect(page.locator('#pixel_value')).toHaveText(/\d+, \d+, \d+/, { timeout: 500 });
        }).toPass({ timeout: 10000 });
        const empty = await editor.graphPoint([300, 400]);
        await fingers.drag([empty], [move(empty, 30, 0)]);
        await expect(page.locator('#pixel_value')).toHaveCount(0);
    });
}
