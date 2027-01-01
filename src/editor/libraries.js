// litegraph and ez-node-shaderlib are plain scripts of index.html. This is the only file that takes them from the page.
export const { LiteGraph, LGraphCanvas, ShaderGraph, ShaderGraphCanvas, LGraphTexture, LGraphCubemap, LGraphMaterial, EZShaderLib, hljs } = window;

// Sizes and colors of the graphs saved until now, with others their nodes would overlap
Object.assign(LiteGraph, {
    NODE_TITLE_HEIGHT: 16,
    NODE_TITLE_TEXT_Y: 13,
    NODE_SLOT_HEIGHT: 15,
    NODE_TITLE_COLOR: '#222',
    NODE_SELECTED_TITLE_COLOR: '#000',
    NODE_DEFAULT_COLOR: '#6E6E6E',
    NODE_DEFAULT_BGCOLOR: '#444',
    NODE_DEFAULT_BOXCOLOR: '#AEF',
    LINK_COLOR: '#CAA',
});
