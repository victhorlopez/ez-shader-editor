// The look of the editor: change it here, and then `npm run theme` (or npm run build, or npm run watch).
// theme.mjs writes src/ui/theme.generated.css with it, and the components and the graph also read it from here.
// The build stops if a text can't be read well over its background, see `readable`.

export const colors = {
    // Backgrounds, from the darkest to the brightest
    back: '#121316',      // of the graph
    panel: '#1a1b1f',
    raised: '#26282e',    // fields and buttons
    hover: '#33363e',
    line: '#2c2e35',      // between panels

    // Texts
    bright: '#f5f6f8',    // titles, and what is selected
    light: '#dfe1e7',     // the normal one
    text: '#a9aeba',      // names of the properties, and explanations
    faint: '#969ba8',     // what is not written yet

    // What is on, and the main button
    accent: '#ff9257',
    'on-accent': '#1d0e05',

    danger: '#ff8a8a',
    'danger-back': '#3a1b1e',
    warning: '#f0c674',
    'warning-back': '#2f2716',
};

// The color of each category of nodes: in the list, in the title of the node and in its links
export const categories = {
    color: '#f27ab8',
    constants: '#f5c451',
    coordinates: '#56b6f7',
    core: '#ff9257',
    materials: '#a892ff',
    math: '#9fb0c9',
    postprocess: '#fb7f8f',
    procedural: '#5fd68a',
    texture: '#3ecfc0',
    tools: '#9a9faa',
};

// Each text over the backgrounds where it is, with the contrast that it needs. 4.5 is the minimum of WCAG AA for small texts, and 7 the one of AAA
export const readable = [
    { text: ['bright', 'light'], over: ['back', 'panel', 'raised', 'hover'], minimum: 7 },
    { text: ['text'], over: ['back', 'panel', 'raised', 'hover'], minimum: 4.5 },
    { text: ['faint'], over: ['back', 'panel', 'raised'], minimum: 4.5 },
    { text: ['accent'], over: ['back', 'panel', 'raised'], minimum: 4.5 },
    { text: ['on-accent'], over: ['accent'], minimum: 7 },
    { text: ['danger'], over: ['danger-back', 'panel'], minimum: 4.5 },
    { text: ['warning'], over: ['warning-back', 'panel'], minimum: 4.5 },
];

export const fonts = {
    sans: "'Geist Variable', system-ui, sans-serif",
    mono: "'Geist Mono Variable', ui-monospace, monospace",
};

// In pixels
export const texts = { tiny: 11, small: 12, body: 13, title: 15 };
export const radii = { control: 6, panel: 10 };

export const sizes = {
    top: 48,        // the bar at the top
    rail: 60,       // the one at the left, with the icons
    drawer: 270,    // what the icons open
    right: '26%',   // the column of the preview and the details, a part of the window
    details: '50%', // the part of that column that the details have
    row: 32,        // a property
};
