// Makes the images and the mesh of the editor that are only mathematics, so they have no other author:
// perlin_noise.png, ocean_waves_normal1.jpg, ocean_waves_normal2.jpg, leaf.png and torus.obj.
//
//   node made-assets.mjs
//
// They are always the same ones. Saved graphs depend on how they look, so run it only to change them.

import fs from 'node:fs';
import { chromium } from '@playwright/test';

const assets = new URL('assets/', import.meta.url);

// ---- The torus, as tall as the other meshes

const count = 32; // in each of its two directions
const lines = ['# Made by made-assets.mjs'];
for (const [name, write] of Object.entries({
    v: (a, b) => [(0.375 + 0.125 * Math.cos(b)) * Math.cos(a), (0.375 + 0.125 * Math.cos(b)) * Math.sin(a), 0.125 * Math.sin(b)],
    vt: (a, b) => [a / (2 * Math.PI), b / (2 * Math.PI)],
    vn: (a, b) => [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)],
})) {
    for (let i = 0; i <= count; ++i) for (let j = 0; j <= count; ++j) lines.push(`${name} ${write(i / count * 2 * Math.PI, j / count * 2 * Math.PI).map((value) => value.toFixed(6)).join(' ')}`);
}
for (let i = 0; i < count; ++i) for (let j = 0; j < count; ++j) {
    const corner = (x, y) => { const id = (i + x) * (count + 1) + j + y + 1; return `${id}/${id}/${id}`; };
    lines.push(`f ${corner(0, 0)} ${corner(1, 0)} ${corner(1, 1)}`, `f ${corner(0, 0)} ${corner(1, 1)} ${corner(0, 1)}`);
}
fs.writeFileSync(new URL('meshes/torus.obj', assets), `${lines.join('\n')}\n`);

// ---- The images. They are drawn in a browser, that can write a .png and a .jpg

function drawAll() {
    // Always the same numbers, from 0 to 1
    function createRandom(seed) {
        return () => {
            seed = (seed + 0x6d2b79f5) | 0;
            let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
            return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
        };
    }

    // Noise of gradients that repeats each `columns` and `rows`
    function createNoise(seed, columns, rows) {
        const random = createRandom(seed);
        const gradients = Array.from({ length: columns * rows }, () => { const angle = random() * 2 * Math.PI; return [Math.cos(angle), Math.sin(angle)]; });
        const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
        return (u, v) => { // from 0 to 1
            const x = u * columns, y = v * rows;
            const x0 = Math.floor(x), y0 = Math.floor(y);
            const dot = (i, j) => { const [a, b] = gradients[((y0 + j) % rows) * columns + (x0 + i) % columns]; return a * (x - x0 - i) + b * (y - y0 - j); };
            const s = fade(x - x0), t = fade(y - y0);
            return (dot(0, 0) * (1 - s) + dot(1, 0) * s) * (1 - t) + (dot(0, 1) * (1 - s) + dot(1, 1) * s) * t;
        };
    }

    // The sum of some of them, each one smaller, from 0 to 1
    function createField(size, seed, columns, rows, octaves, shape = (value) => value) {
        const field = new Float32Array(size * size);
        for (let k = 0; k < octaves; ++k) {
            const noise = createNoise(seed + k, columns << k, rows << k);
            for (let y = 0; y < size; ++y) for (let x = 0; x < size; ++x) field[y * size + x] += shape(noise(x / size, y / size)) / 2 ** k;
        }
        const min = field.reduce((a, b) => Math.min(a, b)), max = field.reduce((a, b) => Math.max(a, b));
        return field.map((value) => (value - min) / (max - min));
    }

    function write(size, type, getColor) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const context = canvas.getContext('2d');
        const image = context.createImageData(size, size);
        for (let y = 0; y < size; ++y) for (let x = 0; x < size; ++x) image.data.set([...getColor(x, y), 255], (y * size + x) * 4);
        context.putImageData(image, 0, 0);
        return canvas.toDataURL(type, 0.9);
    }

    function writeNoise(size) {
        const field = createField(size, 7, 4, 4, 7);
        return write(size, 'image/png', (x, y) => { const value = Math.round(field[y * size + x] * 255); return [value, value, value]; });
    }

    // The normals of waves that are longer than tall, with sharp tops. Green is up, as in OpenGL
    function writeWaves(size, seed, columns, rows, height) {
        const field = createField(size, seed, columns, rows, 6, (value) => -Math.sqrt(value * value + 0.01));
        const at = (x, y) => field[((y + size) % size) * size + (x + size) % size];
        return write(size, 'image/jpeg', (x, y) => {
            const normal = [(at(x - 1, y) - at(x + 1, y)) * height, (at(x, y + 1) - at(x, y - 1)) * height, 1];
            const length = Math.hypot(...normal);
            return normal.map((value) => Math.round((value / length * 0.5 + 0.5) * 255));
        });
    }

    // A stem with seven leaflets
    function writeLeaf(size) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const context = canvas.getContext('2d');
        const random = createRandom(3);
        const stem = (t) => [size * (0.5 + 0.02 * Math.sin(t * 3)), size * (0.97 - 0.62 * t)]; // t goes from the base to the top

        function drawLeaflet([x, y], angle, length, width) {
            context.save();
            context.translate(x, y);
            context.rotate(angle); // it grows to -y
            const edge = (t) => width * Math.sin(Math.PI * t ** 0.8) ** 0.85 * (1 - 0.25 * t);
            const teeth = 13;
            const outline = new Path2D();
            outline.moveTo(0, 0);
            for (const side of [1, -1]) for (let i = 0; i <= teeth * 8; ++i) {
                const t = side === 1 ? i / (teeth * 8) : 1 - i / (teeth * 8);
                const tooth = (t * teeth) % 1;
                outline.lineTo(side * edge(t) * (0.93 + 0.1 * (1 - tooth)), -length * t);
            }
            outline.closePath();
            const color = context.createLinearGradient(-width, 0, width, 0);
            color.addColorStop(0, '#5f8f4c');
            color.addColorStop(0.49, '#7cab66');
            color.addColorStop(0.51, '#568544');
            color.addColorStop(1, '#6f9f5a');
            context.fillStyle = color;
            context.fill(outline);
            context.clip(outline);
            for (let i = 0; i < 900; ++i) { // small spots, so it is not flat
                context.fillStyle = random() < 0.5 ? 'rgba(30, 60, 20, 0.07)' : 'rgba(200, 230, 160, 0.07)';
                context.beginPath();
                context.arc((random() * 2 - 1) * width, -random() * length, 1 + random() * size * 0.008, 0, 2 * Math.PI);
                context.fill();
            }
            for (let i = 1; i < 10; ++i) for (const side of [1, -1]) { // the veins, each one with its shadow
                const start = -length * (i - 0.5) / 10;
                for (const [style, offset] of [['rgba(35, 65, 25, 0.45)', size * 0.003], ['rgba(190, 215, 155, 0.75)', 0]]) {
                    context.strokeStyle = style;
                    context.lineWidth = size * 0.0022;
                    context.beginPath();
                    context.moveTo(0, start + offset);
                    context.quadraticCurveTo(side * width * 0.6, start - length * 0.07 + offset, side * width, start - length * 0.2 + offset);
                    context.stroke();
                }
            }
            context.strokeStyle = '#c3d8a2';
            context.lineWidth = size * 0.005;
            context.beginPath();
            context.moveTo(0, 0);
            context.lineTo(0, -length * 0.97);
            context.stroke();
            context.restore();
        }

        context.lineCap = 'round';
        for (let i = 0; i < 40; ++i) {
            context.strokeStyle = '#7d9c5c';
            context.lineWidth = size * (0.012 - 0.006 * i / 40);
            context.beginPath();
            context.moveTo(...stem(i / 40));
            context.lineTo(...stem((i + 1) / 40));
            context.stroke();
        }
        [[0.28, 0.25, 0.085], [0.6, 0.3, 0.1], [0.92, 0.27, 0.095]].forEach(([t, length, width]) => {
            for (const side of [1, -1]) drawLeaflet(stem(t), side * (1.15 - t * 0.2), size * length, size * width);
        });
        drawLeaflet(stem(1), 0.03, size * 0.33, size * 0.125);
        return canvas.toDataURL('image/png');
    }

    return {
        'perlin_noise.png': writeNoise(512),
        'ocean_waves_normal1.jpg': writeWaves(1024, 20, 5, 8, 14),
        'ocean_waves_normal2.jpg': writeWaves(1024, 40, 9, 13, 11),
        'leaf.png': writeLeaf(640),
    };
}

const browser = await chromium.launch({ channel: 'chrome' });
try {
    const page = await browser.newPage();
    for (const [name, url] of Object.entries(await page.evaluate(drawAll))) fs.writeFileSync(new URL(`textures/texture/${name}`, assets), Buffer.from(url.split(',')[1], 'base64'));
} finally {
    await browser.close();
}
