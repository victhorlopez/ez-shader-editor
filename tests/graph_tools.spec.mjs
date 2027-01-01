// What helps with big graphs: Reroute, the layout, the view, and finding nodes.
import fs from 'node:fs';
import { test, expect, canDraw, inParts, waitForHistory as settle } from './editor.mjs';

const listed = JSON.parse(fs.readFileSync(new URL('../graphs/catalog/list.json', import.meta.url), 'utf8')).map(({ name }) => `${name.toLowerCase()}.json`);

const code = (page) => page.evaluate(() => {
    const shader = testGraph.generateShader(testGraph.shader_target);
    return shader.material_code || shader.vertex_code + shader.fragment_code;
});

// Divides all the links with a Reroute, or with two in a row
function divideLinks(page, times = 1) {
    return page.evaluate((times) => {
        const canvas = testGraph.list_of_graphcanvas[0];
        vik.app.compiler.live_update = false; // it is compiled once, at the end
        for (const id of Object.keys(testGraph.links)) {
            let link = testGraph.links[id];
            for (let i = 0; i < times; ++i) {
                const node = link && canvas.addReroute(link, [100, 100 + i * 50]);
                if (!node) break; // older files have links that were removed
                link = testGraph.links[node.outputs[0].links[0]];
            }
        }
        vik.app.compiler.live_update = true;
        vik.app.compiler.compile(true, true);
        return testGraph.findNodesByType('tools/Reroute').length;
    }, times);
}

for (const [part, files] of inParts(listed, 5)) {
    test(`the shader is the same with a Reroute in every link, part ${part}`, async ({ editor, page, renderer }) => {
        test.setTimeout(90000);
        await editor.open('empty_graph.json');
        for (const graph of files.filter((file) => canDraw(renderer, file))) {
            await page.evaluate((graph) => vik.app.files.openGraph(graph), graph);
            const before = await code(page);
            const links = await page.evaluate(() => testGraph._nodes.flatMap(({ inputs }) => inputs || []).filter(({ link }) => link != null && testGraph.links[link]).length);
            const red = () => page.evaluate(() => Object.values(testGraph.links).filter(({ color }) => color).length);
            const red_before = await red(); // the links that were removed
            expect(await divideLinks(page), graph).toBe(links);
            expect(await code(page), graph).toBe(before);
            expect(await red(), `${graph} has red links`).toBe(red_before);
        }
    });
}

test('reroutes in a row are saved, and can be inside of a material', async ({ editor, page }) => {
    await editor.open('lava_rock.json');
    const before = await code(page);
    await divideLinks(page, 2);
    expect(await code(page)).toBe(before);
    const saved = await page.evaluate(() => JSON.parse(JSON.stringify(vik.app.document.getContent())));
    await page.evaluate((saved) => vik.app.document.setContent(saved), saved);
    expect(await code(page)).toBe(before);
    await editor.expectCompiled();

    // the same graph as a material of another one, with its reroutes and without them
    const asMaterial = (data) => page.evaluate((data) => {
        testGraph.clear();
        const output = LiteGraph.createNode('core/Output');
        testGraph.add(output);
        const node = LiteGraph.createNode('materials/Material');
        testGraph.add(node);
        node.setMaterial(testGraph.addMaterial('rock', data));
        node.connect(0, output, output.findInputSlot('material'));
        vik.app.compiler.compile(true, true);
    }, data);
    await asMaterial(saved);
    const channels = await page.evaluate(() => testGraph.findNodesByType('materials/Material')[0].outputs.map(({ name, type }) => `${name}:${type}`));
    await editor.expectCompiled();
    expect(channels.length).toBeGreaterThan(2);
    await page.evaluate(() => testGraph.turnIntoNodes(testGraph.findNodesByType('materials/Material')[0]));
    await editor.expectCompiled();
});

test('Turn into nodes keeps the reroutes of the values', async ({ editor, page }) => {
    await editor.open('lava_rock.json');
    await divideLinks(page);
    const before = await page.evaluate(() => testGraph.findNodesByType('tools/Reroute').length);
    await page.evaluate(() => testGraph.turnIntoNodes(testGraph.findNodesByType('materials/Material')[0]));
    await editor.expectCompiled();
    const after = await page.evaluate(() => testGraph.findNodesByType('tools/Reroute').length);
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(before);
});

test('a Reroute has the type of its origin', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const result = await page.evaluate(() => {
        const add = (type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        };
        const output = testGraph.findNodesByType('core/Output')[0];
        const [first, second, number, vector, color] = ['tools/Reroute', 'tools/Reroute', 'constants/Number', 'constants/ConstVec3', 'constants/Color'].map(add);
        const link = (from, to, slot = 0) => {
            from.connect(0, to, slot);
            return to.inputs[slot].link != null;
        };
        const steps = [];
        steps.push(link(first, second)); // without a value yet
        steps.push(link(second, output, 5)); // alpha is a number
        steps.push(link(vector, first)); // and this is not
        steps.push(link(number, first));
        steps.push(second.outputs[0].type);
        steps.push(link(second, output, 0)); // albedo is a color
        output.disconnectInput(5);
        steps.push(link(color, first));
        steps.push(link(second, output, 0));
        steps.push(second.outputs[0].type);
        steps.push(link(second, first)); // a loop
        vik.app.compiler.compile(true, true);
        testGraph.list_of_graphcanvas[0].draw(true, true);
        return steps;
    });
    expect(result.slice(0, 9)).toEqual([true, true, false, true, 'float', false, true, true, 'vec4']);
    expect(await page.evaluate(() => vik.app.compiler.material_error)).toBe(null);
});

test('the menu of a link adds a Reroute', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        const output = testGraph.findNodesByType('core/Output')[0];
        output.pos = [420, 60];
        const color = LiteGraph.createNode('constants/Color');
        color.pos = [40, 200];
        testGraph.add(color);
        color.connect(0, output, 0);
    });
    await settle(page);
    const before = await code(page);
    const middle = await page.evaluate(() => {
        testGraph.list_of_graphcanvas[0].draw(true, true);
        return [...Object.values(testGraph.links)[0]._pos];
    });
    const { x, y } = await editor.graphPoint(middle);
    await page.mouse.click(x, y);
    await page.locator('.litecontextmenu .litemenu-entry').filter({ hasText: 'Add Reroute' }).click();
    expect(await editor.nodeTypes()).toContain('tools/Reroute');
    const [cx, cy] = await page.evaluate(() => { const node = testGraph.findNodesByType('tools/Reroute')[0]; return [node.pos[0] + node.size[0] / 2, node.pos[1] + node.size[1] / 2]; });
    expect(Math.hypot(cx - middle[0], cy - middle[1])).toBeLessThan(6);
    expect(await code(page)).toBe(before);

    // it is moved from its middle
    const from = await editor.graphPoint([cx, cy]);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 10, from.y + 60, { steps: 5 });
    await page.mouse.up();
    expect(await page.evaluate(() => testGraph.findNodesByType('tools/Reroute')[0].pos[1])).toBeCloseTo(cy - 8 + 60, -1);
    await settle(page);
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    expect(await editor.nodeTypes()).not.toContain('tools/Reroute');
});

for (const [part, files] of inParts(listed, 4)) {
    test(`Reorganize leaves nothing over something else, and the groups keep their nodes, part ${part}`, async ({ editor, page, renderer }) => {
        test.setTimeout(90000);
        await editor.open('empty_graph.json');
        const read = () => page.evaluate(() => {
            const box = (node) => [...node.getBounding(new Float32Array(4))];
            const inside = ([x, y, w, h], b) => x >= b[0] && y >= b[1] && x + w <= b[0] + b[2] && y + h <= b[1] + b[3];
            const apart = (a, b) => a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1];
            const nodes = testGraph._nodes.map(box);
            let overlaps = 0, backwards = 0;
            nodes.forEach((a, i) => nodes.slice(0, i).forEach((b) => { if (!apart(a, b)) ++overlaps; }));
            const center = ([x, y, w, h]) => [x + w / 2, y + h / 2, 0, 0];
            const groups = testGraph._groups.map((group) => testGraph._nodes.filter((node) => inside(center(box(node)), group._bounding)).map(({ id }) => id).sort());
            const out = testGraph._groups.reduce((sum, group, i) => sum + groups[i].filter((id) => !inside(box(testGraph.getNodeById(id)), group._bounding)).length, 0);
            if (!testGraph._groups.length) for (const link of Object.values(testGraph.links))
                if (testGraph.getNodeById(link.origin_id) && testGraph.getNodeById(link.target_id) && testGraph.getNodeById(link.origin_id).pos[0] >= testGraph.getNodeById(link.target_id).pos[0]) ++backwards;
            return { overlaps, backwards, groups, out };
        });
        for (const graph of files.filter((file) => canDraw(renderer, file))) {
            await page.evaluate((graph) => vik.app.files.openGraph(graph), graph);
            const before = await read();
            const shader = await code(page);
            await page.evaluate(() => vik.app.arrange());
            expect(await read(), graph).toEqual({ overlaps: 0, backwards: 0, groups: before.groups, out: 0 });
            expect(await code(page), graph).toBe(shader);
        }
        await page.evaluate(() => {
            testGraph._nodes[0].pos[0] += 500; // the last example can be in its place already
            vik.app.history.finish();
            vik.app.arrange();
        });
        await settle(page);
        const moved = await page.evaluate(() => testGraph._nodes[0].pos.join());
        await page.locator('#undo').click();
        expect(await page.evaluate(() => testGraph._nodes[0].pos.join())).not.toBe(moved);
    });
}

test('a graph is reorganized and centered when it is opened', async ({ editor, page }) => {
    await editor.open('lava.json');
    const look = () => page.evaluate(() => {
        const { ds, canvas } = testGraph.list_of_graphcanvas[0];
        const [x, y, width, height] = testGraph.getArea();
        return {
            places: testGraph._nodes.map(({ id, pos }) => [id, ...pos].map(Math.round).join()).sort(),
            center: [(x + width / 2 + ds.offset[0]) * ds.scale - canvas.width / 2, (y + height / 2 + ds.offset[1]) * ds.scale - canvas.height / 2],
            fits: width * ds.scale <= canvas.width && height * ds.scale <= canvas.height,
        };
    });
    const expectCentered = ({ center, fits }) => {
        for (const distance of center) expect(Math.abs(distance)).toBeLessThan(2);
        expect(fits).toBe(true);
    };
    expectCentered(await look());

    // one saved with all its nodes in the same place, seen from far away
    const steps = await page.evaluate(() => {
        const content = JSON.parse(JSON.stringify(vik.app.document.getContent()));
        for (const node of content.nodes) node.pos = [5000, 5000];
        content.groups = [];
        vik.app.document.setContent(content);
        return vik.app.history.can_undo;
    });
    expect(steps).toBe(true); // opening it
    await settle(page);
    const opened = await look();
    expect(new Set(opened.places.map((place) => place.split(',').slice(1).join())).size).toBe(opened.places.length);
    expectCentered(opened);

    // it is only one step, that goes back to the other graph
    await page.evaluate(() => vik.app.history.undo());
    expect(await page.evaluate(() => vik.app.history.can_undo)).toBe(false);
    await page.evaluate(() => vik.app.history.redo());
    expect((await look()).places).toEqual(opened.places);

    // and it is the same as the button
    await page.locator('#arrange').click();
    expect((await look()).places).toEqual(opened.places);
});

test('F shows everything, or what is selected', async ({ editor, page }) => {
    await editor.open('lava_rock.json');
    const visible = (selected) => page.evaluate((selected) => {
        const canvas = testGraph.list_of_graphcanvas[0];
        const area = testGraph.getArea(selected ? Object.values(canvas.selected_nodes) : null);
        const { scale, offset: [dx, dy] } = canvas.ds;
        const [x, y, right, bottom] = [-dx, -dy, canvas.canvas.clientWidth / scale - dx, canvas.canvas.clientHeight / scale - dy];
        return area[0] >= x && area[1] >= y && area[0] + area[2] <= right && area[1] + area[3] <= bottom;
    }, selected);
    expect(await visible()).toBe(true); // it opens like this
    await page.evaluate(() => { testGraph.list_of_graphcanvas[0].ds.offset[0] += 2000; });
    expect(await visible()).toBe(false);
    await page.keyboard.press('f');
    expect(await visible()).toBe(true);
    const all = await page.evaluate(() => testGraph.list_of_graphcanvas[0].ds.scale);
    await page.evaluate(() => testGraph.list_of_graphcanvas[0].selectNodes([testGraph._nodes[3]]));
    await page.locator('#zoom_fit').click();
    expect(await visible(true)).toBe(true);
    expect(await page.evaluate(() => testGraph.list_of_graphcanvas[0].ds.scale)).toBeGreaterThan(all);
});

test('Ctrl+F finds the nodes by their title and type', async ({ editor, page }) => {
    await editor.open('lava_rock.json');
    await page.keyboard.press('Control+f');
    const input = page.locator('#find input');
    await expect(input).toBeFocused();
    await page.keyboard.type('math/');
    const total = await page.evaluate(() => vik.app.graph_view.findNodes('math/').length);
    expect(total).toBeGreaterThan(1);
    await expect(page.locator('#find_count')).toHaveText(`1/${total}`);
    const selected = () => page.evaluate(() => Object.keys(testGraph.list_of_graphcanvas[0].selected_nodes).join());
    const first = await selected();
    await page.keyboard.press('Enter');
    await expect(page.locator('#find_count')).toHaveText(`2/${total}`);
    expect(await selected()).not.toBe(first);
    await page.keyboard.press('Shift+Enter');
    expect(await selected()).toBe(first);
    await input.fill('nothing like this');
    await expect(page.locator('#find_count')).toHaveText('0');
    await page.keyboard.press('Escape');
    await expect(input).toHaveCount(0);
});

test('the palette says what the nodes do, and it is also searched', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const items = page.locator('#palette [draggable="true"]');
    for (const title of await items.evaluateAll((items) => items.map(({ title }) => title))) expect(title).not.toBe('');
    await page.locator('#palette .search').fill('multiplied');
    await expect(page.locator('#palette [id="math/Mul"]')).toBeVisible();
    await expect(page.locator('#palette [id="math/Sin"]')).toBeHidden();
});

test('The links of Time, UV... are labels, but not with one of their nodes selected or with all the wires', async ({ editor, page }) => {
    await editor.open('stylized_water.json');
    // what is drawn now, without drawing it here: it has to be done by itself
    const look = () => page.evaluate(async () => {
        for (let i = 0; i < 3; ++i) await new Promise(requestAnimationFrame);
        const canvas = testGraph.list_of_graphcanvas[0];
        return { chips: canvas.link_chips.map(({ link }) => link.id), wires: [...new Set(canvas.visible_links.map(({ id }) => id))] };
    });
    const before = await code(page);
    const saved = await page.evaluate(() => JSON.stringify(testGraph.serialize()));
    const start = await look();
    expect(start.chips.length).toBeGreaterThan(10);
    expect(start.wires.filter((id) => start.chips.includes(id))).toEqual([]);

    // they fit in the space between the columns
    expect(await page.evaluate(() => Math.max(...testGraph.list_of_graphcanvas[0].link_chips.map(({ width }) => width)))).toBeLessThan(51);

    // the node where they start, and one where they end
    const [chip] = start.chips;
    for (const end of ['origin_id', 'target_id']) {
        await page.evaluate(([id, end]) => {
            const canvas = testGraph.list_of_graphcanvas[0];
            canvas.processNodeSelected(testGraph.getNodeById(testGraph.links[id][end]), {});
        }, [chip, end]);
        const selected = await look();
        expect(selected.chips).not.toContain(chip);
        expect(selected.wires).toContain(chip);
    }
    await page.evaluate(() => testGraph.list_of_graphcanvas[0].deselectAllNodes());
    expect((await look()).chips).toEqual(start.chips);

    await page.locator('#all_links').click();
    const all = await look();
    expect(all.chips).toEqual([]);
    expect(all.wires).toEqual(expect.arrayContaining(start.chips));

    // it is only how they are drawn
    expect(await code(page)).toBe(before);
    expect(await page.evaluate(() => JSON.stringify(testGraph.serialize()))).toBe(saved);

    // and it is remembered
    await editor.open('stylized_water.json');
    expect((await look()).chips).toEqual([]);
    await page.locator('#all_links').click();
    expect((await look()).chips.length).toBe(start.chips.length);
});
