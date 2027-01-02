// Makes the images of the Load menu, graphs/thumbs/*.webp, and the ones of the page of each sample in the gallery,
// graphs/thumbs/large/*.webp, with the editor itself.
//
//   npm run thumbnails                 all the graphs of graphs/catalog/list.json
//   npm run thumbnails -- lava ocean   only these ones
//
// Run it when an example is added or changes.

import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const sizes = { '': 256, 'large/': 512 };
const port = Number(process.env.PORT) || 4183; // not the one of the tests
const origin = `http://127.0.0.1:${port}`;
const graphs = new URL('graphs/', import.meta.url);
const thumbs = new URL('thumbs/', graphs);

const listed = JSON.parse(fs.readFileSync(new URL('catalog/list.json', graphs), 'utf8')).map(({ name }) => name.toLowerCase());
const asked = process.argv.slice(2).map((name) => name.toLowerCase());
const unknown = asked.filter((name) => !listed.includes(name));
if (unknown.length) {
    console.error(`thumbnails: not in graphs/catalog/list.json: ${unknown.join(', ')}`);
    process.exit(1);
}

async function waitForServer(server) {
    for (let i = 0; i < 50; ++i) {
        if (server.exitCode !== null) throw new Error(`the server could not start, is port ${port} in use?`);
        try {
            if ((await fetch(`${origin}/index.html`)).ok) return;
        } catch {}
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error('the server does not answer');
}

async function capture(browser, name) {
    const page = await browser.newPage({ viewport: { width: 2400, height: 1300 } }); // the preview is a part of the page
    try {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
            if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) errors.push(message.text());
        });
        page.on('response', (response) => {
            const { pathname } = new URL(response.url());
            if (response.status() >= 400 && pathname !== '/favicon.ico') errors.push(`${response.status()}: ${pathname}`);
        });
        await page.route((url) => url.hostname !== '127.0.0.1', (route) => route.abort());
        // WebGL, so the images do not depend on the browser having WebGPU
        await page.goto(`${origin}/?renderer=three-nodes&backend=webgl&graph=${name}.json`);
        await page.waitForFunction(() => document.querySelector('#material_code'));
        await page.evaluate(() => vik.app.settle()); // the big graphs need more time to compile
        await page.evaluate(() => { vik.app.preview.view.show_grid = vik.app.preview.view.show_skybox = false; });
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1000); // the textures are given to the material, and the animated ones start to move
        const { images, error } = await page.evaluate((sizes) => new Promise((resolve) => requestAnimationFrame(() => {
            vik.app.preview.render(); // it can only be read just after it is drawn
            const source = document.getElementById('preview_canvas');
            const side = Math.min(source.width, source.height);
            const images = Object.entries(sizes).map(([folder, size]) => {
                const copy = document.createElement('canvas');
                copy.width = copy.height = size;
                const context = copy.getContext('2d');
                context.imageSmoothingQuality = 'high';
                context.drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, size, size);
                return [folder, copy.toDataURL('image/webp', 0.8)];
            });
            resolve({ images, error: side < Math.max(...Object.values(sizes)) ? `the preview has only ${side} pixels` : vik.app.compiler.material_error });
        })), sizes);
        if (error) errors.push(error);
        if (errors.length) throw new Error(`${name}: ${errors.join('\n')}`);
        for (const [folder, image] of images) fs.writeFileSync(new URL(`${folder}${name}.webp`, thumbs), Buffer.from(image.split(',')[1], 'base64'));
        console.log(`written     graphs/thumbs/${name}.webp and the large one`);
    } finally {
        await page.close();
    }
}

const server = spawn(process.execPath, [fileURLToPath(new URL('tests/server.mjs', import.meta.url))], {
    env: { ...process.env, PORT: String(port) }, stdio: 'inherit',
});
let browser;
try {
    await waitForServer(server);
    browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
    fs.mkdirSync(new URL('large/', thumbs), { recursive: true });
    const pending = asked.length ? asked : listed;
    await Promise.all(Array.from({ length: 4 }, async () => { // some at the same time, as in the tests
        while (pending.length) await capture(browser, pending.shift());
    }));
} catch (error) {
    console.error(`thumbnails: ${error.message}`);
    process.exitCode = 1;
} finally {
    await browser?.close();
    server.kill();
}
