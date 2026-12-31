// Colors as #rrggbb, and as hue (0 to 360), saturation and value (0 to 1) for the picker.

// The text as #rrggbb, or null if it is not a color. It can be #rgb, #rrggbb or rgb(r, g, b)
export function parseColor(text) {
    const short = /^#([\da-f])([\da-f])([\da-f])$/i.exec(text);
    if (short) return `#${short.slice(1).map((digit) => digit + digit).join('')}`.toLowerCase();
    if (/^#[\da-f]{6}$/i.test(text)) return text.toLowerCase();
    const rgb = /^rgb\(\s*(.+)\s*,\s*(.+)\s*,\s*(.+)\s*\)/.exec(text);
    if (!rgb) return null;
    const values = rgb.slice(1).map(parseFloat);
    return values.some(Number.isNaN) ? null : toHex(values);
}

function toHex(rgb) {
    return `#${rgb.map((value) => Math.max(0, Math.min(255, Math.trunc(value))).toString(16).padStart(2, '0')).join('')}`;
}

export function hsvToHex({ h, s, v }) {
    const f = h / 60 - Math.floor(h / 60);
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    return toHex([[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][Math.floor(h / 60) % 6].map((value) => value * 255));
}

// Greys do not have a hue, so they take the one given
export function hexToHsv(hex, hue = 0) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const max = Math.max(r, g, b);
    const delta = max - Math.min(r, g, b);
    if (!delta) return { h: hue, s: 0, v: max / 255 };
    const sixth = r === max ? (g - b) / delta : g === max ? 2 + (b - r) / delta : 4 + (r - g) / delta;
    return { h: (sixth < 0 ? sixth + 6 : sixth) * 60, s: delta / max, v: max / 255 };
}
