/**
 * The engines that can draw the preview. Nothing outside js/renderers can use an engine directly.
 *
 * The Export menu shows the ones that are not `hidden`: each one draws exactly the code that its target exports. The hidden ones
 * are only for ?renderer= in the address.
 *
 * `load` is called when the engine is chosen, so only the libraries of that one are downloaded. The module
 * exports create(width, height), that returns a promise of an object with:
 *
 *   canvas                          the canvas of the preview
 *   resize(width, height)
 *   addMesh(name, data)             adds a mesh with the content of an .obj, or of a .glb if it is an ArrayBuffer. Returns a promise, of
 *                                   {has_uvs} if it is known
 *   setTexture(name, source, cube)  source is an image, the content of a .dds, or null while it is loading.
 *                                   A cubemap image is a horizontal cross, or its six faces in a column.
 *   setEnvironment(name, hdr_url)   the cubemap of the skybox, that shaders know as "cube_default". hdr_url is the same one in a .hdr, or null
 *   setMaterial(shader)             shader is the output of a graph for the target of the renderer. Returns null, or
 *                                   the errors if it does not compile, and then a plain material is used instead. It can
 *                                   also return a promise of that, and the previous material is seen until it is ready
 *                                   shader.instances is how many copies of the mesh have to be drawn
 *                                   If the target has createLive, shader comes from it: with the same code and other `values`
 *                                   nothing has to be compiled
 *   setPostProcess(shaders)         optional, the post-processes over the preview, in order. Returns null, or the errors
 *   render(view)                    view is {mesh, flags, camera, show_grid, show_skybox, show_postprocess, environment}. camera is where it starts, or null,
 *                                   and environment is {intensity, rotation, tone_mapping}, see getEnvironment in src/editor/scene.js
 *   getState(view)                  optional, a text that changes when render would draw something else, or null if it has to be drawn on
 *                                   each frame, like with the time. Without it, it is always drawn
 *   environment_result              optional, a promise that ends when the .hdr is loaded
 *   has_lighting                    optional, true if render also reads view.show_light, view.show_environment and view.environment
 *   dispose()
 *   reset()                         optional, promise of leaving it as it was created, to use it in another editor
 *
 * These are optional, for the images inside the nodes. Without them there are none:
 *
 *   createPreview(shader)                   promise of the material for a shader of graph.generatePreviews, or of null if it has errors
 *   drawPreview(material, shader, side)     draws it in the canvas of the preview, before render. Returns where it is, as
 *                                           {canvas, x, y, side, size} in pixels of the canvas, or null if there is no place. `size`
 *                                           is the one of the copy, if it is not the same
 *   getSceneState()                         only if the target reads the scene: changes with the camera and the meshes
 *   getLightState()                         only if the light is not in the shader: changes with the lights and the environment
 *   disposePreview(material)
 *
 * And these, for Export. Each format of src/editor/export/formats.js says which ones it needs:
 *
 *   getCubeFaces(image)                     six canvases with the faces of a cubemap, as the exported material reads them
 *   texture_loader                          code of loadTextures(urls), if the file of the target does not have it
 *   three_version
 *   getMesh(view)                           promise of {modules, file}: what makes the mesh, and its file as {path, data, type} or null
 *   writeStage(shader, view, options)       code of stage.js. options is {mesh_url, has_environment, is_hdr}. It exports view, createRenderer,
 *                                           loadGeometry, createSurroundings, and addEnvironment with has_environment
 *   writePipeline(effects)                  code of pipeline.js, with createPipeline(renderer, scene, camera): a promise of what draws the scene with the
 *                                           post-processes, that has render(). effects are the ones of createEffects, in export/writers/effects.js
 *   writeUpdate(shader)                     lines for each frame, that use `material`, `time` and `delta`
 *   createGlb(shader, view, {size})         promise of {blob, images, notes}, see three-glb.js
 *
 * All of them have the meshes of src/editor/scene.js. The camera is moved with the mouse.
 */

// They are not in the bundle: the page loads them when they are needed, with the import map of index.html.
function load(file) {
    return () => import(/* @vite-ignore */ new URL(`js/renderers/${file}`, document.baseURI).href);
}

export const renderers = {
    'three-nodes': {
        label: 'Node material',
        target: 'three-nodes', // the one in EZShaderLib.targets that it understands
        fallback: 'three', // used if it can't start
        load: load('three-nodes.js'),
    },
    three: {
        label: 'Raw shader (expert)',
        target: 'three',
        load: load('three.js'),
    },
    ez: {
        label: 'ez-render',
        target: 'webgl',
        hidden: true,
        load: load('ez.js'),
    },
};

// The shader as the preview uses it: with the numbers of the nodes as uniforms, if the target can do it
export function createLive(target, shader) {
    return target.createLive ? target.createLive(shader) : shader;
}
