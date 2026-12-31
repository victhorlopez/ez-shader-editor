// What a pixel of the mouse changes in a number: a tenth of its size
export function getStep(value) {
    return value === 0 || !Number.isFinite(value) ? 1 : 10 ** Math.floor(Math.log10(Math.abs(value))) / 10;
}

export function getDecimals(step) {
    return step.toString().split('.')[1]?.length || 0;
}

export function round(value, decimals) {
    return Math.round(value * 10 ** decimals) / 10 ** decimals;
}

export function clamp(value, min = -Infinity, max = Infinity) {
    return Math.max(min, Math.min(max, value));
}
