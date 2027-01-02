// Publishing in the gallery and opening what others published. The backend is not there: these tests answer as it does, see ez-backend.
import fs from 'node:fs';
import { test, expect } from './editor.mjs';

const backend = 'http://127.0.0.1:54321';
const id = '11111111-1111-4111-8111-111111111111';
const new_id = '22222222-2222-4222-8222-222222222222';
const me = { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', username: 'tester', is_moderator: false };
const gold = JSON.parse(fs.readFileSync(new URL('../graphs/gold.json', import.meta.url), 'utf8'));
const card = {
    id, title: 'Old gold', description: 'From a ship', category: 'Metal', tags: ['gold'], license: 'MIT', image: null, author_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', author: 'ana',
    parent_id: null, version: 1, like_count: 0, view_count: 0, published_at: '2027-01-01T00:00:00Z', updated_at: '2027-01-01T00:00:00Z',
};

// Answers with `answers`, by the name of the function. An answer is the data, or {status, message}. Returns what was asked: [{name, body}]
async function useBackend(page, answers, { is_signed = true } = {}) {
    const calls = [];
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    await page.route(`${backend}/**`, async (route) => {
        const request = route.request();
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        const { pathname } = new URL(request.url());
        const is_file = pathname.startsWith('/storage/');
        const name = is_file ? 'upload' : pathname.split('/').pop();
        calls.push({ name, body: is_file ? { path: pathname, size: request.postDataBuffer().length, text: request.postDataBuffer().toString('latin1') } : request.postDataJSON() });
        const answer = { get_me: me, count_view: null, finish_image: null, upload: { Key: 'x' }, ...answers }[name];
        const { status = 200 } = answer || {};
        return route.fulfill({ status, headers, json: answer === undefined ? null : answer });
    });
    await page.addInitScript(([is_signed, user]) => {
        localStorage.setItem('ez-gallery.local', 'on');
        const now = Math.floor(Date.now() / 1000);
        if (is_signed) localStorage.setItem('ez-gallery.session', JSON.stringify({ access_token: 'a.b.c', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, user }));
    }, [is_signed, { id: me.id, aud: 'authenticated', email: 'tester@example.com' }]);
    return calls;
}

const dialog = (page) => page.getByRole('dialog', { name: 'Publish in the Gallery' });
const asked = (calls, name) => calls.filter((call) => call.name === name).map(({ body }) => body);
const getNames = (calls) => calls.map(({ name }) => name).filter((name) => !['get_me', 'get_card'].includes(name));

async function fill(page, { title = 'My gold' } = {}) {
    await dialog(page).getByLabel('Title').fill(title);
    await dialog(page).getByLabel('Category').selectOption('Metal');
    await dialog(page).getByLabel('Tags').fill('gold, old ,');
    await dialog(page).getByRole('checkbox').check();
}
const send = (page) => dialog(page).getByRole('button', { name: 'Publish' }).click();

test('without a gallery there is no button, and its links say it', async ({ editor, page }) => {
    await editor.open('gold.json');
    await expect(page.locator('#export_code')).toBeVisible();
    await expect(page.locator('#publish')).toHaveCount(0);
});

test('a graph is published with its image, and then it can have another version', async ({ editor, page }) => {
    const calls = await useBackend(page, { publish_creation: { id: new_id, image_path: `${me.id}/x.jpg` }, update_creation: { id: new_id, image_path: `${me.id}/y.jpg` },
        get_card: { ...card, id: new_id, title: 'My gold', author_id: me.id, author: me.username, license: 'CC-BY-4.0' } });
    await editor.open('gold.json');
    const before = await page.evaluate(() => { const { width, height } = vik.app.preview.renderer.canvas; return [width, height]; });
    await page.locator('#publish').click();
    await expect(dialog(page).getByLabel(/^License/)).toHaveValue('CC-BY-4.0');
    expect(await page.evaluate(() => { const { width, height } = vik.app.preview.renderer.canvas; return [width, height]; })).toEqual(before);
    await fill(page);
    await send(page);
    await expect(page.locator('#published')).toContainText('“My gold” is in the gallery');
    expect(getNames(calls)).toEqual(['publish_creation', 'upload', 'finish_image']);
    const [{ graph, ...sent }] = asked(calls, 'publish_creation');
    expect(sent).toEqual({ title: 'My gold', description: '', category: 'Metal', tags: ['gold', 'old'], license: 'CC-BY-4.0' });
    expect(graph.nodes.length).toBe(gold.nodes.length);
    expect(JSON.stringify(graph)).not.toMatch(/"texture_url":"[^"]/);
    const [image] = asked(calls, 'upload');
    expect(image.path).toMatch(/\/previews\/.+\/x\.jpg$/);
    expect(image.text).toContain('WEBP');
    expect(image.size).toBeGreaterThan(1000);
    const size = await page.evaluate(async (text) => { const image = await createImageBitmap(new Blob([Uint8Array.from(text, (char) => char.charCodeAt(0))])); return [image.width, image.height]; }, image.text.slice(image.text.indexOf('RIFF')));
    expect(size).toEqual([512, 512]);
    expect(image.size).toBeLessThan(101000);

    await page.locator('#publish').click();
    await expect(dialog(page).getByLabel('A new version of')).toBeChecked();
    await expect(dialog(page).getByLabel(/^License/)).toBeDisabled();
    await fill(page, { title: 'My old gold' });
    await send(page);
    await expect(page.locator('#published')).toContainText('My old gold');
    expect(asked(calls, 'update_creation')[0]).toMatchObject({ id: new_id, title: 'My old gold' });
    expect(asked(calls, 'publish_creation').length).toBe(1);
});

test('what the backend refuses is said, and nothing that was written is lost', async ({ editor, page }) => {
    const answers = { publish_creation: { status: 429, message: 'limit', details: new Date(Date.now() + 3 * 3600000).toISOString() } };
    await useBackend(page, answers);
    await editor.open('gold.json');
    await page.locator('#publish').click();
    await fill(page);
    await send(page);
    await expect(dialog(page).getByRole('alert')).toContainText('You can do it again in 3 hours');
    await expect(dialog(page).getByLabel('Title')).toHaveValue('My gold');
    expect(editor.errors.splice(0)).toEqual(['429: /rest/v1/rpc/publish_creation']);
});

test('if only the image fails, it is tried again without publishing twice', async ({ editor, page }) => {
    const answers = { publish_creation: { id: new_id, image_path: `${me.id}/x.jpg` }, upload: { status: 500, message: 'broken' } };
    const calls = await useBackend(page, answers);
    await editor.open('gold.json');
    await page.locator('#publish').click();
    await fill(page);
    await send(page);
    await expect(dialog(page).getByRole('alert')).toContainText('The image was not uploaded');
    await page.route(`${backend}/storage/**`, (route) => route.fulfill({ json: { Key: 'x' }, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }));
    await send(page);
    await expect(page.locator('#published')).toBeVisible();
    expect(asked(calls, 'publish_creation').length).toBe(1);
    expect(editor.errors.splice(0)).toEqual([expect.stringMatching(/^500: .+x\.jpg$/)]);
});

test('an image of the person can not be published', async ({ editor, page }) => {
    await useBackend(page, {});
    await editor.open('gold.json');
    await page.evaluate(() => {
        const node = LiteGraph.createNode('texture/TextureSample');
        Object.assign(node.properties, { name: 'my_photo', texture_url: 'assets/textures/texture/ancientbrick_albedo.jpg' });
        testGraph.add(node);
    });
    await page.locator('#publish').click();
    await expect(dialog(page).getByRole('alert')).toContainText('my_photo');
    await expect(dialog(page).getByRole('button', { name: 'Publish' })).toHaveCount(0);
});

test('a material of the gallery opens, and what is made from it is a remix', async ({ editor, page }) => {
    const spy = structuredClone(gold);
    spy.nodes.find(({ type }) => type === 'core/Output').properties.based_on = 'https://example.com/ship';
    spy.nodes.push({ id: 900, type: 'texture/TextureSample', pos: [0, 0], properties: { name: 'photo', texture_url: 'https://example.com/spy.png' } });
    const calls = await useBackend(page, { get_graph: spy, get_card: card, publish_creation: { id: new_id, image_path: `${me.id}/x.jpg` } });
    await editor.open(`gold.json&creation=${id}`);
    expect(await page.evaluate(() => vik.app.document.creation)).toBe(id);
    expect(asked(calls, 'get_graph')).toEqual([{ id }]);
    expect(asked(calls, 'count_view')).toEqual([{ creation_id: id }]);
    await expect(page.locator('#missing_images')).toContainText('photo');
    expect(await page.evaluate(() => JSON.stringify(vik.app.document.getContent()))).not.toContain('spy.png');
    await page.evaluate(() => { const node = testGraph._nodes.find(({ properties }) => properties.name === 'photo'); testGraph.remove(node); });

    await page.locator('#publish').click();
    await expect(dialog(page)).toContainText('It is a remix of “Old gold” by ana');
    await expect(dialog(page).getByLabel(/^License/)).toBeDisabled();
    await expect(dialog(page).getByLabel(/^License/)).toHaveValue('MIT');
    await fill(page);
    await send(page);
    await expect(page.locator('#published')).toBeVisible();
    expect(asked(calls, 'publish_creation')[0]).toMatchObject({ parent_id: id, license: 'MIT' });
    const { graph } = asked(calls, 'publish_creation')[0];
    expect(graph.creation).toBeUndefined();
    expect(graph.nodes.find(({ type }) => type === 'core/Output').properties.based_on).toBe(`http://127.0.0.1:${new URL(page.url()).port}/?creation=${id} https://example.com/ship`);

    await page.evaluate(() => vik.app.files.openGraph('checkers.json'));
    expect(await page.evaluate(() => vik.app.document.creation)).toBe(null);
});

test('without sign-in a material of the gallery asks for it, and there is something to see', async ({ editor, page }) => {
    const calls = await useBackend(page, { get_graph: gold }, { is_signed: false });
    await editor.open(`gold.json&creation=${id}`);
    await expect(page.getByRole('dialog', { name: 'Sign In' })).toBeVisible();
    expect(asked(calls, 'get_graph')).toEqual([]);
    expect(await page.evaluate(() => testGraph._nodes.length)).toBe(gold.nodes.length);
});

test('the graph is there after the sign-in, that goes to another page', async ({ editor, page }) => {
    await useBackend(page, {});
    await page.addInitScript((graph) => sessionStorage.setItem('ez-shader-editor.return', graph), JSON.stringify({ ...gold, creation: 'not an id' }));
    await editor.open('checkers.json');
    expect(await page.evaluate(() => testGraph._nodes.length)).toBe(gold.nodes.length);
    expect(await page.evaluate(() => vik.app.document.creation)).toBe(null);
    await expect(dialog(page).getByLabel('Title')).toBeVisible();
    expect(await page.evaluate(() => sessionStorage.getItem('ez-shader-editor.return'))).toBe(null);
});
