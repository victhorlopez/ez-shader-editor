// theme.config.mjs is made to be changed, so this says if a text can't be read with the colors that it has
import { colors, readable } from '../theme.config.mjs';
import { findProblems, getContrast } from '../theme.mjs';
import { test, expect } from './editor.mjs';

test.beforeEach(({ renderer }) => test.skip(renderer !== 'three'));

test('every text has contrast with what is behind it', () => {
    expect(getContrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(findProblems({ colors, readable })).toEqual([]);
    expect(findProblems({ colors: { ...colors, text: colors.panel }, readable }).length).toBeGreaterThan(0);
});

test('the colors and the fonts of the page are the ones of the theme', async ({ editor, page }) => {
    await editor.open('empty_graph.json');
    const get = (name) => page.evaluate((name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(), name);
    for (const [name, color] of Object.entries(colors)) expect(await get(`--color-${name}`), name).toBe(color);
    expect(await page.evaluate(() => [...document.fonts].some(({ family, status }) => family.includes('Geist') && status === 'loaded'))).toBe(true);
});
