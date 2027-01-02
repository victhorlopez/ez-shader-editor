// The documentation, docs-html/, that is made by docs-pages.mjs.
import fs from 'node:fs';
import { GUIDES } from '../docs-pages.mjs';
import { test, expect } from './editor.mjs';

const root = new URL('../', import.meta.url);
const folder = new URL('docs-html/', root);
const names = fs.readdirSync(folder, { recursive: true }).map((name) => name.replaceAll('\\', '/')).filter((name) => name.endsWith('.html'));
const pages = Object.fromEntries(names.map((name) => [name, fs.readFileSync(new URL(name, folder), 'utf8')]));
const getIds = (html) => [...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);

// The file of an address of the site, as in tests/server.mjs
function getFile(pathname) {
    const file = pathname.replace(/\/$/, '/index.html');
    return file.startsWith('/docs/') ? `docs-html/${file.slice(6)}` : file.startsWith('/editor/') ? file.slice(8) : null;
}

test('every node of the palettes has its page, and Node Details opens it', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const types = await page.evaluate(() => Object.entries(LiteGraph.registered_node_types).filter(([, { help }]) => help).map(([type]) => type));
    expect(types.length).toBeGreaterThan(100);
    expect(types.filter((type) => !pages[`nodes/${type.split('/')[1].toLowerCase()}.html`])).toEqual([]);
    expect(names).toHaveLength(types.length + GUIDES.length + 2);
    await page.evaluate(() => vik.app.inspector.select(vik.app.graph.findNodesByType('core/Output')[0]));
    const address = await page.locator('#node_help a').evaluate(({ href }) => href);
    expect((await page.request.get(address)).ok()).toBe(true);
    await page.locator('#main_menu').click();
    expect((await page.request.get(await page.locator('#docs').evaluate(({ href }) => href))).ok()).toBe(true);
});

test('no link of the documentation is broken', () => {
    const problems = [];
    for (const [name, html] of Object.entries(pages)) {
        const ids = getIds(html);
        if (new Set(ids).size !== ids.length) problems.push(`${name} repeats an id`);
        if (/<a [^>]*>(?:(?!<\/a>).)*<a /s.test(html)) problems.push(`${name} has a link inside another one`);
        if (/undefined|\[object|NaN/.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) problems.push(`${name} has a value that is not a text`);
        for (const [, address] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
            const url = new URL(address.replaceAll('&amp;', '&'), `https://nodeshaders.com/docs/${name}`);
            if (url.origin !== 'https://nodeshaders.com' || url.pathname === '/') continue; // the gallery is not here
            const file = getFile(url.pathname);
            const graph = url.searchParams.get('graph');
            if (!file || !fs.existsSync(new URL(file, root))) problems.push(`${name}: ${address}`);
            else if (graph && !fs.existsSync(new URL(`graphs/${graph}`, root))) problems.push(`${name}: ${address}`);
            else if (url.hash.length > 1 && file.startsWith('docs-html/') && !getIds(pages[file.slice(10)]).includes(url.hash.slice(1))) problems.push(`${name}: ${address}`);
        }
    }
    expect(problems).toEqual([]);
});

test('a page has what the node has, and the examples that use it', () => {
    const noise = pages['nodes/noise.html'];
    for (const text of ['Octaves', '1 to 6', 'Turbulence', 'vec2 or vec3', 'materials and post-processes', '/editor/?graph=']) expect(noise).toContain(text);
    expect(pages['nodes/waves.html']).toContain('?graph=ocean.json');
    expect(pages['nodes/bloom.html']).toContain('Works in <b>post-processes</b>');
    const sitemap = fs.readFileSync(new URL('sitemap.xml', folder), 'utf8');
    expect(sitemap.match(/<loc>/g)).toHaveLength(names.length);
});

test('the first material of Getting started works', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const { result } = await page.evaluate(() => vik.agent.run('edit_graph', { changes: [
        { do: 'add', name: 'Pattern', type: 'procedural/Noise' },
        { do: 'add', name: 'Colors', type: 'procedural/Gradient', inputs: { position: 'Pattern.result' } },
        { do: 'connect', from: 'Colors.color', to: 'Output.albedo' },
        { do: 'connect', from: 'Pattern.result', to: 'Output.roughness' },
    ] }));
    expect(result.error).toBeUndefined();
    await page.evaluate(() => vik.app.settle());
    expect(await page.evaluate(() => vik.app.compiler.material_error)).toBeFalsy();
});

test('the search finds nodes and guides', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL });
    await page.goto('/docs/');
    const results = page.locator('#results a');
    await page.getByRole('searchbox').fill('noise');
    await expect(results.first()).toHaveAttribute('href', '/docs/nodes/noise.html');
    await page.getByRole('searchbox').fill('react three fiber');
    await expect(page.locator('#results a[href^="/docs/exporting.html"]').first()).toBeVisible();
    await page.getByRole('searchbox').fill('zzzz');
    await expect(page.locator('#results')).toHaveText('Nothing was found');
    await page.getByRole('searchbox').fill('smoothstep');
    await expect(results.first()).toContainText('SmoothStep');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('SmoothStep');
    await page.close();
});

test('the documentation fits in a phone, and its menu opens', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL, viewport: { width: 360, height: 740 } });
    for (const address of ['/docs/', '/docs/nodes/', '/docs/nodes/output.html', '/docs/nodes/gradient.html', ...GUIDES.map(({ name }) => `/docs/${name}.html`)]) {
        await page.goto(address);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), address).toBeLessThanOrEqual(360);
    }
    await expect(page.locator('#menu')).toBeHidden();
    await page.getByRole('link', { name: 'Menu', exact: true }).click();
    await page.locator('#menu').getByRole('link', { name: 'All the nodes' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nodes');
    await expect(page.locator('#menu')).toBeHidden();
    await page.close();
});
