// The renderer menu, and the code that is shown and exported for each renderer.
import { test, expect, exportFile } from './editor.mjs';

const code = (page) => page.locator('#fragment_code, #material_code').textContent();

async function exportShader(page, options) {
    const { name, data } = await exportFile(page, options);
    return { name, content: data.toString() };
}

const others = { ez: 'three', three: 'three-nodes', 'three-nodes': 'three' };
const names = { ez: 'shader.webgl.js', three: 'shader.three.js', 'three-nodes': 'material.three.js' };

test('changing the renderer keeps the graph and the view', async ({ editor, page, renderer }) => {
    editor.changes_renderer = true;
    await editor.open('reflection.json');
    const nodes = await editor.nodeTypes();
    const before = await editor.expectCompiled();
    const view = await page.evaluate(() => JSON.stringify(vik.app.preview.view));
    for (const next of [others[renderer], renderer]) {
        const canvas = await page.locator('#preview_canvas').elementHandle();
        await page.locator('#renderer_select').selectOption(next);
        await expect.poll(() => canvas.evaluate((element) => element.isConnected)).toBe(false);
        await expect(page.locator('#preview_canvas')).toHaveCount(1);
        const shader = await editor.expectCompiled();
        if (next === renderer) expect(shader).toEqual(before);
        else expect(shader.fragment).not.toBe(before.fragment);
        expect(await editor.nodeTypes()).toEqual(nodes);
        expect(await page.evaluate(() => JSON.stringify(vik.app.preview.view))).toBe(view);
    }
});

test('the renderer is remembered', async ({ editor, page, renderer }) => {
    editor.changes_renderer = true;
    await editor.open('lee.json');
    await page.locator('#renderer_select').selectOption(others[renderer]);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('ez-shader-editor.export'))).toBe(others[renderer]);
    await page.goto('/?graph=lee.json');
    await expect(page.locator('#renderer_select')).toHaveValue(others[renderer]);
    await expect(page.locator('#preview_canvas')).toBeVisible();
});

test('the code that is shown and exported is the one of the renderer', async ({ editor, page, renderer }) => {
    editor.changes_renderer = true;
    await editor.open('lee.json');
    const check = async (current) => {
        expect(await code(page)).toBe((await editor.shader()).fragment);
        const file = await exportShader(page);
        expect(file.name).toBe(names[current]);
        // the code of a material is inside of a function
        expect(file.content.replace(/^    /gm, '')).toContain((await code(page)).replace(/^    /gm, ''));
    };
    await check(renderer);
    const before = await code(page);
    await page.locator('#renderer_select').selectOption(others[renderer]);
    await expect.poll(() => code(page)).not.toBe(before);
    await check(others[renderer]);
});

test('Export for WebGL', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'ez');
    await editor.open('lee.json');
    const file = await exportShader(page);
    expect(file.name).toBe('shader.webgl.js');
    const shader = await page.evaluate(async (content) => {
        const module = await import(URL.createObjectURL(new Blob([content], { type: 'text/javascript' })));
        return { fragment: module.fragmentShader, textures: module.textures, light: module.uniforms.u_light_dir };
    }, file.content);
    expect(shader.fragment).toBe(await code(page));
    expect(shader.textures.u_lee_texture).toEqual({ name: 'lee', cube: false });
    expect(shader.light).toEqual([1, 1, 1]);
});

for (const graph of ['lee.json', 'glass.json', 'leaf.json']) {
    test(`Export for three.js, ${graph}`, async ({ editor, page, renderer }) => {
        test.skip(renderer !== 'three');
        await editor.open(graph);
        const file = await exportShader(page);
        expect(file.name).toBe('shader.three.js');
        // Used like in any other three.js project
        const result = await page.evaluate(async (content) => {
            const THREE = await import('three');
            const { createMaterial } = await import(URL.createObjectURL(new Blob([content], { type: 'text/javascript' })));
            const material = createMaterial();
            const renderer = new THREE.WebGLRenderer();
            let error = null;
            renderer.debug.onShaderError = (gl, program) => { error = gl.getProgramInfoLog(program) || 'error'; };
            const scene = new THREE.Scene();
            scene.add(new THREE.Mesh(new THREE.SphereGeometry(), material));
            const camera = new THREE.PerspectiveCamera();
            camera.position.z = 3;
            renderer.render(scene, camera);
            const { calls } = renderer.info.render;
            renderer.dispose();
            return { error, calls };
        }, file.content);
        expect(result).toEqual({ error: null, calls: 1 });
    });
}

test('ez-render is hidden, and node materials are the default', async ({ page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    await page.addInitScript(() => localStorage.setItem('ez-shader-editor.renderer', 'ez')); // chosen in an old version
    await page.goto('/');
    await expect(page.locator('#renderer_select')).toHaveValue('three-nodes');
    expect(await page.locator('#renderer_select option').allTextContents()).toEqual(['Node material', 'Raw shader (expert)']);
    await expect(page.locator('#material_select')).toBeVisible();
    await page.locator('#renderer_select').selectOption('three');
    await expect(page.locator('#material_select')).toBeHidden();
});

test('without node materials the raw shader is used', async ({ page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    await page.route('**/three.webgpu.js', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('#renderer_select')).toHaveValue('three');
    await expect(page.locator('#preview_canvas')).toBeVisible();
});

// GLSL and TSL have their own version of these functions
test('the patterns are the same in every target', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    editor.changes_renderer = true;
    await editor.open('empty_graph.json');
    const linear = (value) => (value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    const cases = [];
    for (const scale of [1.3, 2.9, 4.4]) for (const [type, slot, properties] of [['Noise', 0], ['Voronoi', 0], ['Voronoi', 1], ['Voronoi', 2],
        ['Noise', 0, { Type: 'Ridged' }], ['Noise', 0, { Type: 'Turbulence' }], ['Bricks', 1, { Columns: scale * 2, Rows: scale * 3 }], ['Hexagons', 1], ['Hexagons', 2]]) {
        cases.push({ type, slot, scale, properties });
    }
    const measure = async (id) => {
        await page.locator('#renderer_select').selectOption(id);
        await expect.poll(() => page.evaluate(() => testGraph.shader_target.label && !!testGraph.shader_target.materials)).toBe(id === 'three-nodes');
        const values = [];
        for (const item of cases) {
            await page.evaluate(({ type, slot, scale, properties }) => {
                testGraph.clear();
                testGraph.material = 'basic';
                vik.app.preview.view.mesh = 'plane';
                const add = (type, properties) => {
                    const node = LiteGraph.createNode(type);
                    Object.assign(node.properties, properties);
                    testGraph.add(node);
                    return node;
                };
                const output = add('core/Output');
                const node = add(`procedural/${type}`, { Scale: scale, ...properties });
                if (node.inputs[1]) add('constants/Number', { value: 0.7 }).connect(0, node, 1);
                // in the raw shader the emission is the only one without light, and in Basic it is the color
                const is_raw = !testGraph.shader_target.materials;
                const grey = add('coordinates/CompsToVec');
                for (let i = 0; i < 3; ++i) node.connect(slot, grey, i);
                if (!grey.connect(0, output, is_raw ? 2 : 0)) throw new Error('not connected');
                if (is_raw) {
                    add('constants/Color', { color: '#000000' }).connect(0, output, 0);
                    add('constants/Number', { value: 0 }).connect(0, output, 3);
                }
                vik.app.compiler.compile(true, true);
            }, item);
            await editor.expectCompiled();
            const [red] = await editor.previewColor();
            values.push(id === 'three-nodes' ? linear(red) : red / 255);
        }
        return values;
    };
    const nodes = await measure('three-nodes');
    const raw = await measure('three');
    expect(Math.max(...raw) - Math.min(...raw)).toBeGreaterThan(0.3); // not a flat color
    raw.forEach((value, i) => expect(Math.abs(value - nodes[i]), `${JSON.stringify(cases[i])}: ${value} and ${nodes[i]}`).toBeLessThan(0.03));
});

// How the waves look from above, as [red, green, blue] in some places: what is connected is seen without light
async function readWaves(editor, page, slot, properties = {}) {
    await page.evaluate(({ slot, properties }) => {
        testGraph.clear();
        testGraph.material = 'basic';
        Object.assign(vik.app.preview.view, { mesh: 'floor', camera: [0, 1.7, 0.001] });
        const add = (type, properties) => {
            const node = LiteGraph.createNode(type);
            Object.assign(node.properties, properties);
            testGraph.add(node);
            return node;
        };
        const output = add('core/Output');
        const settings = { Size: 1.3, Height: 0.2, Waves: 12, Spread: 0.7, Pull: 0.5, ...properties };
        const waves = add('procedural/Waves', settings);
        add('constants/Number', { value: 2.3 }).connect(0, waves, 1);
        const is_raw = !testGraph.shader_target.materials;
        let result = [waves, { normal: 1, height: 2, crest: 3, bump: 0 }[slot]];
        if (slot === 'bump') { // the normal of the same height, calculated with the next pixels
            result[0] = add('procedural/HeightToNormal', { Strength: settings.Height });
            waves.connect(2, result[0], 0);
        }
        if (slot === 'normal' || slot === 'bump') { // from -1..1 to 0..1
            const remap = add('math/Remap', { from_min: -1 });
            result[0].connect(result[1], remap, 0);
            result = [remap, 0];
        } else {
            const grey = add('coordinates/CompsToVec');
            for (let i = 0; i < 3; ++i) result[0].connect(result[1], grey, i);
            result = [grey, 0];
        }
        if (!result[0].connect(result[1], output, is_raw ? 2 : 0)) throw new Error('not connected');
        if (is_raw) {
            add('constants/Color', { color: '#000000' }).connect(0, output, 0);
            add('constants/Number', { value: 0 }).connect(0, output, 3);
        }
        vik.app.compiler.compile(true, true);
    }, { slot, properties });
    await editor.expectCompiled();
    const values = await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => {
        const source = document.getElementById('preview_canvas');
        const copy = document.createElement('canvas');
        copy.width = source.width;
        copy.height = source.height;
        const context = copy.getContext('2d');
        context.drawImage(source, 0, 0);
        const side = Math.min(source.width, source.height) * 0.6;
        const values = [];
        for (let y = 0; y < 6; ++y) for (let x = 0; x < 6; ++x) {
            const place = [source.width / 2 + side * (x / 5 - 0.5), source.height / 2 + side * (y / 5 - 0.5)];
            values.push([...context.getImageData(Math.round(place[0]), Math.round(place[1]), 1, 1).data].slice(0, 3));
        }
        resolve(values);
    })));
    const linear = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    const is_linear = await page.evaluate(() => !!testGraph.shader_target.materials);
    return values.flat().map((value) => (is_linear ? linear(value / 255) : value / 255));
}

const getRange = (values) => Math.max(...values) - Math.min(...values);

test('Waves is the same in every target', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    editor.changes_renderer = true;
    await editor.open('empty_graph.json');
    const measure = async (id) => {
        await page.locator('#renderer_select').selectOption(id);
        await expect.poll(() => page.evaluate(() => testGraph.shader_target.label && !!testGraph.shader_target.materials)).toBe(id === 'three-nodes');
        return { height: await readWaves(editor, page, 'height', { Variation: 1 }), crest: await readWaves(editor, page, 'crest', { Variation: 1 }), normal: await readWaves(editor, page, 'normal', { Variation: 1 }) };
    };
    const nodes = await measure('three-nodes');
    const raw = await measure('three');
    for (const name of ['height', 'crest', 'normal']) {
        expect(getRange(raw[name]), name).toBeGreaterThan(0.2);
        raw[name].forEach((value, i) => expect(Math.abs(value - nodes[name][i]), `${name} ${i}: ${value} and ${nodes[name][i]}`).toBeLessThan(0.03));
    }
});

test('the normal of Waves is the one of its height', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    // HeightToNormal goes from pixel to pixel, so it is only a good measure if the sharpest waves are not small
    for (const properties of [{}, { Pull: 0 }, { Pull: 1, Sharpness: 2, Waves: 4 }, { Direction: 140, Spread: 1 }, { Variation: 1 }]) {
        const normal = await readWaves(editor, page, 'normal', properties);
        const bump = await readWaves(editor, page, 'bump', properties);
        expect(getRange(normal.filter((value, i) => i % 3 === 0))).toBeGreaterThan(0.1); // it is not flat
        normal.forEach((value, i) => expect(Math.abs(value - bump[i]), `${JSON.stringify(properties)} ${i}: ${value} and ${bump[i]}`).toBeLessThan(0.04));
    }
});

test('HeightToNormal leans away from what is higher', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        vik.app.preview.view.mesh = 'plane';
        const add = (type) => {
            const node = LiteGraph.createNode(type);
            testGraph.add(node);
            return node;
        };
        const output = testGraph.findNodesByType('core/Output')[0];
        const [uvs, split, bump, none] = ['coordinates/TextureCoords', 'coordinates/VecToComps', 'procedural/HeightToNormal', 'constants/Number'].map(add);
        bump.properties.Strength = 1;
        none.properties.value = 0;
        uvs.connect(0, split, 0);
        split.connect(0, bump, 0); // higher to the right
        bump.connect(0, output, 1);
        none.connect(0, output, 3);
        vik.app.compiler.compile(true, true);
    });
    const lit_from = async (x) => {
        await page.evaluate((x) => Object.assign(vik.app.document.scene_properties, { light_dir_x: x, light_dir_y: 0, light_dir_z: 0 }), x);
        await editor.expectCompiled();
        return (await editor.previewColor())[0];
    };
    const left = await lit_from(-1);
    const right = await lit_from(1);
    expect(left).toBeGreaterThan(right + 80);
});

// Connects `density` to a Volume, and shows its alpha as a color
const showVolume = (page, properties, density = [['constants/Number', { value: 1 }]], color = null) => page.evaluate(({ properties, density, color }) => {
    testGraph.clear();
    testGraph.material = 'basic';
    Object.assign(vik.app.preview.view, { mesh: properties.Shape === 'Box' ? 'box' : 'sphere', camera: null });
    const add = (type, properties) => {
        const node = LiteGraph.createNode(type);
        Object.assign(node.properties, properties);
        testGraph.add(node);
        return node;
    };
    const volume = add('procedural/Volume', properties);
    const chain = [...density.map(([type, properties]) => add(type, properties)), volume];
    for (let i = 1; i < chain.length; ++i) if (!chain[i - 1].connect(0, chain[i], 0)) throw new Error('not connected');
    const output = add('core/Output');
    if (color) { // or the color that it has
        if (!add('constants/Color', { color }).connect(0, volume, 1) || !volume.connect(1, output, 0)) throw new Error('not connected');
    } else {
        const grey = add('coordinates/CompsToVec');
        for (let i = 0; i < 3; ++i) volume.connect(0, grey, i);
        grey.connect(0, output, 0);
    }
    vik.app.compiler.compile(true, true);
}, { properties, density, color });

test('Volume adds what there is along the ray', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    await editor.open('empty_graph.json');
    const getAlpha = async () => {
        await editor.expectCompiled();
        const value = (await editor.previewColor(4))[0] / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    };
    // the ray of the middle goes through 1 unit in both meshes, so with the same density everywhere it is exactly 1 - exp(-density)
    for (const Shape of ['Sphere', 'Box']) for (const [Steps, Density] of [[4, 1], [48, 1], [48, 0.3]]) {
        await showVolume(page, { Shape, Steps, Density });
        expect(Math.abs(await getAlpha() - (1 - Math.exp(-Density))), `${Shape} ${Steps} ${Density}`).toBeLessThan(0.01);
    }
    // its density is the one of each step and not the one of the surface: length(position) is 0.5 there, and 0.25 on average inside
    await showVolume(page, { Shape: 'Sphere', Steps: 64, Density: 4 }, [['coordinates/VertexPositionLocal'], ['math/Length']]);
    expect(Math.abs(await getAlpha() - (1 - Math.exp(-1)))).toBeLessThan(0.02);
});

test('the color of Volume is the one of its steps, with light from a side', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    await editor.open('empty_graph.json');
    const getColor = async (properties) => {
        await showVolume(page, { Density: 6, Shadow_color: '#000000', ...properties }, undefined, '#c08040');
        await editor.expectCompiled();
        return editor.previewColor(4);
    };
    (await getColor({ Light_steps: 0 })).forEach((value, i) => expect(Math.abs(value - [0xc0, 0x80, 0x40][i])).toBeLessThan(3));
    const from = (x, y, z) => ({ Light_steps: 4, Light_x: x, Light_y: y, Light_z: z });
    // it is the same density everywhere, and also outside of the mesh: with a light everything has the same shadow
    const [front, back] = [await getColor(from(0, 0, 1)), await getColor(from(0, 0, -1))];
    expect(Math.abs(front[0] - back[0])).toBeLessThan(3);
    expect(front[0]).toBeLessThan(0xc0 - 20);
    // denser to the front, so the light of the back arrives to what is seen through more of it
    const density = [['coordinates/VertexPositionLocal'], ['math/Length'], ['math/Remap', { from_min: 0.5, from_max: 0, to_min: 0, to_max: 2 }]];
    const shine = async (light) => {
        await showVolume(page, { Density: 20, Shadow_color: '#000000', ...light }, density, '#ffffff');
        await editor.expectCompiled();
        return (await editor.previewColor(4))[0];
    };
    expect(await shine(from(0, 0, 1))).toBeGreaterThan(await shine(from(0, 0, -1)) + 30);
});

// fractalNoise with one octave, calculated here
function getNoise(x, y, z) {
    const part = (value) => value - Math.floor(value);
    const gradient = (...cell) => {
        const p = cell.map((value, i) => part(value * [0.1031, 0.1030, 0.0973][i]));
        const sum = p[0] * (p[1] + 33.33) + p[1] * (p[0] + 33.33) + p[2] * (p[2] + 33.33);
        const [a, b, c] = p.map((value) => value + sum);
        return [part((a + b) * c) * 2 - 1, part((a + a) * b) * 2 - 1, part((b + a) * a) * 2 - 1];
    };
    const soft = (value) => value ** 3 * (value * (value * 6 - 15) + 10);
    const point = [x, y, z];
    let sum = 0;
    for (let corner = 0; corner < 8; ++corner) {
        const side = [corner & 1, (corner >> 1) & 1, corner >> 2];
        const direction = gradient(...point.map((value, i) => Math.floor(value) + side[i]));
        const offset = point.map((value, i) => part(value) - side[i]);
        sum += direction.reduce((total, value, i) => total + value * offset[i], 0) * side.reduce((total, is_next, i) => total * (is_next ? soft(part(point[i])) : 1 - soft(part(point[i]))), 1);
    }
    return 0.5 + 0.9 * sum;
}

test('the noise of a Volume is the one of the surfaces', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    await editor.open('empty_graph.json');
    for (const Scale of [3, 5, 9]) {
        // away from 0: the pattern repeats, so it is only the same between 0 and 16
        await showVolume(page, { Steps: 128, Density: 1.5 }, [['coordinates/VertexPositionLocal'], ['math/Add'], ['procedural/Noise', { Scale, Octaves: 1 }]]);
        await page.evaluate(() => {
            const move = LiteGraph.createNode('constants/ConstVec3');
            Object.assign(move.properties, { v1: 0.63, v2: 0.71, v3: 0.8 });
            testGraph.add(move);
            move.connect(0, testGraph.findNodesByType('math/Add')[0], 1);
            vik.app.compiler.compile(true, true);
        });
        await editor.expectCompiled();
        let sum = 0;
        for (let i = 0; i < 200; ++i) sum += getNoise(0.63 * Scale, 0.71 * Scale, (0.8 + 0.5 - (i + 0.5) / 200) * Scale) / 200;
        const value = (await editor.previewColor(4))[0] / 255;
        expect(Math.abs(((value + 0.055) / 1.055) ** 2.4 - (1 - Math.exp(-1.5 * sum))), String(Scale)).toBeLessThan(0.015);
    }
});

test('an exported Volume makes its own pattern', async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes');
    await editor.open('nebula.json');
    const { content } = await exportShader(page, { postprocess: false }); // only the material
    const colors = await page.evaluate(async (content) => {
        const THREE = await import('three/webgpu');
        const { createMaterial } = await import(URL.createObjectURL(new Blob([content], { type: 'text/javascript' })));
        const renderer = new THREE.WebGPURenderer({ forceWebGL: true });
        await renderer.init();
        renderer.setSize(64, 64, false);
        const scene = new THREE.Scene();
        scene.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 64, 64), createMaterial()));
        const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 10);
        camera.position.z = 1.4;
        renderer.render(scene, camera);
        const copy = document.createElement('canvas');
        copy.width = copy.height = 64;
        const context = copy.getContext('2d');
        context.drawImage(renderer.domElement, 0, 0);
        const read = (x, y) => [...context.getImageData(x, y, 1, 1).data].slice(0, 3);
        const colors = [read(32, 32), read(1, 1)];
        renderer.dispose();
        return colors;
    }, content);
    expect(Math.max(...colors[0])).toBeGreaterThan(80);
    expect(Math.max(...colors[1])).toBeLessThan(10);
});

test('each cell of a solid Voronoi has its number', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        const add = (type) => { const node = LiteGraph.createNode(type); testGraph.add(node); return node; };
        const [position, voronoi, grey] = ['coordinates/VertexPositionLocal', 'procedural/Voronoi', 'coordinates/CompsToVec'].map(add);
        position.connect(0, voronoi, 0);
        for (let i = 0; i < 3; ++i) voronoi.connect(2, grey, i);
        grey.connect(0, testGraph.findNodesByType('core/Output')[0], 2);
        vik.app.compiler.compile(true, true);
    });
    await editor.expectCompiled();
    // Direct3D gave 0 in all of them, so it is not enough that it compiles
    const colors = await page.evaluate(async () => {
        const canvas = await vik.app.capturePreview(128, true);
        const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
        const found = new Set();
        for (let i = 0; i < data.length; i += 4 * 7) found.add(data[i] >> 4);
        return found.size;
    });
    expect(colors).toBeGreaterThan(5);
});

test('InsidePosition is under the surface', async ({ editor, page, renderer }) => {
    test.skip(renderer === 'ez', 'it does not show the values of the nodes');
    await editor.open('empty_graph.json');
    await page.evaluate(() => {
        vik.app.preview.view.mesh = 'sphere';
        const add = (type, properties) => { const node = LiteGraph.createNode(type); Object.assign(node.properties, properties); testGraph.add(node); return node; };
        const inside = add('coordinates/InsidePosition', { Depth: 0.25, Refraction: 1 });
        const length = add('math/Length');
        const grey = add('coordinates/CompsToVec');
        inside.connect(0, length, 0);
        for (let i = 0; i < 3; ++i) length.connect(0, grey, i);
        grey.connect(0, testGraph.findNodesByType('core/Output')[0], 2);
    });
    const look = () => page.evaluate(async () => (await vik.agent.run('look_at_nodes', { nodes: [String(testGraph.findNodesByType('math/Length')[0].title)] })).result);
    await page.evaluate(() => { testGraph.findNodesByType('math/Length')[0].title = 'Distance'; vik.app.compiler.compile(true, true); });
    await editor.expectCompiled();
    const { values: [{ value }] } = await look();
    expect(Math.abs(value.min - 0.25), 'in the center it is half of the radius').toBeLessThan(0.02);
});

test('the mesh and the node of the cut stone have the same sides', async () => {
    const { createGeometry } = await import('../js/renderers/meshes/gem.js');
    const { getGemFacets } = await import('../libs/ez-node-shaderlib/src/targets/gem.js');
    const { table, facets } = getGemFacets();
    const sides = [[0, 1, 0, Number(table)]];
    for (const [cos, sin, width, height, distance] of facets.map((facet) => facet.map(Number))) {
        for (let i = 0; i < 8; ++i) {
            const [c, s] = [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)];
            sides.push([(cos * c - sin * s) * width, height, (cos * s + sin * c) * width, distance]);
        }
    }
    const { position, normal } = createGeometry().attributes;
    const found = new Set();
    for (let i = 0; i < position.count; ++i) {
        const [x, y, z] = [normal.getX(i), normal.getY(i), normal.getZ(i)];
        const distance = x * position.getX(i) + y * position.getY(i) + z * position.getZ(i);
        found.add(sides.findIndex((side) => Math.hypot(side[0] - x, side[1] - y, side[2] - z) < 1e-4 && Math.abs(side[3] - distance) < 1e-4));
    }
    expect([...found].sort((a, b) => a - b)).toEqual(sides.map((_, i) => i));
});

for (const [name, graph, none, value] of [['Refraction', 'deep_ice.json', 1, 1.31], ['Gravity', 'black_hole.json', 0, 0.07]]) test(`the ${name} of a Volume is also seen in the editor, where its value can be changed`, async ({ editor, page, renderer }) => {
    test.skip(renderer !== 'three-nodes', 'only node materials have Volume');
    await editor.open(graph);
    await page.evaluate(async () => { // without movement, to compare the images
        testGraph.findNodesByType('constants/Time').forEach((node) => testGraph.remove(node));
        vik.app.compiler.compile(true, true);
        await vik.app.settle();
    });
    const look = (value) => page.evaluate(async ([name, value]) => {
        testGraph.findNodesByType('procedural/Volume')[0].properties[name] = value;
        vik.app.compiler.compile(true, true);
        await vik.app.settle();
        const canvas = await vik.app.capturePreview(64, true);
        const copy = new OffscreenCanvas(64, 64).getContext('2d');
        copy.drawImage(canvas, 0, 0, 64, 64);
        return [...copy.getImageData(0, 0, 64, 64).data];
    }, [name, value]);
    const [straight, again, bent] = [await look(none), await look(none), await look(value)];
    const compare = (a, b) => a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length;
    expect(compare(straight, again)).toBeLessThan(0.5);
    expect(compare(straight, bent)).toBeGreaterThan(3);
});

test('the raw shader says that it has no Volume', async ({ editor, page, renderer }) => {
    test.skip(renderer === 'three-nodes');
    await editor.open('empty_graph.json');
    await showVolume(page, {});
    await expect.poll(() => page.evaluate(() => String(vik.app.compiler.material_error))).toContain('Volume only works in node materials');
    await page.evaluate(() => vik.app.compiler.ready);
    editor.errors.length = 0;
});
