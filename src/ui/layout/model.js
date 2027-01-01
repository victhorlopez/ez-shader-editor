/**
 * Where each panel is. There are three columns under the top bar:
 *
 *   left    the groups Preview and Details, one above the other
 *   center  the graph and its code
 *   right   the group Side, with three tabs
 *
 * A group whose tabs are all minimized is hidden, and a column whose groups are all hidden becomes a strip with the buttons
 * that restore them. Everything here is without React: the functions take a layout and return another one.
 *
 * Sizes are pixels, or a percentage as text. `stored` is the size to restore.
 */
export const TOP = 44;
export const GAP = 7; // between panels, it is also what can be dragged
export const MIN = 20;
const STRIP = 30;
const MINIMIZED = MIN + GAP;

export const initial = {
    full_screen: null, // what to restore when it ends
    center: true,
    columns: {
        left: { size: '25%', stored: '25%', strip: STRIP, groups: ['preview', 'details'] },
        right: { size: 300, stored: 300, strip: STRIP, groups: ['side'] },
    },
    groups: {
        preview: { column: 'left', tabs: ['Preview'], active: 'Preview', minimized: [], size: '50%' },
        details: { column: 'left', tabs: ['Details'], active: 'Details', minimized: [], size: '50%' },
        side: { column: 'right', tabs: ['Palette', 'Properties', 'Agent'], active: 'Palette', minimized: [], size: '50%' },
    },
};

const isHidden = (group) => group.minimized.length === group.tabs.length;

function edit(layout, change) {
    const copy = structuredClone(layout);
    change(copy);
    return copy;
}

function minimizeTab(layout, id, tab) {
    const group = layout.groups[id];
    const column = layout.columns[group.column];
    if (!group.minimized.includes(tab)) group.minimized.push(tab);
    if (group.active === tab) group.active = group.tabs.find((other) => !group.minimized.includes(other)) || tab;
    if (isHidden(group) && group.size !== MIN) {
        group.stored = group.size;
        group.size = MIN;
    }
    if (column.groups.every((other) => isHidden(layout.groups[other])) && column.size !== MINIMIZED) {
        column.stored = column.size;
        column.size = MINIMIZED;
    }
}

function restoreTab(layout, id, tab, resize = true) {
    const group = layout.groups[id];
    const column = layout.columns[group.column];
    group.minimized = group.minimized.filter((other) => other !== tab);
    group.active = tab;
    group.size = group.stored ?? group.size;
    const is_alone = column.groups.length === 1 || column.groups.some((other) => isHidden(layout.groups[other]));
    if (resize && is_alone) column.size = column.stored;
}

export const minimize = (layout, id, tab) => edit(layout, (copy) => minimizeTab(copy, id, tab));
export const restore = (layout, id, tab) => edit(layout, (copy) => restoreTab(copy, id, tab));
export const activate = (layout, id, tab) => edit(layout, (copy) => { copy.groups[id].active = tab; });

// A tab that can be minimized, or behind another one
export const show = (layout, id, tab) => (layout.groups[id].minimized.includes(tab) ? restore : activate)(layout, id, tab);

// Leaves only the preview and the properties, or goes back to how it was
export const toggleFullScreen = (layout) => edit(layout, (copy) => {
    const { left, right } = copy.columns;
    const { preview, details, side } = copy.groups;
    if (!copy.full_screen) {
        copy.full_screen = { left: left.size, right: right.size, preview: [...preview.minimized], details: [...details.minimized], side: [...side.minimized] };
        minimizeTab(copy, 'details', 'Details');
        copy.center = false;
        left.size = '80%';
        right.size = '19%';
        for (const tab of side.tabs) minimizeTab(copy, 'side', tab);
        restoreTab(copy, 'side', 'Properties');
        restoreTab(copy, 'preview', 'Preview', false);
        return;
    }
    const before = copy.full_screen;
    copy.full_screen = null;
    copy.center = true;
    left.size = before.left;
    right.size = before.right;
    if (!before.details.includes('Details')) restoreTab(copy, 'details', 'Details');
    if (before.preview.includes('Preview')) minimizeTab(copy, 'preview', 'Preview');
    for (const tab of side.tabs.toReversed()) {
        if (before.side.includes(tab)) minimizeTab(copy, 'side', tab);
        else restoreTab(copy, 'side', tab);
    }
    left.size = before.left;
    right.size = before.right;
});

function toPixels(size, total) {
    const pixels = typeof size === 'string' ? total * parseFloat(size) / 100 : size;
    return Math.max(Math.trunc(pixels), MIN);
}

/**
 * The rectangles {x, y, width, height} of everything that is visible, for a window of a size: `center`, a `groups` for each one,
 * a `strips` for each column with something minimized, and the `splitters`, that can be dragged.
 */
export function measure(layout, width, height) {
    const y = TOP + GAP;
    const rows = height - y;
    const left = toPixels(layout.columns.left.size, width);
    const right = toPixels(layout.columns.right.size, width);
    const areas = { center: null, groups: {}, strips: {}, splitters: [] };

    if (layout.center) areas.center = { x: left + GAP, y, width: width - left - right - 2 * GAP, height: rows };
    areas.splitters.push({ id: 'left', x: left, y, width: GAP, height: rows });
    areas.splitters.push({ id: 'right', x: width - right - GAP, y, width: GAP, height: rows });

    for (const [id, x, size] of [['left', 0, left], ['right', width - right, right]]) {
        const column = layout.columns[id];
        const groups = column.groups.map((group) => [group, layout.groups[group]]);
        const area = { x, width: size };
        if (groups.some(([, group]) => group.minimized.length)) {
            const strip = Math.max(column.strip, MIN);
            const at_left = id === 'left';
            // a column with only the strip is a bit narrower than it
            const width = Math.min(strip, size);
            areas.strips[id] = { x: at_left ? x : x + size - width, y, width, inner_width: strip, height: rows };
            if (size > strip + GAP) areas.splitters.push({ id: `${id}_strip`, x: at_left ? x + strip : x + size - strip - GAP, y, width: GAP, height: rows });
            if (at_left) area.x += strip + GAP;
            area.width -= strip + GAP;
        }
        const [above, below] = groups.filter(([, group]) => !isHidden(group));
        if (!above) continue;
        const lower = below ? toPixels(below[1].size, rows) : 0;
        const upper = below ? rows - lower - GAP : rows;
        areas.groups[above[0]] = { ...area, y, height: upper };
        if (below) {
            areas.groups[below[0]] = { ...area, y: y + upper + GAP, height: lower };
            areas.splitters.push({ id: 'details', horizontal: true, ...area, y: y + upper, height: GAP });
        }
    }
    return areas;
}

// How far a splitter can go: [minimum, maximum] pixels from where it is
export function getLimits(layout, id, width, height) {
    const { center, groups, strips } = measure(layout, width, height);
    if (id === 'details') return [MIN - groups.preview.height, groups.details.height - MIN];
    if (id.endsWith('_strip')) {
        const column = id.replace('_strip', '');
        const area = Object.values(groups).find((group, i) => layout.groups[Object.keys(groups)[i]].column === column);
        const [before, after] = column === 'left' ? [strips.left, area] : [area, strips.right];
        return [MIN - (before?.width ?? MIN), (after?.width ?? MIN) - MIN];
    }
    // in full screen there is nothing between the columns
    const between = center ? center.width : 0;
    const left = toPixels(layout.columns.left.size, width);
    const right = toPixels(layout.columns.right.size, width);
    const room = Math.max(between - MIN, 0);
    return id === 'left' ? [MIN - left, room] : [-room, right - MIN];
}

// Percentages stay as percentages
function addTo(size, pixels, total) {
    const result = toPixels(size, total) + pixels;
    return typeof size === 'string' ? `${Math.floor(result * 100 / total * 100) / 100}%` : result;
}

export const moveSplitter = (layout, id, distance, width, height) => edit(layout, ({ columns, groups }) => {
    if (id === 'left') columns.left.size = addTo(columns.left.size, distance, width);
    else if (id === 'right') columns.right.size = addTo(columns.right.size, -distance, width);
    else if (id === 'left_strip') columns.left.strip += distance;
    else if (id === 'right_strip') columns.right.strip -= distance;
    else groups.details.size = addTo(groups.details.size, -distance, height - TOP - GAP);
});
