// The numbers of the nodes are uniforms in the editor, so nothing is compiled when they change. What is exported has them as they are.
import { test, expect } from './editor.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer === 'ez', 'it always compiles'));

// Counts the programs that are compiled from now on
const countPrograms = (page) => page.evaluate(() => {
    delete vik.start; // the page has to be loaded again after this, see SharedPage in editor.mjs
    window.programs = 0;
    for (const [type, name] of [[window.WebGL2RenderingContext, 'linkProgram'], [window.GPUDevice, 'createRenderPipeline'], [window.GPUDevice, 'createRenderPipelineAsync']]) {
        const original = type?.prototype[name];
        if (original) type.prototype[name] = function () {
            ++window.programs;
            return original.apply(this, arguments);
        };
    }
});

const waitForPreviews = (page) => page.evaluate(async () => {
    await vik.app.ready;
    await new Promise((resolve) => setTimeout(resolve, 100));
    const nodes = testGraph._nodes.filter((node) => node.isPreviewVisible());
    for (let i = 0; i < 200 && nodes.some((node) => !vik.app.previews.getImage(node)); ++i) await new Promise((resolve) => setTimeout(resolve, 50));
});

test('changing a number does not compile anything, and it is seen and exported', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const id = await page.evaluate(() => {
        vik.app.view.mesh = 'plane';
        const [number, mul, color] = ['constants/Number', 'math/Mul', 'constants/Color'].map((type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        });
        color.properties.color = '#ffffff';
        number.properties.value = 0;
        // without light, only the emission is seen
        const output = testGraph.findNodesByType('core/Output')[0];
        const [black, none] = ['constants/Color', 'constants/Number'].map((type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        });
        black.properties.color = '#000000';
        none.properties.value = 0;
        black.connect(0, output, 0);
        none.connect(0, output, 3);
        color.connect(0, mul, 0);
        number.connect(0, mul, 1);
        mul.connect(0, output, 2); // emission
        vik.app.compile(true, true);
        return number.id;
    });
    await editor.expectCompiled();
    await waitForPreviews(page);
    const before = await editor.previewColor();
    await countPrograms(page);
    for (const value of [0.123, -0.25, 0.875]) {
        await page.evaluate(([id, value]) => {
            testGraph.getNodeById(id).properties.value = value;
            vik.app.compile(true, true);
        }, [id, value]);
        // the code that people see has the number
        expect((await editor.expectCompiled()).fragment).toContain(value.toFixed(3));
        expect((await editor.shader()).fragment).not.toMatch(/live_|u_values/);
    }
    expect((await editor.previewColor())[0]).toBeGreaterThan(before[0] + 50);
    const file = await page.evaluate(() => decodeURIComponent(vik.app.exportShader().url));
    expect(file).toContain('0.875');
    expect(file).not.toMatch(/live_|u_values/);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.programs)).toBe(0);
});

test('the numbers inside of a material do not compile anything either', async ({ editor, page }) => {
    await editor.open('lava_rock.json');
    await waitForPreviews(page);
    const live = await page.evaluate(() => testGraph.shader_target.createLive(testGraph.shader_output));
    const code = live.material_code || live.fragment_code;
    // all the lines of its function that had a number that a person chose
    const body = code.slice(code.search(/material_\w+( = )?\(/));
    expect(body).toMatch(/live_\d|u_values\[/);
    expect(body.split('\n').filter((line) => /^\s*(const|float|vec\d) \w+ = .*\d\.\d{3,}/.test(line) && !/uniform\(/.test(line))).toEqual([]);

    await countPrograms(page);
    await page.evaluate(() => {
        for (const { graph } of Object.values(testGraph.materials)) {
            for (const node of graph.nodes) for (const [name, value] of Object.entries(node.properties)) {
                if (['Scale', 'B', 'alpha', 'UTiling'].includes(name) && typeof value === 'number') node.properties[name] = value * 1.1;
            }
        }
        vik.app.compile(true, true);
    });
    await editor.expectCompiled();
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.programs)).toBe(0);
});

test('the previous material and images are seen while the new ones are compiled', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const ids = await page.evaluate(() => {
        vik.app.view.mesh = 'plane';
        const [color, noise, mix] = ['constants/Color', 'procedural/Noise', 'math/Mul'].map((type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        });
        color.properties.color = '#ff0000';
        color.connect(0, mix, 0);
        noise.connect(0, mix, 1);
        mix.connect(0, testGraph.findNodesByType('core/Output')[0], 2);
        vik.app.compile(true, true);
        return [noise.id, mix.id];
    });
    await editor.expectCompiled();
    await waitForPreviews(page);
    const result = await page.evaluate(async (ids) => {
        const [noise, mix] = ids.map((id) => testGraph.getNodeById(id));
        let missing = 0;
        // several changes, faster than they can be compiled
        for (let i = 0; i < 12; ++i) {
            noise.properties.Octaves = 1 + i % 6;
            vik.app.compile(true, true);
            await new Promise(requestAnimationFrame);
            if (!vik.app.previews.getImage(noise) || !vik.app.previews.getImage(mix)) ++missing;
        }
        const was_compiling = vik.app.is_compiling;
        await vik.app.ready;
        return { missing, was_compiling, is_compiling: vik.app.is_compiling, error: vik.app.material_error };
    }, ids);
    expect(result).toEqual({ missing: 0, was_compiling: true, is_compiling: false, error: null });
});

test('each node gives the same image as with its numbers in the code', async ({ editor, page }) => {
    test.setTimeout(60000);
    await editor.open('empty_graph.json');
    const types = await page.locator('#palette [draggable="true"]:not([id^="material"])').evaluateAll((items) => items.map(({ id }) => id));
    await page.evaluate((types) => {
        testGraph.clear();
        for (const type of types) {
            const node = LiteGraph.createNode(type);
            if (!node.hasPreview || type === 'constants/FrameTime') continue;
            node.pos = [20, 60];
            testGraph.add(node);
            for (const [name, value] of Object.entries(node.properties)) if (typeof value === 'number') node.properties[name] = value * 0.83 - 0.02;
            (node.inputs || []).forEach((input, slot) => {
                if (slot === 1 && !['If', 'Dot', 'Cross'].some((name) => type.endsWith(name))) return; // its own number
                for (const source of ['coordinates/TextureCoords', 'coordinates/PixelNormalWS', 'constants/Color', 'constants/Number']) {
                    const other = LiteGraph.createNode(source);
                    if (source === 'constants/Number') other.properties.value = 0.37;
                    testGraph.add(other);
                    if (other.connect(0, node, slot)) return;
                    testGraph.remove(other);
                }
            });
        }
        vik.app.compile(true, true);
    }, types);
    const read = async () => {
        await waitForPreviews(page);
        return page.evaluate(async () => {
            const { previews } = vik.app;
            await new Promise((resolve) => setTimeout(resolve, 500));
            return testGraph._nodes.filter((node) => previews.getImage(node)).map((node) => {
                const copy = document.createElement('canvas');
                copy.width = copy.height = 8;
                const context = copy.getContext('2d', { willReadFrequently: true });
                context.drawImage(previews.getImage(node), 0, 0, 8, 8);
                return [node.type, [...context.getImageData(0, 0, 8, 8).data]];
            });
        });
    };
    const live = await read();
    expect(live.length).toBeGreaterThan(30);
    await page.evaluate(() => {
        testGraph.shader_target.createLive = null;
        vik.app.togglePreviews(); // all of them are made again
        vik.app.togglePreviews();
        vik.app.compile(true, true);
    });
    await page.waitForTimeout(200);
    const plain = await read();
    const different = live.filter(([type, pixels], i) => type !== plain[i]?.[0] || pixels.some((value, j) => Math.abs(value - plain[i][1][j]) > 2)).map(([type]) => type);
    expect(different).toEqual([]);
});

test('an error is still told, and it can be fixed', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three', 'the node materials are checked before, see materials.spec');
    await editor.open('empty_graph.json');
    const errors = await page.evaluate(async () => {
        const node = LiteGraph.createNode('constants/Number');
        testGraph.add(node);
        node.connect(0, testGraph.findNodesByType('core/Output')[0], 5);
        const errors = [];
        for (const value of [{ toFixed: () => 'missing' }, 0.5]) {
            node.properties.value = value;
            vik.app.compile(true, true);
            await vik.app.ready;
            errors.push(vik.app.material_error);
        }
        return errors;
    });
    expect(errors[0]).toContain('missing');
    expect(errors[1]).toBe(null);
    editor.errors.length = 0; // it is written in the console
});
