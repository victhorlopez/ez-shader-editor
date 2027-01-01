import { test, expect } from './editor.mjs';

// The texts that the canvas writes when it draws the graph
const getTexts = (page, scale = 1) => page.evaluate((scale) => {
    const canvas = testGraph.list_of_graphcanvas[0];
    const texts = [];
    const { ctx } = canvas;
    ctx.fillText = function (text, ...args) {
        texts.push(text);
        return CanvasRenderingContext2D.prototype.fillText.call(this, text, ...args);
    };
    canvas.ds.scale = scale;
    canvas.ds.offset = [100, 200];
    canvas.draw(true, true);
    delete ctx.fillText;
    return texts;
}, scale);

const add = (page, type, title) => page.evaluate(([type, title]) => {
    testGraph.clear();
    const node = LiteGraph.createNode(type);
    node.pos = [50, 50];
    if (title) node.title = title;
    testGraph.add(node);
    return [...node.size];
}, [type, title]);

test('a node with its own title has its type over it', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const size = await add(page, 'math/Mul');
    expect((await getTexts(page)).filter((text) => text === 'Mul')).toHaveLength(1); // only the title

    expect(await add(page, 'math/Mul', 'Light through the skin')).toEqual(size);
    expect(await getTexts(page)).toEqual(expect.arrayContaining(['Mul', 'Light through the skin']));
    expect(await getTexts(page, 0.55)).not.toContain('Mul'); // too small to read it
});

test('the nodes without a title of their own do not repeat it', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await add(page, 'core/Output'); // some renderers also write the type of material in the title
    expect((await getTexts(page)).filter((text) => text.startsWith('Output'))).toHaveLength(1);
    await add(page, 'tools/Reroute', 'Somewhere');
    expect(await getTexts(page)).not.toContain('Reroute');
});

test('the basic operations have their symbol in the title', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const has = await page.evaluate(() => Object.fromEntries(['Add', 'Sub', 'Mul', 'Div', 'Pow', 'Dot']
        .map((name) => [name, !!LiteGraph.createNode(`math/${name}`).onDrawTitleBox])));
    expect(has).toEqual({ Add: true, Sub: true, Mul: true, Div: true, Pow: false, Dot: false });
});
