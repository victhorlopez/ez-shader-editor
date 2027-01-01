// What is in an image, with numbers and letters: most agents only get text from the tools of a page.
const BACKGROUND_DIFFERENCE = 6; // of 255

const round = (value) => Math.round(value * 1000) / 1000;
const toLinear = (value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const toHex = (color) => `#${color.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;

// Calls back with each pixel: its color, and its position from 0 to 1
function readPixels({ width, height, data }, callback) {
    for (let y = 0; y < height; ++y) {
        for (let x = 0; x < width; ++x) {
            const at = (y * width + x) * 4;
            callback([data[at], data[at + 1], data[at + 2]], (x + 0.5) / width, (y + 0.5) / height);
        }
    }
}

const getData = (canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);

// Divides the image in squares, and calls getCell with the colors of each one
function getGrid(image, columns, rows, isSeen, getCell) {
    const cells = Array.from({ length: rows }, () => Array.from({ length: columns }, () => []));
    readPixels(image, (color, x, y) => { if (isSeen(color, x, y)) cells[Math.floor(y * rows)][Math.floor(x * columns)].push(color); });
    return cells.map((row) => row.map((colors) => (colors.length ? getCell(colors) : null)));
}

const getBrightness = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
const getSaturation = (color) => (Math.max(...color) ? 1 - Math.min(...color) / Math.max(...color) : 0);

// How much the brightness changes from one pixel to the next ones, without the edge of the mesh
function getDetail({ width, height, data }, isSeen) {
    const read = (x, y) => { const at = (y * width + x) * 4; return [data[at], data[at + 1], data[at + 2]]; };
    let sum = 0, count = 0;
    for (let y = 0; y < height - 1; ++y) {
        for (let x = 0; x < width - 1; ++x) {
            const colors = [read(x, y), read(x + 1, y), read(x, y + 1)];
            if (!colors.every(isSeen)) continue;
            const [here, right, down] = colors.map(getBrightness);
            sum += Math.abs(right - here) + Math.abs(down - here);
            count += 2;
        }
    }
    return count ? sum / count : 0;
}

const getMeanColor = (colors) => toHex([0, 1, 2].map((channel) => mean(colors.map((color) => color[channel]))));

// The preview on a plain background
export function describePreview(canvas) {
    const image = getData(canvas);
    const background = [...image.data.slice(0, 3)];
    const isSeen = (color) => color.some((value, i) => Math.abs(value - background[i]) > BACKGROUND_DIFFERENCE);
    const colors = [];
    readPixels(image, (color) => { if (isSeen(color)) colors.push(color); });
    if (!colors.length) return { visible: false, note: 'Nothing is seen: the material can be transparent, clipped, or exactly of the color of the background' };
    const brightness = colors.map(getBrightness).sort((a, b) => a - b);
    const at = (part) => round(brightness[Math.min(brightness.length - 1, Math.floor(part * brightness.length))]);
    return {
        visible: true,
        covers: round(colors.length / (image.width * image.height)),
        average_color: getMeanColor(colors),
        brightness: { dark_parts: at(0.05), middle: at(0.5), bright_parts: at(0.95) },
        contrast: round(at(0.95) - at(0.05)),
        saturation: round(mean(colors.map(getSaturation))),
        detail: round(getDetail(image, isSeen)),
        white_part: round(brightness.filter((value) => value > 0.98).length / brightness.length),
        colors: getGrid(image, 10, 8, isSeen, getMeanColor).map((row) => row.map((color) => color || '.').join(' ')),
    };
}

/**
 * The image of the value of a node. The canvas is the one of Editor.captureNodes, so a value is from 0 to 1.
 *
 *   type       float, vec2, vec3 or vec4
 *   is_linear  if the image was converted to sRGB, like in the node materials
 */
export function describeValue({ image: canvas, shape }, type, is_linear) {
    const image = getData(canvas);
    // around the sphere there is only background
    const isSeen = shape === 'sphere' ? (color, x, y) => Math.hypot(x - 0.5, y - 0.5) < 0.45 : () => true;
    const channels = { float: 1, vec2: 2 }[type] || 3;
    const getValue = (value) => (is_linear ? toLinear(value / 255) : value / 255);
    const values = Array.from({ length: channels }, () => []);
    readPixels(image, (color, x, y) => {
        if (isSeen(color, x, y)) values.forEach((list, channel) => list.push(getValue(color[channel])));
    });
    const describe = (list) => ({ min: round(list.reduce((a, b) => Math.min(a, b))), average: round(mean(list)), max: round(list.reduce((a, b) => Math.max(a, b))) });
    const all = values.map(describe);
    const is_flat = all.every(({ min, max }) => max - min < 0.01);
    const part = (test) => round(mean(values.map((list) => list.filter(test).length / list.length)));
    return {
        value: channels === 1 ? all[0] : Object.fromEntries(all.map((channel, i) => ['xyz'[i], channel])),
        at_0_or_less: part((value) => value < 0.002),
        at_1_or_more: part((value) => value > 0.995),
        ...(is_flat ? { same_everywhere: true } : {
            map: getGrid(image, channels === 1 ? 16 : 8, channels === 1 ? 12 : 6, isSeen, channels === 1
                ? (colors) => String(Math.min(9, Math.floor(mean(colors.map(([value]) => getValue(value))) * 10)))
                : getMeanColor).map((row) => row.map((cell) => cell ?? '.').join(channels === 1 ? '' : ' ')),
        }),
        seen_on: { plane: 'a square with the texture coordinates of the mesh', sphere: 'a sphere', scene: 'the mesh of the preview', screen: 'the whole preview' }[shape],
    };
}
