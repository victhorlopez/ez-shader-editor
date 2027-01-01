// materials.html and the list of README.md, that are made from the catalog.
import fs from 'node:fs';
import { readCatalog } from '../catalog.mjs';
import { writeReadme } from '../materials-page.mjs';
import { test, expect } from './editor.mjs';

const root = new URL('../', import.meta.url);
const catalog = readCatalog();
const files = catalog.map(({ name }) => `${name.toLowerCase()}.json`).sort();
const exists = (file) => fs.existsSync(new URL(file, root));

test('README.md has every example, and its links and images exist', () => {
    const readme = fs.readFileSync(new URL('README.md', root), 'utf8').replaceAll('\r\n', '\n');
    expect(readme, 'run npm run build').toBe(writeReadme(readme, catalog));
    expect([...new Set([...readme.matchAll(/\?graph=([\w.]+)/g)].map(([, file]) => file))].sort()).toEqual(files);
    const local = [...readme.matchAll(/\]\(([^)#]+)\)|src="([^"]+)"/g)].map(([, link, image]) => link || image).filter((link) => !/^https?:/.test(link));
    expect(local.length).toBeGreaterThan(catalog.length);
    expect(local.filter((file) => !exists(file))).toEqual([]);
});

test('materials.html has every example without JavaScript, and its links and images exist', async ({ request }) => {
    const response = await request.get('/materials.html');
    expect(response.ok()).toBe(true);
    const html = await response.text();
    expect([...new Set([...html.matchAll(/href="\.\/\?graph=([\w.]+)"/g)].map(([, file]) => file))].sort()).toEqual(files);
    for (const { name, description } of catalog) {
        expect(exists(`graphs/${name.toLowerCase()}.json`), name).toBe(true);
        expect(html).toContain(description);
    }
    const images = [...html.matchAll(/<img src="([^"]+)"/g)].map(([, file]) => file);
    expect(images).toHaveLength(catalog.length);
    expect(images.filter((file) => !exists(file))).toEqual([]);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size, 'the ids are not repeated').toBe(ids.length);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) expect(ids).toContain(id);
    const list = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    expect(list.itemListElement).toHaveLength(catalog.length);
    for (const { url } of list.itemListElement) expect(ids).toContain(new URL(url).hash.slice(1));
    expect(html).toContain('<link rel="canonical" href="https://victhorlopez.github.io/editor/materials.html"/>');
});
