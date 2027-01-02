/**
 * Where each panel is. Under the top bar there are, from left to right:
 *
 *   rail     the icons that open and close the drawer
 *   side     the drawer, with one of its tabs. Without a tab it is closed
 *   center   the graph, or its code
 *   preview  the preview, and the details of the node under it
 *
 * Everything here is without React: the functions take a layout and return another one. Sizes are pixels, or a percentage as text.
 */
import { sizes } from '../../../theme.config.mjs';

export const TOP = sizes.top;
export const RAIL = sizes.rail;
export const GRIP = 8; // what can be dragged, over the line between two panels
const MIN = { drawer: 200, right: 240, center: 60, preview: 120, details: 80 };

export const initial = { tab: 'Palette', drawer: sizes.drawer, right: sizes.right, details: sizes.details, full_screen: null };

const toPixels = (size, total) => Math.round(typeof size === 'string' ? total * parseFloat(size) / 100 : size);
const limit = (value, min, max) => Math.max(min, Math.min(value, max));

// Opens a tab of the drawer
export const show = (layout, tab) => ({ ...layout, tab });
// Its icon also closes it
export const toggle = (layout, tab) => ({ ...layout, tab: layout.tab === tab ? null : tab });

// Leaves only the preview and the properties of the material, or goes back to how it was
export const toggleFullScreen = (layout) => layout.full_screen ? { ...layout, tab: layout.full_screen.tab, full_screen: null }
    : { ...layout, tab: 'Properties', full_screen: { tab: layout.tab } };

// The sizes that are seen, in pixels, for a window of a size
function getSizes({ tab, drawer, right, details }, width, height) {
    const rows = height - TOP;
    const side = tab ? limit(drawer, MIN.drawer, Math.max(MIN.drawer, width * 0.5)) : 0;
    const column = limit(toPixels(right, width), MIN.right, Math.max(MIN.right, width - RAIL - side - MIN.center));
    return { rows, side, column, lower: limit(toPixels(details, rows), MIN.details, Math.max(MIN.details, rows - MIN.preview)) };
}

// The rectangles {x, y, width, height} of everything that is visible, and the `splitters`, that can be dragged
export function measure(layout, width, height) {
    const { rows, side, column, lower } = getSizes(layout, width, height);
    const y = TOP;
    const start = RAIL + side;
    const areas = { rail: { x: 0, y, width: RAIL, height: rows }, side: side ? { x: RAIL, y, width: side, height: rows } : null, center: null, preview: null, details: null, splitters: [] };
    if (side) areas.splitters.push({ id: 'drawer', x: start - GRIP / 2, y, width: GRIP, height: rows });
    if (layout.full_screen) return { ...areas, preview: { x: start, y, width: Math.max(width - start, 0), height: rows } };

    const x = width - column;
    areas.center = { x: start, y, width: Math.max(x - start, 0), height: rows };
    areas.preview = { x, y, width: column, height: rows - lower };
    areas.details = { x, y: height - lower, width: column, height: lower };
    areas.splitters.push({ id: 'right', x: x - GRIP / 2, y, width: GRIP, height: rows });
    areas.splitters.push({ id: 'details', horizontal: true, x: x + GRIP / 2, y: height - lower - GRIP / 2, width: column - GRIP / 2, height: GRIP });
    return areas;
}

// How far a splitter can go: [minimum, maximum] pixels from where it is
export function getLimits(layout, id, width, height) {
    const { rows, side, column, lower } = getSizes(layout, width, height);
    const room = Math.max(width - RAIL - side - column - MIN.center, 0);
    if (id === 'drawer') return [Math.min(MIN.drawer - side, 0), layout.full_screen ? Math.max(width * 0.5 - side, 0) : Math.min(room, Math.max(width * 0.5 - side, 0))];
    if (id === 'right') return [-room, Math.max(column - MIN.right, 0)];
    return [Math.min(MIN.preview - (rows - lower), 0), Math.max(lower - MIN.details, 0)];
}

// The ones that are a percentage stay as it, to follow the window
export function moveSplitter(layout, id, distance, width, height) {
    const { rows, side, column, lower } = getSizes(layout, width, height);
    const toPart = (pixels, total) => `${Math.round(pixels / total * 10000) / 100}%`;
    if (id === 'drawer') return { ...layout, drawer: side + distance };
    if (id === 'right') return { ...layout, right: toPart(column - distance, width) };
    return { ...layout, details: toPart(lower - distance, rows) };
}
