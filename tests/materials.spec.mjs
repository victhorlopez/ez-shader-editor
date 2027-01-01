// The node materials that are exported, used in a scene without the editor: it has to be the lights of the scene that light them.
import fs from 'node:fs';
import { test, expect } from './editor.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer !== 'three-nodes'));

const images = {
    lee: 'texture/lee.jpg', lee_normal: 'texture/lee_normal.jpg', lee_spec: 'texture/lee_spec.jpg', leaf: 'texture/leaf.png',
    ancientbrick_albedo: 'texture/ancientbrick_albedo.jpg', ancientbrick_normal: 'texture/ancientbrick_normal.jpg',
    ancientbrick_height: 'texture/ancientbrick_height.jpg', grass: 'texture/grass.jpg', perlin_noise: 'texture/perlin_noise.jpg',
};

async function exportMaterial(editor, page, graph, material) {
    await editor.open(graph);
    if (material) await page.locator('#material_select').selectOption(material);
    await editor.expectCompiled();
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export_code').click()]);
    return fs.readFileSync(await download.path(), 'utf8');
}

// Average color of a plane with the material, in several situations
async function useMaterial(page, content, renderer_type) {
    await page.goto('/tests/scene.html');
    return page.evaluate(async ({ content, renderer_type, images }) => {
        const THREE = await import('three/webgpu');
        const exported = await import(URL.createObjectURL(new Blob([content], { type: 'text/javascript' })));
        let renderer;
        if (renderer_type === 'WebGLRenderer') {
            const { WebGLRenderer } = await import('three');
            const { WebGLNodesHandler } = await import('three/addons/tsl/WebGLNodesHandler.js');
            renderer = new WebGLRenderer();
            renderer.setNodesHandler(new WebGLNodesHandler());
        } else {
            renderer = new THREE.WebGPURenderer({ forceWebGL: renderer_type === 'webgl' });
            await renderer.init();
        }
        renderer.setSize(64, 64);
        renderer.shadowMap.enabled = true;

        const urls = {};
        for (const [uniform, { name, cube }] of Object.entries(exported.textures || {})) {
            if (!cube) urls[uniform] = `/assets/textures/${images[name]}`;
        }
        const material = exported.createMaterial(exported.loadTextures && await exported.loadTextures(urls));

        const scene = new THREE.Scene();
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 8, 8), material);
        plane.receiveShadow = true;
        const light = new THREE.DirectionalLight(0xffffff, 3);
        light.position.set(0, 1, 3);
        light.castShadow = true;
        // over the view of the camera, but between the light and the plane
        const blocker = new THREE.Mesh(new THREE.BoxGeometry(3, 0.9, 0.1), new THREE.MeshStandardNodeMaterial());
        blocker.position.set(0, 0.7, 2.1);
        blocker.castShadow = true;
        blocker.visible = false;
        scene.add(plane, light, blocker);
        const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 10);
        camera.position.z = 3;

        const read = () => {
            renderer.render(scene, camera);
            const copy = document.createElement('canvas');
            copy.width = copy.height = 64;
            const context = copy.getContext('2d');
            context.drawImage(renderer.domElement, 0, 0, 64, 64);
            const { data } = context.getImageData(0, 0, 64, 64);
            return [0, 1, 2].map((channel) => [...data].filter((value, i) => i % 4 === channel).reduce((a, b) => a + b, 0) / 4096);
        };
        const next = () => new Promise((resolve) => requestAnimationFrame(resolve));
        const result = { type: material.type };
        read(); await next(); // the first one can still be compiling
        result.front = read(); await next();
        light.color.set(0xff0000);
        result.red = read(); await next();
        light.color.set(0xffffff);
        light.position.set(3, 0.5, 0.3);
        result.side = read(); await next();
        light.position.set(0.3, 0, -3);
        result.back = read(); await next();
        const other = new THREE.DirectionalLight(0xffffff, 3);
        other.position.set(-0.3, 0, -3);
        scene.add(other);
        read(); await next(); // one more light is another shader
        result.two_lights = read(); await next();
        scene.remove(other);
        light.position.set(0, 1, 3);
        blocker.visible = true;
        read(); await next();
        result.shadow = read();
        return result;
    }, { content, renderer_type, images });
}

const sum = (color) => color.reduce((a, b) => a + b);

function expectLit(result) {
    const text = JSON.stringify(result);
    expect(sum(result.front), text).toBeGreaterThan(60);
    expect(sum(result.side), `moving the light, ${text}`).toBeLessThan(sum(result.front) * 0.9);
    expect(result.red[1] + result.red[2], `red light, ${text}`).toBeLessThan(12);
    expect(result.red[0], `red light, ${text}`).toBeGreaterThan(20);
    expect(sum(result.shadow), `shadow, ${text}`).toBeLessThan(sum(result.front) * 0.5);
}

const lit = { standard: 'Standard', physical: 'Physical', subsurface: 'SSS', phong: 'Phong', lambert: 'Lambert', toon: 'Toon' };
for (const [material, type] of Object.entries(lit)) {
    test(`${type} is lit by the scene`, async ({ editor, page, backend }) => {
        const content = await exportMaterial(editor, page, 'empty_graph.json', material);
        const result = await useMaterial(page, content, backend);
        expect(result.type).toBe(`Mesh${type}NodeMaterial`);
        if (material === 'toon') result.side = [0, 0, 0]; // it only has two tones
        expectLit(result);
    });
}

test('the light of each lamp goes through Subsurface', async ({ editor, page, backend }) => {
    const physical = await useMaterial(page, await exportMaterial(editor, page, 'lee.json', 'physical'), backend);
    const subsurface = await useMaterial(page, await exportMaterial(editor, page, 'lee.json'), backend);
    const text = JSON.stringify({ subsurface, physical });
    expect(subsurface.type).toBe('MeshSSSNodeMaterial');
    expect(sum(subsurface.back), text).toBeGreaterThan(sum(physical.back) * 4); // not 0: the normals of Lee do not face the camera in all the plane
    expect(subsurface.back[0], text).toBeGreaterThan(subsurface.back[2] * 1.5); // the color of the graph
    expect(subsurface.two_lights[1], text).toBeGreaterThan(subsurface.back[1] * 1.2); // the red is already near the maximum
});

test('Basic does not need lights', async ({ editor, page, backend }) => {
    const content = await exportMaterial(editor, page, 'empty_graph.json', 'basic');
    const result = await useMaterial(page, content, backend);
    expect(result.side).toEqual(result.front);
    expect(sum(result.front)).toBeGreaterThan(700);
});

for (const graph of ['lee.json', 'leaf.json', 'material.json']) {
    test(`${graph} is lit by the scene, with its textures`, async ({ editor, page, backend }) => {
        const content = await exportMaterial(editor, page, graph, 'standard');
        expectLit(await useMaterial(page, content, backend));
    });
}

test('works in WebGLRenderer with WebGLNodesHandler', async ({ editor, page, backend }) => {
    test.skip(backend !== 'webgl');
    for (const [graph, material] of [['empty_graph.json', 'standard'], ['lee.json', 'phong']]) {
        const content = await exportMaterial(editor, page, graph, material);
        expectLit(await useMaterial(page, content, 'WebGLRenderer'));
    }
    const [physical, subsurface] = [
        await useMaterial(page, await exportMaterial(editor, page, 'lee.json', 'physical'), 'WebGLRenderer'),
        await useMaterial(page, await exportMaterial(editor, page, 'lee.json', 'subsurface'), 'WebGLRenderer'),
    ];
    expect(sum(subsurface.back), JSON.stringify({ subsurface, physical })).toBeGreaterThan(sum(physical.back) * 4); // the light goes through
});

test('the material is saved with the graph', async ({ editor, page }) => {
    await editor.open('lee.json');
    await expect(page.locator('#material_select')).toHaveValue('subsurface');
    await page.locator('#material_select').selectOption('physical');
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#download_code').click()]);
    const saved = fs.readFileSync(await download.path(), 'utf8');
    expect(JSON.parse(saved).material).toBe('physical');
    await page.route('**/graphs/leaf.json', (route) => route.fulfill({ body: saved }));
    await editor.open('leaf.json');
    await expect(page.locator('#material_select')).toHaveValue('physical');
    expect((await editor.expectCompiled()).fragment).toContain('MeshPhysicalNodeMaterial');
});

test('the inputs of Output depend on the material', async ({ editor, page }) => {
    await editor.open('lee.json');
    await page.locator('#material_select').selectOption('phong');
    const used = () => page.evaluate(() => {
        const output = testGraph.findNodesByType('core/Output')[0];
        return output.inputs.filter((input, i) => output.isInputUsed(i)).map((input) => input.name);
    });
    expect(await used()).toContain('gloss');
    expect(await used()).not.toContain('roughness');
    await page.locator('#material_select').selectOption('standard');
    expect(await used()).toContain('roughness');
    expect(await used()).not.toContain('gloss');
    await page.locator('#renderer_select').selectOption('three');
    await expect.poll(used).toHaveLength(10); // with `material`
});

test('the material is a property of Output, saved in the graph', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const read = () => page.evaluate(() => {
        const { graph, output } = { graph: vik.app.getContent(), output: vik.app.output };
        const { title, properties } = graph.nodes.find(({ type }) => type === 'core/Output');
        return { seen: output.getTitle(), title: title ?? 'Output', material: graph.material, is_twice: 'material' in properties };
    });
    expect(await read()).toEqual({ seen: 'Output \u00b7 Standard', title: 'Output', material: 'standard', is_twice: false });
    await editor.property('material').locator('select').selectOption('physical');
    expect(await read()).toEqual({ seen: 'Output \u00b7 Physical', title: 'Output', material: 'physical', is_twice: false });
    await page.evaluate(() => {
        const node = LiteGraph.createNode('constants/Number');
        testGraph.add(node);
        vik.app.select(node);
    });
    await expect(page.locator('#material_select')).toHaveCount(0);
});

test('a graph can not run its own code', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const result = await page.evaluate(async () => {
        window.hacked = false;
        const output = testGraph.findNodesByType('core/Output')[0];
        const errors = [];
        for (const value of ['1);window.hacked=true;(1', 'window', 'uv.constructor', '`${alert()}`']) {
            const node = LiteGraph.createNode('constants/Number');
            testGraph.add(node);
            node.properties.value = { toFixed: () => value };
            node.connect(0, output, 5);
            vik.app.compile(true, true);
            await vik.app.ready;
            errors.push(vik.app.material_error);
            testGraph.remove(node);
        }
        return { errors, hacked: window.hacked };
    });
    expect(result.hacked).toBe(false);
    expect(result.errors.every(Boolean), JSON.stringify(result.errors)).toBe(true);
    editor.errors.length = 0; // they are written in the console
});

test('Output only shows the inputs of the material', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const shown = () => page.evaluate(() => {
        const output = testGraph.findNodesByType('core/Output')[0];
        testGraph.list_of_graphcanvas[0].draw(true, true);
        // what can be clicked, not only what the node says
        const inside = output.inputs.map((input, i) => [input, output.getConnectionPos(true, i)[1] - output.pos[1]])
            .filter(([, y]) => y > 0 && y < output.size[1]);
        return { names: inside.map(([input]) => input.label || input.name), rows: new Set(inside.map(([, y]) => y)).size };
    });
    const select = (id) => page.locator('#material_select').selectOption(id);
    const counts = {};
    for (const id of ['standard', 'physical', 'subsurface', 'phong', 'lambert', 'toon', 'basic']) {
        await select(id);
        const { names, rows } = await shown();
        expect(rows).toBe(names.length); // each one in its own row
        expect(names[0]).toBe(['standard', 'physical', 'subsurface'].includes(id) ? 'albedo' : 'color');
        counts[id] = names.length;
    }
    expect(counts).toEqual({ standard: 10, physical: 19, subsurface: 25, phong: 10, lambert: 8, toon: 8, basic: 5 });

    // a link is never hidden, and it works again when the material comes back
    await page.evaluate(() => {
        const node = LiteGraph.createNode('constants/Number');
        testGraph.add(node);
        const output = testGraph.findNodesByType('core/Output')[0];
        node.connect(0, output, output.inputs.findIndex(({ name }) => name === 'roughness'));
    });
    expect((await shown()).names).toEqual(['color', 'alpha', 'alpha clip', 'vertex offset', 'roughness', 'material']);
    expect((await editor.expectCompiled()).fragment).not.toContain('roughnessNode');
    await select('standard');
    expect((await editor.expectCompiled()).fragment).toContain('roughnessNode');
});

test('only the images used as colors are converted', async ({ editor, page }) => {
    const colors = async (graph) => {
        await editor.open(graph);
        return page.evaluate(() => Object.fromEntries(testGraph.shader_output.samplers.map(({ name, color }) => [name, color])));
    };
    // cloud only moves the coordinates of the other one
    expect(await colors('lava.json')).toEqual({ cloud: false, lava: true });
    expect(await colors('lee.json')).toEqual({ lee: true, lee_normal: false, lee_spec: false });
    expect(await colors('reflection.json')).toEqual({ cube_default: true });
});

test('the shadows of the preview are as dark as in the raw shader', async ({ editor, page }) => {
    await editor.open('empty_graph.json'); // white
    await page.locator('#material_select').selectOption('lambert');
    await page.evaluate(() => {
        vik.app.view.mesh = 'sphere';
        vik.app.scene_properties.light_dir_x = vik.app.scene_properties.light_dir_y = 0;
        vik.app.scene_properties.light_dir_z = -1; // from behind
    });
    await expect.poll(async () => Math.abs((await editor.previewColor())[0] - 0.2 * 255)).toBeLessThan(4);
});

test('the color space of an image can be chosen', async ({ editor, page }) => {
    await editor.open('lava.json'); // cloud is in two nodes
    const cloud = () => page.evaluate(() => testGraph.shader_output.samplers.find(({ name }) => name === 'cloud').color);
    const properties = () => page.evaluate(() => testGraph._nodes.filter((node) => node.properties.name === 'cloud').map((node) => node.properties.color_space));
    expect(await cloud()).toBe(false);
    expect(await properties()).toEqual(['Auto', 'Auto']); // the graph is older than the property
    await page.evaluate(() => vik.ui.updateLeftPanel(testGraph._nodes.find((node) => node.properties.name === 'cloud')));
    await editor.property('color_space').locator('select').selectOption('Color');
    await expect.poll(cloud).toBe(true);
    expect(await properties()).toEqual(['Color', 'Color']);
    await page.evaluate(() => testGraph.configure(JSON.parse(JSON.stringify(testGraph.serialize()))));
    await editor.apply();
    expect(await cloud()).toBe(true);
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export_code').click()]);
    expect(fs.readFileSync(await download.path(), 'utf8')).toMatch(/"name": "cloud",\s+"cube": false,\s+"colorSpace": "srgb"/);
    // a normal map is always data
    await editor.open('lee.json');
    await page.evaluate(() => vik.ui.updateLeftPanel(testGraph._nodes.find((node) => node.properties.name === 'lee_normal')));
    await expect(editor.property('texture_type')).toBeVisible();
    await expect(editor.property('color_space')).toHaveCount(0);
});

for (const graph of ['water.json', 'glass.json']) {
    test(`${graph} is as bright as in the raw shader`, async ({ editor, page }) => {
        await editor.open(graph);
        await page.evaluate(() => { vik.app.view.show_grid = false; }); // the raw shader only refracts the skybox
        const brightness = async () => sum(await editor.previewColor(120)); // the water moves, so a small part of it is not enough
        await page.waitForTimeout(500);
        const nodes = await brightness();
        await page.locator('#renderer_select').selectOption('three');
        await expect(page.locator('#fragment_code')).toHaveCount(1);
        await page.waitForTimeout(500);
        const raw = await brightness();
        expect(nodes / raw, `${nodes} and ${raw}`).toBeGreaterThan(0.6); // the waves change it up to a quarter, multiplying by the albedo gives 0.25
        expect(nodes / raw, `${nodes} and ${raw}`).toBeLessThan(1.25);
    });
}

test('SceneDepth is the distance to what is behind', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    for (const material of ['basic', 'physical']) { // the second one is not transparent by itself
        await page.evaluate((material) => {
            testGraph.clear();
            testGraph.material = material;
            vik.app.view.mesh = 'pool';
            const [output, depth, half, grey, black] = ['core/Output', 'coordinates/SceneDepth', 'math/Mul', 'coordinates/CompsToVec', 'constants/Color'].map((type) => {
                const node = LiteGraph.createNode(type);
                testGraph.add(node);
                return node;
            });
            half.properties.B = 0.5;
            black.properties.color = '#000000';
            depth.connect(0, half, 0);
            for (let i = 0; i < 3; ++i) half.connect(0, grey, i);
            grey.connect(0, output, material === 'basic' ? 0 : 2);
            if (material === 'physical') {
                black.connect(0, output, 0);
                const none = LiteGraph.createNode('constants/Number');
                testGraph.add(none);
                none.properties.value = 0;
                none.connect(0, output, 3); // no reflections
            }
            vik.app.compile(true, true);
        }, material);
        await editor.expectCompiled();
        // from the center of the water, in the direction of the camera, until the sand of createPool
        const direction = [-1.5, -2.6].map((value) => value / Math.hypot(1.5, 2.6));
        const getHeight = (z) => 0.1 - 0.35 * (z + 1.5) + 0.05 * Math.sin(z * 2) + 0.03 * Math.sin(z * 9);
        let expected = 0;
        while (direction[0] * expected > getHeight(direction[1] * expected)) expected += 0.001;
        const read = async () => {
            const value = (await editor.previewColor(6))[0] / 255;
            return 2 * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
        };
        await expect.poll(async () => Math.abs(await read() - expected), `${material}, expected ${expected}`).toBeLessThan(0.05);
    }
});

test('the refraction of Stylized_water shows what is below only where there is little water', async ({ editor, page }) => {
    await editor.open('stylized_water.json');
    const { fragment } = await editor.expectCompiled();
    expect(fragment).toMatch(/material\.transmissionNode = /);
    expect(fragment).toMatch(/material\.thicknessNode = /);
    expect(fragment).not.toContain('backdropNode'); // the transmission is the one of three.js
    await page.locator('#cubemap').click();
    const [red, green, blue] = await editor.previewColor(60);
    expect(blue, `${[red, green, blue]}`).toBeGreaterThan(red);
});
