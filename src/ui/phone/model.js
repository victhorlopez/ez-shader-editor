/**
 * Where everything is in a phone. The preview is above the graph, or at its left if the phone is turned, and the other panels are
 * sheets that open over the graph. It is without React, like ../layout/model.js
 */
const TOP = 48; // the bar with the buttons
const TABS = 56; // the bar that opens the sheets
const GRIP = 22; // what is dragged between the preview and the graph
const HEADER = 40; // of a sheet
const SHEET = 0.52; // part of the screen
const TAP = 6; // pixels, less is not a drag

export const initial = {
    preview: 0.35, // part of the screen
    is_collapsed: false, // without preview
    is_full: false, // only the preview
    sheet: null, // the tab that is open
    is_tall: false, // the sheet covers everything
};

export const isPhone = (width, height) => width < 768 || (height < 500 && matchMedia('(pointer: coarse)').matches);

// The rectangles {x, y, width, height, z} of what is visible
export function measure({ preview, is_collapsed, is_full, sheet, is_tall }, width, height) {
    const is_turned = width > height;
    const body = { x: 0, y: TOP, width: width - (is_turned ? TABS : 0), height: height - TOP - (is_turned ? 0 : TABS) };
    const [start, size] = is_turned ? ['x', 'width'] : ['y', 'height'];
    const total = body[size];
    const part = (from, length, z) => ({ ...body, [start]: body[start] + from, [size]: length, z });
    const areas = {
        is_turned,
        tabs: is_turned ? { x: width - TABS, y: TOP, width: TABS, height: height - TOP } : { x: 0, y: height - TABS, width, height: TABS },
        preview: null, grip: null, center: null, header: null, sheet: null,
    };

    if (is_full) {
        areas.preview = part(0, total);
    } else {
        const seen = is_collapsed ? 0 : Math.round(total * preview);
        if (seen) areas.preview = part(0, seen);
        areas.grip = part(seen, GRIP);
        areas.center = part(seen + GRIP, total - seen - GRIP);
    }
    if (sheet) {
        const length = is_tall ? total : Math.round(total * SHEET);
        const area = part(total - length, length, 121);
        areas.header = { ...area, height: HEADER };
        areas.sheet = { ...area, y: area.y + HEADER, height: area.height - HEADER };
    }
    return areas;
}

const getTotal = (width, height) => width > height ? width - TABS : height - TOP - TABS;

// How far the grip can go: [minimum, maximum] pixels from where it is
export function getLimits({ preview, is_collapsed }, width, height) {
    const total = getTotal(width, height);
    const seen = is_collapsed ? 0 : Math.round(total * preview);
    return [-seen, total * 0.8 - seen];
}

// A tap hides the preview or brings it back, and so does dragging it to the edge
export function moveGrip(state, distance, width, height) {
    if (Math.abs(distance) < TAP) return { ...state, is_collapsed: !state.is_collapsed };
    const preview = (state.is_collapsed ? 0 : state.preview) + distance / getTotal(width, height);
    return preview < 0.1 ? { ...state, is_collapsed: true } : { ...state, preview, is_collapsed: false };
}

export const toggleSheet = (state, tab) => ({ ...state, sheet: state.sheet === tab ? null : tab });
export const closeSheet = (state) => ({ ...state, sheet: null, is_tall: false });

// Its header was dragged, where a positive distance is to close it
export function moveSheet(state, distance) {
    if (Math.abs(distance) < TAP) return { ...state, is_tall: !state.is_tall };
    if (distance < 0) return { ...state, is_tall: true };
    return state.is_tall ? { ...state, is_tall: false } : closeSheet(state);
}
