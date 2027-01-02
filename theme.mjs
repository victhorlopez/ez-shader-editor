// Writes src/ui/theme.generated.css with theme.config.mjs, and checks that its texts can be read.
// npm run theme does only this. npm run build and npm run watch also do it, see vite.config.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const folder = path.dirname(fileURLToPath(import.meta.url));
export const config_file = path.join(folder, 'theme.config.mjs');
const css_file = path.join(folder, 'src', 'ui', 'theme.generated.css');

function getLuminance(color) {
    if (!/^#[\da-f]{6}$/i.test(color)) throw new Error(`theme: ${color} is not a color like #1a2b3c`);
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255)
        .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// From 1, the same color, to 21, black and white. It is the one of WCAG
export function getContrast(one, other) {
    const [dark, bright] = [getLuminance(one), getLuminance(other)].sort((a, b) => a - b);
    return (bright + 0.05) / (dark + 0.05);
}

// The pairs that can't be read well, as texts
export function findProblems({ colors, readable }) {
    return readable.flatMap(({ text, over, minimum }) => text.flatMap((name) => over.map((back) => {
        const contrast = getContrast(colors[name], colors[back]);
        return contrast < minimum ? `${name} (${colors[name]}) over ${back} (${colors[back]}) has a contrast of ${contrast.toFixed(2)}, and it needs ${minimum}` : null;
    }))).filter(Boolean);
}

function writeCss({ colors, categories, fonts, texts, radii, sizes }) {
    const list = (prefix, values, unit = '') => Object.entries(values).map(([name, value]) => `    --${prefix}-${name}: ${value}${typeof value === 'number' ? unit : ''};`);
    const arrow = `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" stroke="${colors.text}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m3 4.5 3 3 3-3"/></svg>`;
    return ['/* Made from theme.config.mjs by theme.mjs: do not edit it here */', '@theme static {',
        ...list('color', colors), ...list('color-category', categories), ...list('font', fonts), ...list('text', texts, 'px'), ...list('radius', radii, 'px'),
        ...list('spacing', { top: sizes.top, rail: sizes.rail, row: sizes.row }, 'px'),
        `    --image-arrow: url("data:image/svg+xml,${encodeURIComponent(arrow)}");`, '}', ''].join('\n');
}

export async function writeTheme() {
    const config = await import(`${pathToFileURL(config_file)}?${fs.statSync(config_file).mtimeMs}`); // not the one that was read before it changed
    const problems = findProblems(config);
    if (problems.length) throw new Error(`theme.config.mjs has texts that can't be read well:\n  ${problems.join('\n  ')}`);
    const css = writeCss(config);
    if (!fs.existsSync(css_file) || fs.readFileSync(css_file, 'utf8') !== css) fs.writeFileSync(css_file, css);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    await writeTheme().then(() => console.log('built   src/ui/theme.generated.css'), (error) => {
        console.error(error.message);
        process.exitCode = 1;
    });
}
