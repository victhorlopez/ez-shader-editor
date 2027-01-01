// The graphs that change the image of the whole scene, and the ones that go over a material
import { test, expect, waitForHistory, waitForPreviews } from './editor.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer !== 'three-nodes', 'only the node materials can draw them'));

const EFFECTS = ['Vignette', 'Pixelate', 'Chromatic_aberration', 'Outline', 'Glow', 'Tilt_shift', 'Cinematic'];
const content = (page) => page.evaluate(() => JSON.parse(JSON.stringify(vik.app.document.getContent())));
const names = (page) => page.evaluate(() => vik.app.effects.list.map(({ name, is_on }) => `${name} ${is_on}`));

// All the pixels of the preview, kept in the page. The time does not move
async function look(page, name) {
    await page.evaluate(async (name) => {
        await vik.app.settle();
        for (let i = 0; i < 3; ++i) await new Promise(requestAnimationFrame);
        const source = document.getElementById('preview_canvas');
        const copy = document.createElement('canvas');
        copy.width = source.width;
        copy.height = source.height;
        const context = copy.getContext('2d', { willReadFrequently: true });
        await new Promise((resolve) => requestAnimationFrame(() => {
            vik.app.preview.render(); // it can only be read just after it is drawn
            context.drawImage(source, 0, 0);
            resolve();
        }));
        (window.looks ||= {})[name] = context.getImageData(0, 0, copy.width, copy.height).data;
    }, name);
}

// The mean difference, from 0 to 255
const compare = (page, a, b) => page.evaluate(([a, b]) => looks[a].reduce((sum, value, i) => sum + Math.abs(value - looks[b][i]), 0) / looks[a].length, [a, b]);

async function connectToOutput(page, type, slot = 0) {
    await page.evaluate(([type, slot]) => {
        const node = LiteGraph.createNode(type);
        vik.app.graph.add(node);
        node.connect(slot, vik.app.graph.getOutputNode(), 0);
    }, [type, slot]);
}

test('New makes a post-process, with its own nodes, that does not change the image', async ({ editor, page }) => {
    await editor.open('lee.json');
    await look(page, 'material');
    await page.locator('#clean_graph').click();
    await page.locator('#new_postprocess').click();
    await expect.poll(() => editor.nodeTypes()).toEqual(['postprocess/SceneColor', 'postprocess/ScreenOutput']);
    await expect(page.locator('#palette [id="postprocess/SceneColor"]')).toHaveCount(1);
    await expect(page.locator('#palette [id="math/Mix"]')).toHaveCount(1);
    for (const type of ['math/Fresnel', 'coordinates/PixelNormalWS', 'materials/Material', 'postprocess/ScreenOutput']) await expect(page.locator(`#palette [id="${type}"]`)).toHaveCount(0);

    await page.evaluate(() => vik.app.effects.chooseSubject('Lee'));
    await look(page, 'scene');
    expect(await compare(page, 'material', 'scene')).toBeLessThan(0.05);
    await editor.expectCompiled();

    await editor.open('empty_graph.json');
    await expect(page.locator('#palette [id="postprocess/SceneColor"]')).toHaveCount(0);
    await expect(page.locator('#palette [id="math/Fresnel"]')).toHaveCount(1);
});

test('the image is the one of the scene, and not upside down', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    await page.evaluate(() => {
        const [uv, color] = ['coordinates/TextureCoords', 'coordinates/VecToVec'].map((type) => LiteGraph.createNode(type));
        for (const node of [uv, color]) vik.app.graph.add(node);
        uv.connect(0, color, 0);
        color.connect(2, vik.app.graph.getOutputNode(), 0);
    });
    await page.evaluate(() => vik.app.settle());
    const corner = (x, y) => page.evaluate(([x, y]) => new Promise((resolve) => requestAnimationFrame(() => {
        vik.app.preview.render(); // it can only be read just after it is drawn
        const source = document.getElementById('preview_canvas');
        const copy = document.createElement('canvas');
        copy.width = copy.height = 1;
        const context = copy.getContext('2d');
        context.drawImage(source, x * (source.width - 1), y * (source.height - 1), 1, 1, 0, 0, 1, 1);
        resolve([...context.getImageData(0, 0, 1, 1).data].slice(0, 2).map((value) => Math.round(value / 255)));
    })), [x, y]);
    await expect.poll(() => corner(0, 1), 'the bottom left is 0, 0').toEqual([0, 0]);
    expect(await corner(1, 1)).toEqual([1, 0]);
    expect(await corner(0, 0)).toEqual([0, 1]);
});

test('each example changes the image, and can be turned off', async ({ editor, page }) => {
    await editor.open('lee.json');
    await look(page, 'material');
    for (const name of EFFECTS) {
        await editor.page.evaluate((name) => vik.app.files.openGraph(`${name.toLowerCase()}.json`), name);
        if (name === 'Glow') await page.evaluate(() => vik.app.effects.chooseSubject('Lee')); // it has a material that moves
        await editor.expectCompiled();
        await look(page, name);
        expect(await compare(page, 'material', name), name).toBeGreaterThan(0.2);
        await page.locator('#postprocess').click();
        await look(page, 'off');
        expect(await compare(page, 'material', 'off'), `${name} without it`).toBeLessThan(0.05);
        await page.locator('#postprocess').click();
    }
});

test('the distance is the one to the camera', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    await page.evaluate(async () => {
        vik.app.preview.setMesh('box'); // from -0.5 to 0.5, seen from 2
        vik.app.preview.view.show_grid = vik.app.preview.view.show_skybox = false;
        const [distance, number, step] = ['postprocess/SceneDistance', 'constants/Number', 'math/If'].map((type) => LiteGraph.createNode(type));
        const colors = [1, 0].map((value) => Object.assign(LiteGraph.createNode('constants/Number'), { title: `Color ${value}` }));
        for (const node of [distance, number, step, ...colors]) vik.app.graph.add(node);
        colors[1].properties.value = 0;
        number.properties.value = 1.55;
        distance.connect(0, step, 0);
        number.connect(0, step, 1);
        colors[0].connect(0, step, 2);
        colors[1].connect(0, step, 3);
        colors[1].connect(0, step, 4);
        step.connect(0, vik.app.graph.getOutputNode(), 0);
        window.limit = number;
    });
    await editor.expectCompiled();
    await expect.poll(() => editor.previewColor()).toEqual([0, 0, 0]);
    await page.evaluate(() => { limit.properties.value = 1.45; vik.app.compiler.compile(true, true); });
    await expect.poll(() => editor.previewColor()).toEqual([255, 255, 255]);
});

test('a material has a list of post-processes, in order', async ({ editor, page }) => {
    await editor.open('lee.json');
    await look(page, 'material');
    await page.getByText('Properties', { exact: true }).first().click();
    for (const name of ['Pixelate', 'Outline']) {
        await page.locator('#add_postprocess').click();
        await page.locator(`#popup-list #${name}`).click();
        await expect.poll(() => names(page)).toContain(`${name} true`);
        await expect(page.locator('#w2ui-popup')).toHaveCount(0);
    }
    await look(page, 'pixelate, outline');
    expect(await compare(page, 'material', 'pixelate, outline')).toBeGreaterThan(0.2);
    await page.getByRole('button', { name: 'Draw Outline before' }).click();
    expect(await names(page)).toEqual(['Outline true', 'Pixelate true']);
    await look(page, 'outline, pixelate');
    expect(await compare(page, 'pixelate, outline', 'outline, pixelate'), 'the order matters').toBeGreaterThan(0.1);

    // the shader of the material is the same as without them
    const { vertex } = await editor.expectCompiled();
    expect(vertex).not.toContain('screenColor');

    await page.locator('#Properties .effect input').first().uncheck();
    await page.locator('#Properties .effect input').last().uncheck();
    expect(await names(page)).toEqual(['Outline false', 'Pixelate false']);
    await look(page, 'off');
    expect(await compare(page, 'material', 'off')).toBeLessThan(0.05);
    await page.getByRole('button', { name: 'Remove Outline' }).click();
    expect(await names(page)).toEqual(['Pixelate false']);
});

test('what goes with a graph is in its file, its link and Undo', async ({ editor, page }) => {
    await editor.open('lee.json');
    await waitForHistory(page);
    await page.evaluate(() => vik.app.effects.add('Vignette'));
    await waitForHistory(page);
    await page.evaluate(() => vik.app.effects.add('Pixelate'));
    await waitForHistory(page);
    const two = ['Vignette true', 'Pixelate true'];
    await page.evaluate(() => vik.app.history.undo());
    expect(await names(page)).toEqual(two.slice(0, 1));
    await page.evaluate(() => vik.app.history.redo());
    expect(await names(page)).toEqual(two);
    const saved = await content(page);

    const { url } = await page.evaluate(() => vik.app.files.createLink());
    await page.evaluate(() => vik.app.files.openGraph('outline.json'));
    expect(await names(page)).toEqual([]);
    const effect = await content(page);
    expect(effect).toMatchObject({ kind: 'postprocess', subject: { name: 'Lee' } });
    expect(await page.evaluate((url) => vik.app.files.openLink(url), url)).toBe(true);
    expect(await names(page)).toEqual(two);
    expect((await content(page)).postprocess).toEqual(saved.postprocess);

    await page.evaluate((effect) => vik.app.document.setContent(effect), effect);
    expect((await content(page)).subject).toEqual(effect.subject);
    await editor.expectCompiled();
    await page.evaluate(() => vik.app.history.undo());
    expect(await names(page)).toEqual(two);
});

test('the wrong kind of graph is refused', async ({ editor, page }) => {
    await editor.open('lee.json');
    await page.evaluate(() => vik.app.effects.add('Lava'));
    await expect(page.getByText('it is a material, and not a post-process')).toBeVisible();
    expect(await names(page)).toEqual([]);
    await page.getByRole('button', { name: 'Ok' }).click();
    await page.evaluate(() => vik.app.files.openGraph('empty_postprocess.json'));
    await page.evaluate(() => vik.app.effects.chooseSubject('Outline'));
    await expect(page.getByText('it is a post-process, and not a material')).toBeVisible();
    await page.getByRole('button', { name: 'Ok' }).click();
    const broken = await page.evaluate(() => {
        try {
            vik.app.document.setContent({ ...vik.app.document.getContent(), kind: 'material', postprocess: [{ graph: { nodes: 'x' } }] });
        } catch (error) {
            return error.message;
        }
    });
    expect(broken).toBe('It is not a graph');
});

test('a node that needs a mesh says it', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    await connectToOutput(page, 'coordinates/PixelNormalWS');
    await expect(page.locator('#material_error')).toContainText('The post-process does not compile');
    await expect(page.locator('#material_error')).toContainText('PixelNormalWS only works in a material');
    editor.errors.length = 0; // it is also in the console
});

test('the numbers change without making it again', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    await page.evaluate(() => {
        const number = window.number = LiteGraph.createNode('constants/Number');
        vik.app.graph.add(number);
        number.properties.value = 0;
        number.connect(0, vik.app.graph.getOutputNode(), 0);
    });
    await expect.poll(() => editor.previewColor()).toEqual([0, 0, 0]);
    const text = await page.evaluate(() => { number.properties.value = 1; vik.app.compiler.compile(true, true); return vik.app.compiler.code.parts[0].title; });
    expect(text).toBe('Post-process Code');
    await expect.poll(() => editor.previewColor()).toEqual([255, 255, 255]);
});

test('the nodes show the image where they are', async ({ editor, page }) => {
    await editor.open('pixelate.json');
    await waitForPreviews(page);
    const has_image = await page.evaluate(() => vik.app.graph._nodes.filter((node) => node.hasPreview()).map((node) => !!vik.app.previews.getImage(node)));
    expect(has_image.length).toBeGreaterThan(5);
    expect(has_image).not.toContain(false);
});

test('SceneDistance shows what is near and far, and its value is still the distance', async ({ editor, page }) => {
    await editor.open('outline.json');
    await waitForPreviews(page);
    const [tones, exact] = await page.evaluate(async () => {
        const node = vik.app.graph.findNodesByType('postprocess/SceneDistance')[0];
        const count = (image) => new Set(image.getContext('2d').getImageData(0, 0, image.width, image.height).data.filter((value, i) => i % 4 === 0)).size;
        const [capture] = await vik.app.captureNodes([{ node, slot: 0 }]);
        return [count(vik.app.previews.getImage(node)), count(capture.image)];
    });
    expect(tones).toBeGreaterThan(20);
    expect(exact, 'all of it is farther than 1').toBe(1);
});

test('every node of its palette works', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    const types = await page.locator('#palette [draggable="true"]').evaluateAll((items) => items.map(({ id }) => id));
    expect(types.length).toBeGreaterThan(50);
    expect(await page.evaluate((types) => types.flatMap((type) => {
        const graph = new vik.lib.ShaderGraph();
        graph.kind = 'postprocess';
        const add = (type) => {
            const node = LiteGraph.createNode(type);
            graph.add(node);
            return node;
        };
        const output = add('postprocess/ScreenOutput'), node = add(type);
        // something that it accepts in each input
        (node.inputs || []).forEach((input, slot) => {
            for (const source of ['constants/Number', 'constants/ConstVec2', 'constants/ConstVec3']) {
                const other = add(source);
                if (other.connect(0, node, slot)) return;
                graph.remove(other);
            }
        });
        node.connect(0, output, 0);
        try {
            return graph.generateShader(vik.app.graph.shader_target).material_code ? [] : [type];
        } catch (error) {
            return [`${type}: ${error.message}`];
        }
    }), types)).toEqual([]);
});

// SceneColor, and after it some nodes, one after the other: [type, properties, slot of the output that is used]
async function connectChain(page, chain, compiles = true) {
    await page.evaluate(async ([chain, compiles]) => {
        const { graph } = vik.app;
        const output = graph.getOutputNode();
        for (const node of [...graph._nodes]) if (node !== output) graph.remove(node);
        window.chain = [];
        let last = null, last_slot = 0;
        for (const [type, properties, slot = 0] of [['postprocess/SceneColor'], ...chain]) {
            const node = LiteGraph.createNode(type);
            Object.assign(node.properties, properties);
            graph.add(node);
            last?.connect(last_slot, node, 0);
            window.chain.push(last = node);
            last_slot = slot;
        }
        last.connect(last_slot, output, 0);
        if (!compiles) return;
        vik.app.compiler.compile(true, true);
        await vik.app.settle();
    }, [chain, compiles]);
}

test('each effect of three.js changes the image', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await connectChain(page, []);
    await look(page, 'scene');
    for (const [name, properties, slot] of [
        ['Blur', { size: 3 }], ['Blur', { size: 20 }], ['Bloom', { threshold: 0.3 }], ['Bloom', { threshold: 0.3 }, 1], ['AmbientOcclusion', { strength: 3 }], ['AmbientOcclusion', {}, 1],
        ['DepthOfField', { distance: 1, range: 0.5 }], ['ToneMapping', { mode: 'ACES Filmic' }], ['ToneMapping', { mode: 'AgX' }], ['ToneMapping', { mode: 'Reinhard' }],
        ['ToneMapping', { mode: 'Neutral', exposure: 2 }], ['ToneMapping', { mode: 'None', exposure: 2 }], ['Antialiasing', { mode: 'FXAA' }], ['Antialiasing', { mode: 'SMAA' }],
    ]) {
        await connectChain(page, [[`postprocess/${name}`, properties, slot]]);
        await editor.expectCompiled();
        await look(page, 'effect');
        expect(await compare(page, 'scene', 'effect'), `${name} ${JSON.stringify(properties)} ${slot || 0}`).toBeGreaterThan(0.1);
    }
    // and without any strength it is the same
    for (const [name, properties] of [['Bloom', { strength: 0 }], ['ToneMapping', { mode: 'None' }]]) {
        await connectChain(page, [[`postprocess/${name}`, properties]]);
        await look(page, 'effect');
        expect(await compare(page, 'scene', 'effect'), name).toBeLessThan(0.1);
    }
});

test('an effect reads what is connected to it, also other effects', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await connectChain(page, []);
    // everything has the color of the middle, so a blur can't change it
    const readMiddle = () => page.evaluate(async () => {
        const middle = LiteGraph.createNode('constants/ConstVec2');
        Object.assign(middle.properties, { v1: 0.5, v2: 0.5 });
        vik.app.graph.add(middle);
        middle.connect(0, chain[0], 0);
        vik.app.compiler.compile(true, true);
        await vik.app.settle();
    });
    await readMiddle();
    await look(page, 'one color');
    await connectChain(page, [['postprocess/Blur', { size: 4 }], ['postprocess/Blur', { size: 4 }]]);
    await look(page, 'two blurs');
    await readMiddle();
    await look(page, 'blurred color');
    expect(await compare(page, 'one color', 'blurred color')).toBeLessThan(0.5);
    await connectChain(page, [['postprocess/Blur', { size: 4 }]]);
    await look(page, 'one blur');
    expect(await compare(page, 'one blur', 'two blurs')).toBeGreaterThan(0.3);
});

test('the tone mapping of the graph is the only one', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    const setScene = (mode) => page.evaluate((mode) => { vik.app.graph.scene_properties.tone_mapping = mode; }, mode);
    await connectChain(page, [['postprocess/ToneMapping', { mode: 'AgX' }]]);
    await look(page, 'node');
    await setScene('ACES Filmic');
    await look(page, 'node, and the scene has another');
    expect(await compare(page, 'node', 'node, and the scene has another')).toBeLessThan(0.05);
    await connectChain(page, []);
    await setScene('AgX');
    await look(page, 'scene');
    expect(await compare(page, 'node', 'scene'), 'it is the same as the one of the scene').toBeLessThan(0.3);
});

test('the numbers of an effect change without making it again', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await connectChain(page, [['postprocess/Bloom', { strength: 0.2, threshold: 0.3 }]]);
    const [same, other] = await page.evaluate(() => {
        const target = vik.app.graph.shader_target;
        const write = (strength) => {
            chain[1].properties.strength = strength;
            return target.createLive(vik.app.graph.generateShader(target));
        };
        const [a, b] = [write(0.2), write(2)];
        return [a.material_code === b.material_code, a.values.join() !== b.values.join()];
    });
    expect([same, other]).toEqual([true, true]);
    await look(page, 'before');
    await page.evaluate(() => vik.app.compiler.compile(true, true));
    await look(page, 'after');
    expect(await compare(page, 'before', 'after')).toBeGreaterThan(1);
});

test('the values of a file can not make it slow', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await connectChain(page, [['postprocess/Blur', { size: 1e9 }], ['postprocess/Antialiasing', { mode: 'alert(1)' }]]);
    await editor.expectCompiled();
    const { material_code } = await page.evaluate(() => vik.app.graph.shader_output);
    expect(Number(/screenBlur\(.*, ([\d.]+), [\d.]+\);/.exec(material_code)[1])).toBeLessThan(20);
    expect(material_code).not.toContain('alert');
});

test('the images of an effect are freed with it', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await page.evaluate(async () => {
        vik.app.graph.show_previews = false;
        const { RenderPipeline } = await import('three/webgpu');
        const { render } = RenderPipeline.prototype;
        RenderPipeline.prototype.render = function () {
            window.renderer = this.renderer;
            return render.call(this);
        };
    });
    const all = ['AmbientOcclusion', 'DepthOfField', 'Bloom', 'Blur', 'ToneMapping', 'Antialiasing'].map((name) => [`postprocess/${name}`, { mode: name === 'Antialiasing' ? 'SMAA' : 'AgX' }]);
    const count = async (chain) => {
        await connectChain(page, chain);
        await look(page, 'now');
        return page.evaluate(() => renderer.info.memory.textures);
    };
    await count(all);
    const before = [await count([]), await count(all)];
    expect(before[1]).toBeGreaterThan(before[0] + 10);
    for (let i = 0; i < 2; ++i) expect([await count([]), await count(all)]).toEqual(before);
});

test('it says what other engines can not have', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    const check = async (...chain) => {
        await connectChain(page, chain.map((item) => [item].flat()).map(([type, slot]) => [type.includes('/') ? type : `postprocess/${type}`, {}, slot]), false);
        return page.evaluate(() => vik.app.graph.getPortabilityWarnings().map(({ node, reason }) => `${node.title}: ${reason}`));
    };
    const [grey, invert] = ['color/Desaturate', 'math/OneMinus'];
    expect(await check()).toEqual([]);
    expect(await check(grey, 'Blur')).toEqual([]);
    expect(await check(grey, 'AmbientOcclusion', 'DepthOfField', 'Bloom', 'ToneMapping', 'Antialiasing', invert)).toEqual([]);
    expect(await check('Bloom', 'tools/Reroute', 'ToneMapping')).toEqual([]);
    expect(await check('ToneMapping', 'Bloom')).toEqual(['Bloom: it has to be before ToneMapping']);
    expect(await check('Bloom', 'Bloom')).toEqual(['Bloom: there can be only one Bloom']);
    expect(await check('DepthOfField', grey, 'ToneMapping')).toEqual(['ToneMapping: there can not be other nodes between DepthOfField and ToneMapping']);
    expect(await check('Bloom', 'Blur', 'ToneMapping')).toEqual(['ToneMapping: there can not be other nodes between Bloom and ToneMapping']);
    expect(await check(['Bloom', 1])).toEqual(['Bloom: only its color can be used, not "glow"']);
    // the image before it, mixed after it
    await check('Bloom', 'math/Mix');
    await page.evaluate(() => chain[0].connect(0, chain[2], 1));
    expect(await page.evaluate(() => vik.app.graph.getPortabilityWarnings().map(({ node, reason }) => `${node.title}: ${reason}`))).toEqual(['SceneColor: the image before Bloom can not be read after it']);

    await connectChain(page, [['postprocess/ToneMapping'], ['postprocess/Bloom']]);
    await page.evaluate(() => vik.app.inspector.select(chain[2]));
    await expect(page.locator('#portability')).toContainText('only three.js can have it in this place. For engines like Unity or Unreal, it has to be before ToneMapping');
    await page.evaluate(() => vik.app.inspector.select(chain[1]));
    await expect(page.locator('#portability')).toHaveCount(0);
    await editor.expectCompiled(); // it is not an error here
});

test('the settings of an effect are in the file, the link and Undo', async ({ editor, page }) => {
    await editor.open('cinematic.json');
    await waitForHistory(page);
    const read = () => page.evaluate(() => vik.app.graph.findNodesByType('postprocess/ToneMapping').map(({ properties }) => [properties.mode, properties.exposure]));
    expect(await read()).toEqual([['ACES Filmic', 1.2]]);
    await page.evaluate(() => {
        const node = vik.app.graph.findNodesByType('postprocess/ToneMapping')[0];
        Object.assign(node.properties, { mode: 'AgX', exposure: 2 });
        vik.app.compiler.compile(true, true);
    });
    await waitForHistory(page);
    const { url } = await page.evaluate(() => vik.app.files.createLink());
    await page.evaluate(() => vik.app.history.undo());
    expect(await read()).toEqual([['ACES Filmic', 1.2]]);
    await page.evaluate((url) => vik.app.files.openLink(url), url);
    expect(await read()).toEqual([['AgX', 2]]);
    await editor.expectCompiled();
});

test('an effect that a target does not have is an error with its name', async ({ editor, page }) => {
    await editor.open('glow.json');
    expect(await page.evaluate(() => {
        const target = { ...vik.app.graph.shader_target, label: 'Another engine', screen_effects: ['tone', 'antialiasing'] };
        try {
            return vik.app.graph.generateShader(target);
        } catch (error) {
            return error.message;
        }
    })).toBe('Bloom does not work in Another engine');
});

test('an agent gets the nodes of a post-process', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    const run = (name, input = {}) => page.evaluate(async ([name, input]) => (await vik.agent.run(name, input)).result, [name, input]);
    const { nodes, guide } = await run('list_nodes');
    expect(Object.keys(nodes.core)).toEqual(['postprocess/ScreenOutput']);
    expect(nodes.postprocess).toHaveProperty(['postprocess/SceneColor']);
    expect(guide[0]).toContain('post-process');
    expect(await run('edit_graph', { changes: [
        { do: 'add', name: 'Grey', type: 'color/Desaturate', inputs: { color: 'SceneColor.color' } },
        { do: 'set', node: 'Output', inputs: { color: 'Grey.color' } },
    ] })).toMatchObject({ done: true, compiles: true });
    expect((await run('edit_graph', { changes: [{ do: 'add', name: 'Edge', type: 'math/Fresnel' }] })).error).toContain('math/Fresnel');
});

test('the light of the scene is also the one of the grey material', async ({ editor, page }) => {
    await editor.open('empty_postprocess.json');
    // how bright the preview is with the light in front and behind
    const [front, back] = await page.evaluate(async () => {
        Object.assign(vik.app.preview.view, { show_grid: false, show_skybox: false });
        const values = [];
        for (const z of [1, -1]) {
            Object.assign(vik.app.document.scene_properties, { light_dir_x: 0, light_dir_y: 0, light_dir_z: z });
            for (let i = 0; i < 2; ++i) await new Promise(requestAnimationFrame); // the scene is drawn once in each frame
            const { data } = (await vik.app.capturePreview(64, true)).getContext('2d').getImageData(0, 0, 64, 32);
            values.push(data.reduce((sum, value) => sum + value, 0) / data.length);
        }
        return values;
    });
    expect(front).toBeGreaterThan(back + 10);
});
