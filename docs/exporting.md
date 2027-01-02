# Exporting materials and post-processes

## Using the materials in three.js

The Export button opens a window with the files for [three.js](https://threejs.org), to look at them, copy them or download them. If there are several they go in a `.zip`. The preview uses the same code as the "Kind" that is chosen there. The window also has the file of the graph and its link, to open it again in the editor.

 * **Material** is only the material, to use it in your own scene. With `Images`, `textures.js` has their addresses: `createMaterial(await loadTextures(urls))`.
 * **React component** is the material for [React Three Fiber](https://r3f.docs.pmnd.rs) 9: `<mesh><sphereGeometry /><GraphMaterial /></mesh>`. Node materials need `WebGPURenderer` in the `gl` of `<Canvas>`. With `npm project`, `App.jsx` and `stage.js` are an example of it.
 * **Scene** is the whole preview, as a page that runs: three.js, the mesh, the lights, the camera as it is now, and the environment and the mouse controls if they are checked. It needs a local server, like `npx serve`. `npm project` makes it for Vite, without it three.js comes from a CDN.
 * **3D model (.glb)** is the mesh with the material in images, for programs like Blender, Unity or Godot. Only with node materials. A `.glb` does not have shaders, so nothing moves, and what depends on the point of view is fixed. The window says what is not the same in each graph.

`All in one file` puts the images inside of the code. A scene is then an `index.html` that opens with a double click. `Graph` adds the graph, to open it again in the editor.
`Open in StackBlitz` runs a scene or a React component in another page. It sends the code, the images and the mesh to [StackBlitz](https://stackblitz.com), up to 8 MB.

How it is made, in `src/editor/export`:

 * `formats.js` has what can be exported, and its choices. `destinations.js` has where the files go. A new one is another entry there, the window finds it.
 * `writers` has the code of each framework. What is different in each renderer is written by it, in `js/renderers`: `stage.js`, with the lights, the environment and the renderer, and the `.glb`, in `three-glb.js`.
 * The meshes of `js/renderers/meshes` are the ones of the preview. The export has the same files.

**Node material** is a normal material of three.js, so it works with the lights, shadows, fog and environment of your scene. The `material` property of the Output node chooses which one: Standard, Physical, Subsurface, Phong, Lambert, Toon or Basic. Node Details shows the properties of Output when no other node is selected. The Output node shows only the inputs that it uses. If something is connected to another one, it stays there dimmed.

    import * as THREE from 'three/webgpu';
    import { createMaterial, loadTextures } from './material.three.js';

    const material = createMaterial(await loadTextures({ u_snow_texture: 'snow.jpg' }));
    scene.add(new THREE.Mesh(geometry, material));

Colors are calculated in linear light, like in three.js and most editors, so the same graph can look different as a raw shader. Images that are colors have to be converted, and the ones with data, like masks or roughness, can't be. The `color_space` property of the texture nodes says which one it is: Auto finds it in the connections, and Color and Data choose it.

The names of the textures are in the file. `loadTextures` is only there if the material has some. The global properties of the graph are in `material.uniforms`, like `material.uniforms.float_3.value = 1`.
It needs three.js r188 or later and `WebGPURenderer`, that uses WebGL 2 if there is no WebGPU. `WebGLRenderer` also works with [WebGLNodesHandler](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/tsl/WebGLNodesHandler.js), but without transmission or refraction.

With `refraction`, what is behind the object is added to the albedo, like in the raw shader. If `transmission` is also connected it is the one of three.js, where the albedo tints what is behind.

**Raw shader (expert)** is a `RawShaderMaterial` with all the GLSL code, for `WebGLRenderer`. It has its own light, in its uniforms, so it ignores the ones of the scene.

## Post-processes

A post-process changes the image of the whole scene, like an outline or a vignette. Each document has two graphs, in the tabs Graph and Post-FX Graph: the material, and the post-process that is drawn over it. A new one only has the scene connected to ScreenOutput, that changes nothing, and then it is not drawn. New can start only this graph again, and the post-processes of Load replace it: the material stays. In Load, `Replace` chooses if both graphs are replaced or only one of them, also from a file or a link. Each example says which ones it has. Nebula has both.

 * Its output is ScreenOutput. SceneColor and SceneDistance read the image and how far each pixel is, also in other places with their UVs, and ScreenSize helps to move by pixels. The nodes that need a mesh, like its normals, are not in its palette.
 * Blur, Bloom, AmbientOcclusion, DepthOfField, ToneMapping and Antialiasing are the effects that come with three.js. Each one can read what other nodes give.
 * ToneMapping chooses what happens before and after it: light before, and the colors of the screen after. With it the tone mapping of the scene is not used, so it should be only once.

They only work with node materials. What Export gives when the post-process changes something:

 * **Material** is `material.three.js`, and with the choice `Post-process` also `postprocess.js`.
 * **Post-process** is only `postprocess.js`, for your own scene. It does not need the materials of the editor. It needs `WebGPURenderer`.

       import { createPostProcessPipeline } from './postprocess.js';

       const pipeline = createPostProcessPipeline(renderer, scene, camera);
       renderer.setAnimationLoop(() => pipeline.render()); // and not renderer.render(scene, camera)

   If you already have a `RenderPipeline`, `createPostProcess(scenePass, camera, { color })` gives its node, where `color` is the image that it changes, like another effect. If the graph reads the distance, the pass needs `{ samples: 0 }`: the file says it. With ToneMapping the renderer must not have its own, and that pipeline needs `renderer.toneMapping = THREE.NoToneMapping`.

   The effects of three.js are imported from `three/addons`, so the page needs it next to `three/webgpu` and `three/tsl`. With npm it is already in `three`.
 * **React post-process** is `<GraphPostProcess />`, anywhere inside of the `<Canvas>`.
 * **Scene**, and the `npm project` of a React component, are the whole preview with both.

The choice `Post-process` leaves it out. A `.glb` can't have it. The choice `Graph` adds the file of the editor, that has both graphs.

In three.js the effects can be anywhere in the graph. In engines like Unity, Unreal or Godot they are settings of a volume, and always in the same order: AmbientOcclusion, DepthOfField, Bloom, ToneMapping and Antialiasing. The other nodes, and Blur, can only go before all of them or after all of them. There is no export for those engines yet, but Node Details says it when an effect is in a place that they do not have.

To add an effect, register its node with `registerEffectNode`: it only has the name of the effect and its settings. Each target says in `screen_effects` which ones it has and writes them in `screenEffect`. If it does not have one, the graph has an error with the name of the node.

What kinds of graphs there are, and which nodes each one accepts, is in `src/litegraph/graph_kinds.js` of ez-node-shaderlib. `js/renderers/three-post.js` draws them. In the editor there are always two `ShaderGraph` and only one canvas, that shows the active one: see `src/editor/graphs.js`.
