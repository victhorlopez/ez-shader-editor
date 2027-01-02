// How the materials are classified. There are two kinds of things:
//
//   facts  what the graph says by itself: its features and its material. Nobody writes them, so they are always right
//   words  the category and the tags, that somebody chooses. Here are their rules, so one thing does not have two names

export const categories = ['Metal', 'Glass & liquid', 'Stone & ground', 'Fabric', 'Paint & plastic', 'Organic', 'Stylized', 'Effects', 'Post-process'];

// The ones that the build of the editor finds in a graph, see catalog.mjs in ez-shader-editor
export const features = {
    procedural: { label: 'Procedural', help: 'Without images, so it is sharp at any size' },
    animated: { label: 'Animated', help: 'It changes with the time' },
    transparent: { label: 'Transparent', help: 'What is behind it can be seen' },
    glowing: { label: 'Glowing', help: 'It has its own light' },
    displaced: { label: 'Displaced', help: 'It moves the vertices of the mesh' },
    clearcoat: { label: 'Clear coat', help: 'With a shiny layer over it, like varnish' },
    cutout: { label: 'Cutout', help: 'With holes, like a leaf' },
    sheen: { label: 'Sheen', help: 'With the soft edge of a fabric' },
    iridescent: { label: 'Iridescent', help: 'Its color changes with the angle' },
};

// The materials of three.js
export const models = {
    standard: { label: 'Standard', help: 'Realistic, with roughness and metalness' },
    physical: { label: 'Physical', help: 'As Standard, with glass, clear coat and more' },
    subsurface: { label: 'Subsurface', help: 'The light goes through it, like skin' },
    phong: { label: 'Phong', help: 'A simple and fast light' },
    basic: { label: 'Unlit', help: 'The lights do not change it' },
};

const same = { 'sci-fi': 'science fiction', 'scifi': 'science fiction', 'shiny': 'shine', 'jewelry': 'jewel', 'metallic': 'metal', 'aluminum': 'aluminium', 'grey': 'gray', 'fabric': 'cloth' };

// In lower case, each one with only one name, and without repeating the features that it has
export function cleanTags(tags, found = []) {
    const names = tags.map((tag) => tag.trim().toLowerCase().replace(/\s+/g, ' ')).map((tag) => same[tag] || tag);
    return [...new Set(names)].filter((tag) => tag && !found.includes(tag));
}
