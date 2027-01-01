// What the nodes calculate, read from their previews: it has to be the same in every target.
import { test, expect, inParts } from './editor.mjs';

// [name, type, inputs, properties, result]. An input is the value of a constant node, and the result is red, green and blue
const values = [
    ['ceil', 'math/Ceil', [[0.2, 0, 0.7]], {}, [1, 0, 1]],
    ['round', 'math/Round', [[0.4, 0.6, 1.2]], {}, [0, 1, 1]],
    ['sign', 'math/Sign', [[0.3, 0, -2]], {}, [1, 0, 0]],
    ['sqrt', 'math/Sqrt', [[0.25, 1, 0.09]], {}, [0.5, 1, 0.3]],
    ['log', 'math/Log', [[1.6487, 1, 2.7183]], {}, [0.5, 0, 1]],
    ['tan', 'math/Tan', [[0.4636, 0, 0.7854]], {}, [0.5, 0, 1]],
    ['atan2', 'math/Atan2', [0.5, 1], {}, [0.4636, 0.4636, 0.4636]],
    ['atan2 behind', 'math/Atan2', [0.5, -3.5], {}, [1, 1, 1]], // atan(y / x) is negative
    ['cross', 'math/Cross', [[1, 0, 0], [0, 1, 0]], {}, [0, 0, 1]],
    ['grey', 'color/Desaturate', [[1, 0, 0]], {}, [0.2126, 0.2126, 0.2126]],
    ['half grey', 'color/Desaturate', [[1, 0, 0], 0.5], {}, [0.6063, 0.1063, 0.1063]],
    ['posterize', 'color/Posterize', [[0.4, 1, 0.1]], { steps: 3 }, [0.5, 1, 0]],
    ['hsl', 'color/RGBToHSL', [[0.2, 0.6, 0.4]], {}, [0.4167, 0.5, 0.4]],
    ['hsl of red', 'color/RGBToHSL', [[1, 0.5, 0.5]], {}, [0, 1, 0.75]],
    ['hsl of white', 'color/RGBToHSL', [[1, 1, 1]], {}, [0, 0, 1]],
    ['rgb', 'color/HSLToRGB', [[0.4167, 0.5, 0.4]], {}, [0.2, 0.6, 0.4]],
    ['rgb after a turn', 'color/HSLToRGB', [[1.4167, 0.5, 0.4]], {}, [0.2, 0.6, 0.4]],
    ['rotate', 'coordinates/RotateUV', [[1, 0.5]], { angle: 90 }, [0.5, 0, 0]],
    ['rotate with an input', 'coordinates/RotateUV', [[1, 0.5], -90], { angle: 0 }, [0.5, 1, 0]],
    ['rotate around a corner', 'coordinates/RotateUV', [[0, 0.5]], { angle: 90, center_x: 0, center_y: 0 }, [0.5, 0, 0]],
    // in the middle of a brick, in a joint, and in the joint of the next row, that is moved
    ...[[[0.125, 0.0625], 1], [[0, 0.0625], 0], [[0.125, 0.1875], 0], [[0, 0.1875], 1]].map(([uv, result]) => [`bricks in ${uv}`, 'procedural/Bricks', [uv], {}, [result, result, result]]),
    ...[[[0.05, 0.05], 1], [[0.15, 0.05], 0], [[0.15, 0.15], 1], [[-0.05, 0.05], 0]].map(([uv, result]) => [`checker in ${uv}`, 'procedural/Checker', [uv], {}, [result, result, result]]),
    ...[[[0.0625, 0.0625], 1], [[0.01, 0.01], 0]].map(([uv, result]) => [`dots in ${uv}`, 'procedural/Dots', [uv], {}, [result, result, result]]),
    ...[[[0.0625, 0.10825], 1], [[0, 0.10825], 0], [[0.125, 0.2165], 1]].map(([uv, result]) => [`hexagons in ${uv}`, 'procedural/Hexagons', [uv], {}, [result, result, result]]),
    ...[['Circle', [0.8, 0.5], 1], ['Circle', [0.8, 0.8], 0], ['Box', [0.75, 0.5], 1], ['Box', [0.5, 0.75], 0], ['Ring', [0.5, 0.5], 0], ['Ring', [0.85, 0.5], 1],
        ['Polygon', [0.5, 0.82], 1], ['Polygon', [0.5, 0.2], 0]].map(([shape, uv, result]) => [`${shape} in ${uv}`, 'procedural/Shape', [uv], { shape, sides: 3 }, [result, result, result]]),
    ['twirl', 'coordinates/Twirl', [[1, 0.5]], { angle: 180 }, [0.5, 0, 0]],
];

function getColor(page, id, x = 0.5, y = 0.5) {
    return page.evaluate(([id, x, y]) => {
        const image = vik.app.previews.getImage(testGraph.getNodeById(id));
        return image && [...image.getContext('2d').getImageData(image.width * x, image.height * y, 1, 1).data].slice(0, 3);
    }, [id, x, y]);
}

const isNear = (color, expected, margin = 4) => !!color && color.every((value, i) => Math.abs(value - expected[i]) <= margin);
// the node materials calculate with linear colors, and the image has the ones of the screen
const toScreen = (renderer, value) => 255 * (renderer === 'three' ? value : value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055);

test.describe('in the previews', () => {
    test.beforeEach(({ renderer }) => test.skip(renderer === 'ez', 'it has no previews'));

    test('the nodes give the right values', async ({ editor, page, renderer }) => {
        await editor.open('empty_graph.json');
        const ids = await page.evaluate((values) => {
            testGraph.clear();
            const add = (type, properties, pos) => {
                const node = LiteGraph.createNode(type);
                Object.assign(node.properties, properties);
                node.pos = pos;
                testGraph.add(node);
                return node;
            };
            add('core/Output', {}, [-400, 0]);
            const ids = values.map(([, type, inputs, properties], i) => {
                const pos = [200 * (i % 7), 420 * Math.floor(i / 7)];
                const node = add(type, properties, pos);
                inputs.forEach((value, slot) => {
                    const source = add(typeof value === 'number' ? 'constants/Number' : `constants/ConstVec${value.length}`, {}, [pos[0], pos[1] - 180 + 90 * slot]);
                    if (typeof value === 'number') source.properties.value = value;
                    else value.forEach((number, channel) => { source.properties[`v${channel + 1}`] = number; });
                    source.connect(0, node, slot);
                    if (node.inputs[slot].link == null) throw new Error(`${type} refuses the input ${slot}`);
                });
                return node.id;
            });
            vik.app.compiler.compile(true, true);
            vik.app.graph_view.zoomToFit();
            return ids;
        }, values);
        for (const [i, [name, , , , result]] of values.entries()) {
            const expected = result.map((value) => Math.round(toScreen(renderer, value)));
            await expect.poll(async () => {
                const color = await getColor(page, ids[i]);
                return isNear(color, expected) ? 'right' : String(color);
            }, { message: `${name}: ${expected}` }).toBe('right');
        }
    });

    test('the position in the screen, the front and the normals', async ({ editor, page, renderer }) => {
        await editor.open('empty_graph.json');
        const ids = await page.evaluate(() => {
            const add = (type, x) => {
                const node = LiteGraph.createNode(type);
                node.pos = [x, 300];
                testGraph.add(node);
                return node;
            };
            const screen = add('coordinates/ScreenPosition', 0), front = add('coordinates/FrontFacing', 200), copy = add('math/Mul', 400);
            copy.properties.B = 1;
            front.connect(0, copy, 0);
            const normal = add('coordinates/PixelNormalWS', 600), blend = add('math/NormalBlend', 800);
            normal.connect(0, blend, 0); // the other ones are also the normal of the mesh, so nothing changes
            vik.app.compiler.compile(true, true);
            vik.app.graph_view.zoomToFit();
            return { screen: screen.id, front: copy.id, normal: normal.id, blend: blend.id };
        });
        const expectColor = (id, x, y, getExpected) => expect.poll(async () => {
            const expected = await getExpected();
            const color = await getColor(page, id, x, y);
            return !!expected && isNear(color, expected, 6) ? 'right' : `${color} and not ${expected}`;
        }).toBe('right');
        const screenColor = (x, y) => () => [toScreen(renderer, x), toScreen(renderer, y), 0];
        await expectColor(ids.screen, 0.5, 0.5, screenColor(0.5, 0.5));
        await expectColor(ids.screen, 0.25, 0.25, screenColor(0.25, 0.75)); // y goes up
        await expectColor(ids.front, 0.5, 0.5, () => [255, 255, 255]);
        await expectColor(ids.blend, 0.6, 0.3, () => getColor(page, ids.normal, 0.6, 0.3));
    });

    test('Triplanar reads the image of its name', async ({ editor, page }) => {
        await editor.open('lava_rock.json');
        const ids = await page.evaluate(() => {
            const name = testGraph._nodes.map((node) => node.properties?.name).find(Boolean)
                || [...document.querySelectorAll('#textures img')].map((image) => image.alt)[0];
            const texture = LiteGraph.createNode('texture/TextureSample'), uv = LiteGraph.createNode('constants/ConstVec2');
            const copy = LiteGraph.createNode('math/Mul'), other = LiteGraph.createNode('math/Mul'), triplanar = LiteGraph.createNode('texture/Triplanar');
            [texture, uv, copy, other, triplanar].forEach((node, i) => {
                node.pos = [200 * i, -400];
                testGraph.add(node);
            });
            copy.properties.B = other.properties.B = 1;
            texture.properties.name = triplanar.properties.name = name || 'missing';
            texture.properties.color_space = triplanar.properties.color_space = 'Color';
            triplanar.properties.scale = 0; // the three projections read the same point
            uv.connect(0, texture, 0);
            texture.connect(1, copy, 0);
            triplanar.connect(1, other, 0);
            vik.app.compiler.compile(true, true);
            vik.app.showNode?.(other);
            return [copy.id, other.id];
        });
        await expect.poll(async () => {
            const [texture, triplanar] = [await getColor(page, ids[0]), await getColor(page, ids[1])];
            return isNear(triplanar, texture || [-99, -99, -99]) ? 'right' : `${triplanar} and not ${texture}`;
        }).toBe('right');
    });
});

// [type, its output, properties]
const new_nodes = [['coordinates/ScreenPosition', 0], ['coordinates/FrontFacing', 0], ['math/NormalBlend', 0], ['coordinates/RotateUV', 0], ['coordinates/Twirl', 0],
    ['procedural/Bricks', 0], ['procedural/Bricks', 1], ['procedural/Checker', 0], ['procedural/Dots', 0], ['procedural/Hexagons', 0], ['procedural/Hexagons', 2],
    ...['Circle', 'Box', 'Ring', 'Polygon'].map((shape) => ['procedural/Shape', 1, { shape }]), ...['Ridged', 'Turbulence'].map((Type) => ['procedural/Noise', 0, { Type }]),
    ...['Object', 'World'].flatMap((space) => ['Color', 'Normal map'].map((texture_type) => ['texture/Triplanar', 1, { space, texture_type }]))];

for (const [part, nodes] of inParts(new_nodes, 6)) {
    test(`the new nodes compile in both shaders, and with the nodes that read the next pixel, part ${part}`, async ({ editor, page }) => {
        await editor.open('empty_graph.json');
        for (const [type, slot, properties] of nodes) {
            for (const use of ['fragment', 'vertex', 'next pixel', 'normal']) {
                const error = await page.evaluate(async ({ type, slot, properties, use }) => {
                    testGraph.clear();
                    const [output, node, split, bump] = ['core/Output', type, 'coordinates/VecToComps', 'procedural/HeightToNormal'].map((type) => {
                        const node = LiteGraph.createNode(type);
                        testGraph.add(node);
                        return node;
                    });
                    Object.assign(node.properties, properties);
                    const is_float = node.outputs[slot].type === 'float', is_vec2 = node.outputs[slot].type === 'vec2';
                    if (use === 'normal') {
                        if (is_float || is_vec2) return null;
                        node.connect(slot, output, 1);
                    } else {
                        if (!is_float) node.connect(slot, split, 0);
                        const [from, output_slot] = is_float ? [node, slot] : [split, 0];
                        if (use === 'next pixel') {
                            from.connect(output_slot, bump, 0);
                            bump.connect(0, output, 1);
                        } else {
                            from.connect(output_slot, output, use === 'vertex' ? 8 : 5);
                        }
                    }
                    vik.app.compiler.compile(true, true);
                    await vik.app.compiler.ready;
                    if (testGraph.shader_output.material_code) await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))); // it is built when it is drawn
                    return vik.app.compiler.material_error;
                }, { type, slot, properties, use });
                expect(error, `${type} ${JSON.stringify(properties || {})}, ${use}`).toBe(null);
                await editor.expectCompiled();
            }
        }
    });
}
