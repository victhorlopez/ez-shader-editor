// The libraries of the editor. ez-node-shaderlib is a module, and the import map of index.html says where it is: it is not in the
// bundle, because the renderers use the same one.
export { EZShaderLib } from 'ez-node-shaderlib';
export { LGraphCubemap, LGraphMaterial, LGraphTexture, setGraphTheme, ShaderGraph, ShaderGraphCanvas } from 'ez-node-shaderlib/litegraph';

// litegraph and highlight are plain scripts of index.html. This is the only file that takes them from the page.
export const { LiteGraph, LGraphCanvas, hljs } = window;

// Sizes of the graphs saved until now, with others their nodes would overlap
Object.assign(LiteGraph, {
    NODE_TITLE_HEIGHT: 16,
    NODE_TITLE_TEXT_Y: 13,
    NODE_SLOT_HEIGHT: 15,
});
