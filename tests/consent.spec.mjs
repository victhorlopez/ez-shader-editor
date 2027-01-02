// Google Analytics is only loaded for who accepts it. The pages are opened with the address of the site, and nothing goes out to it.
import { expect, test as base } from '@playwright/test';

const site = 'https://nodeshaders.com';
const pages = ['/editor/about.html', '/editor/materials.html', '/docs/', '/editor/'];

const test = base.extend({
    google: [async ({ page, context, baseURL }, use, info) => {
        test.skip(info.project.name !== 'three', 'It does not depend on the renderer');
        const asked = [];
        await context.route(/google/, (route) => {
            asked.push(route.request().url());
            return route.fulfill({ contentType: 'text/javascript', body: 'document.cookie = "_ga=1; path=/; domain=nodeshaders.com"; document.cookie = "_ga_TDDP7WC326=1; path=/";' });
        });
        await context.route(`${site}/**`, async (route) => {
            const response = await fetch(route.request().url().replace(site, new URL(baseURL).origin));
            const body = Buffer.from(await response.arrayBuffer());
            await route.fulfill({ status: response.status, contentType: response.headers.get('content-type') ?? undefined, body });
        });
        await use(asked);
    }, { auto: true }],
});

const getBar = (page) => page.getByRole('region', { name: 'Cookies' });
const getCookies = (page) => page.evaluate(() => document.cookie);

for (const path of pages) {
    test(`${path} asks before it loads Analytics`, async ({ page, google }) => {
        await page.goto(site + path);
        await expect(getBar(page)).toBeVisible();
        expect(google).toEqual([]);
        const [reject, accept] = await Promise.all(['Reject', 'Accept'].map((name) => getBar(page).getByRole('button', { name }).boundingBox()));
        expect(reject.height).toBe(accept.height);
        expect(Math.abs(reject.width - accept.width)).toBeLessThan(2);
        await getBar(page).getByRole('button', { name: 'Accept' }).click();
        await expect(getBar(page)).toHaveCount(0);
        await expect.poll(() => google.length).toBe(1);
        expect(google[0]).toContain('gtag/js?id=G-TDDP7WC326');
    });
}

test('a rejection is for all the pages', async ({ page, google }) => {
    await page.goto(site + pages[0]);
    await getBar(page).getByRole('button', { name: 'Reject' }).click();
    for (const path of pages) {
        await page.goto(site + path, { waitUntil: 'load' });
        await expect(getBar(page)).toHaveCount(0);
    }
    expect(google).toEqual([]);
});

test('who accepted can change it, and the cookies are deleted', async ({ page, google }) => {
    await page.goto(site + pages[0]);
    await getBar(page).getByRole('button', { name: 'Accept' }).click();
    await expect.poll(() => getCookies(page)).toContain('_ga=');
    await page.getByRole('button', { name: 'Cookies' }).click();
    await getBar(page).getByRole('button', { name: 'Reject' }).click();
    expect(await getCookies(page)).not.toContain('_ga');
    expect(await page.evaluate(() => window['ga-disable-G-TDDP7WC326'])).toBe(true);
    await page.reload();
    await expect(getBar(page)).toHaveCount(0);
    expect(google).toHaveLength(1);
});

test('the answer is asked again after a year', async ({ page, google }) => {
    await page.goto(site + pages[0]);
    await page.evaluate(() => localStorage.setItem('nodeshaders.cookies', JSON.stringify({ accepted: true, time: Date.now() - 366 * 24 * 60 * 60 * 1000 })));
    await page.reload();
    await expect(getBar(page)).toBeVisible();
    expect(google).toEqual([]);
});

test('the menu of the editor opens the question', async ({ page }) => {
    await page.goto(site + '/editor/');
    await getBar(page).getByRole('button', { name: 'Reject' }).click();
    await page.locator('#main_menu').click();
    await page.getByRole('button', { name: 'Cookies' }).click();
    await expect(getBar(page)).toBeVisible();
});

test('out of the site nothing is asked nor loaded', async ({ page, google }) => {
    await page.goto('/about.html', { waitUntil: 'load' });
    await expect(getBar(page)).toHaveCount(0);
    expect(google).toEqual([]);
});
