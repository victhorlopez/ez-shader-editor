Node-Based Shader Editor
=========

Node based Shader Editor in webGL done as my final degree's project, a demo can be checked online on http://victhorlopez.github.io/editor/.
Many thanks to my tutor, Javier Agenjo (https://github.com/jagenjo) who advised me throughout the entire project and also provided me with very useful libraries to develop this project.

 * Litegl.js(https://github.com/jagenjo/litegl.js) is a library that wraps WebGL to make it more user-friendly.
 * Litegraph.js(https://github.com/jagenjo/litegraph.js) is the core library of the project used to create graphs and nodes visually.

Using the materials in three.js
-----
The Export button opens a window with the files for [three.js](https://threejs.org), to look at them, copy them or download them. If there are several they go in a `.zip`. The kind is the one of "Export as", the arrow at the right of the button, and the preview uses the same code.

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

    const material = createMaterial(await loadTextures({ u_lee_texture: 'lee.jpg' }));
    scene.add(new THREE.Mesh(geometry, material));

Colors are calculated in linear light, like in three.js and most editors, so the same graph can look different as a raw shader. Images that are colors have to be converted, and the ones with data, like masks or roughness, can't be. The `color_space` property of the texture nodes says which one it is: Auto finds it in the connections, and Color and Data choose it.

The names of the textures are in the file. `loadTextures` is only there if the material has some. The global properties of the graph are in `material.uniforms`, like `material.uniforms.float_3.value = 1`.
It needs three.js r188 or later and `WebGPURenderer`, that uses WebGL 2 if there is no WebGPU. `WebGLRenderer` also works with [WebGLNodesHandler](https://github.com/mrdoob/three.js/blob/r188/examples/jsm/tsl/WebGLNodesHandler.js), but without transmission or refraction.

With `refraction`, what is behind the object is added to the albedo, like in the raw shader. If `transmission` is also connected it is the one of three.js, where the albedo tints what is behind.

**Raw shader (expert)** is a `RawShaderMaterial` with all the GLSL code, for `WebGLRenderer`. It has its own light, in its uniforms, so it ignores the ones of the scene.

Post-processes
-----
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

Making materials with an agent
-----
An agent, like ChatGPT or Claude, can make a material in the graph that is open. It uses the AI that the person already has, in its own chat, so the editor does not need a key or a server. The AI Agent button has the steps to connect each agent, and the Agent tab has ideas to copy and lists what the agent did, with an Undo.

It uses [WebMCP](https://developer.chrome.com/docs/ai/webmcp), with which a page gives tools to the agent of the browser:

 * ChatGPT: open the editor in the browser of its desktop app, with a Sol or Terra model, and ask for a material. Luna may not be able to use the tools of a page.
 * Claude Code: `claude mcp add --scope user shader-editor -- npx -y chrome-devtools-mcp@latest --categoryExperimentalWebmcp=true --chrome-arg=--enable-features=WebMCP`, start it again, and ask it to open the editor. It opens its own window of Chrome.
 * Codex CLI: the same with `codex mcp add shader-editor -- ...`, without `--scope user`.
 * Chrome: it is an experiment. The published editor already has the token of its origin trial, in `index.html`. A copy in another address needs its own, and for a local one there is `chrome://flags/#enable-webmcp-testing`.

The agent can read what each node does, change the graph, the light and the material, and see the result: `look_at_preview` describes the preview, and `look_at_nodes` the value of any node, to find in which step something goes wrong. The answers are text, with numbers and a small map of each image. The images are in the Agent tab, for the agents that can take a screenshot. `look_at_preview` can also look from another side, closer or with another mesh, and the person does not notice it.

`share_link` gives a link with the graph inside, and `save_graph` its file. When an agent opens another graph, the one that was there is kept in the browser, and the Agent tab can restore it.

Each call of `edit_graph` is one step for Undo. If one of its changes is not valid nothing is changed, and the error says why.

 * `src/agent/tools.js` has the tools. They do not know who is connected: only `webmcp.js` does.
 * `src/ui/agents.js` has the steps to connect each agent, that the AI Agent button shows.
 * What each node is for is in `src/litegraph/node_help.js` of ez-node-shaderlib. A new node has to be there. It is also seen in Node Details.

Your own model
-----
The arrow over the preview opens a `.glb` or an `.obj`, up to 50 MB, and they can also be dropped there. A `.glb` is joined in only one mesh, in the pose that it has without animations, centered and as big as the other meshes. Only its shape is used, not its materials. It has to be without compression (Draco or Meshopt), and with everything inside of the file.

The exported scene has the file of the model. Download asks if it has to be inside of the graph. Undo, the links and the graph that is kept in the browser do not have it.

Patterns
-----
The nodes of `procedural` do not need images. `Noise` and `Voronoi` use the texture coordinates if there is nothing connected, or a solid pattern with a position, and they only move with a `Time` connected. `HeightToNormal` makes the normal of Output from any height. `Stylized_water` is an example with the three.

`Noise` has three types: Smooth, Ridged, with bright lines like veins, and Turbulence, round like smoke. `Bricks`, `Checker`, `Dots` and `Hexagons` repeat in the texture coordinates, and give a mask and a random number for each cell. `Softness` makes their edges round, for `HeightToNormal`. `Shape` is only one circle, box, ring or polygon: with the `coordinate` of `Bricks` it is in each brick. `Brick_wall` and `Hex_panels` are examples.

`Waves` is the surface of the sea, for a flat mesh that looks up, like Floor or Pool. It adds up to 32 waves and gives how they move the vertices, for `vertex offset`, and their exact normal, that does not depend on how many vertices there are. `height` and `crest` are for the color and the foam. In a large sea `Variation` makes the waves different from one place to another, without it a pattern is seen from far. It is not in the post-processes, because it needs a mesh. `Ocean` is an example.

`Volume` is for clouds, smoke and nebulae: it goes through the mesh step by step, and what is connected to `density` and `color` is calculated in each step, and not on the surface. It only works in node materials, with Sphere or Cube and the camera outside. It has its own light, not the one of the scene, and `Light_steps` is how well the shadows inside are calculated. With 0 it has no light, for what shines. Use it in a Basic material with `blending` and `alpha_blended`. Inside of it `Noise` reads a pattern that is calculated only once, by the code itself, so an exported file needs no images. It repeats every 16 cells. `Nebula` is an example.

`Triplanar`, in `texture`, puts an image on the mesh from its three axes, so it needs no texture coordinates. It also does it with normal maps. `NormalBlend`, in `math`, joins two normals and keeps the details of both. `graphs/mossy_bricks.json`, that is not in the menu, is an example: the moss is where the bricks look up, and `RotateUV` turns its image.

The nodes of `color` work with the numbers that the material has. In node materials the colors are linear, so the lightness of `RGBToHSL` is not the one of an image editor.

`SceneDepth`, in `coordinates`, is the distance from the surface to what is seen behind it: with it water can be clear at the shore and dark where it is deep. The material has to be drawn after the rest of the scene, and the exported one already is. It only works in node materials with `WebGPURenderer`: in the raw shader it is always far. The Pool button of the preview has something to see through the water.
Its `mode` can also give the distance from the camera to what is behind, in the units of the scene (`From camera`) or from 0 to 1 between its near and far planes (`Camera 0-1`).

`VertexPositionLocal`, in `coordinates`, is the position in the space of the object, so a pattern made with it moves with the object. `VertexPositionWS` is the one in the world. `Wobbly_ball` uses the first one to move the vertices of a sphere.

Materials inside other graphs
-----
Any graph can be a node of another one. Drag `Material` from the palette and choose its `graph` in Node Details, or with a double click on the node: one of the examples, or "From file..." for one that you saved. It can be changed for another one at any time. `Lava_rock` is an example: stones with lava in their cracks. `Reactor_core`, `Solar_core`, `Toxic_core` and `Warp_core` are the same two materials, `Plasma` and `Armor_panels`, with other colors and another mask. `Water_core` has `Cartoon_water` in the place of `Plasma`.

 * Its output `material` has everything, for the `material` input of Output or for `MaterialMix`. The others are the inputs that its Output node uses. What is connected to another input of Output replaces the one of the material.
 * `MaterialMix` goes from one material to another with a mask. If only one of them uses an input, the other has its default value. `refraction` is the exception: with it the whole object is seen as glass.
 * `UVs` replaces the texture coordinates of the material, keeping their tiling. What it makes from positions does not change.
 * The global nodes of the material are the properties of the node, and each node has its own values. They are also in `material.uniforms` of the exported file, with names like `float_Lava_Inner_speed`.
 * Only `Number`, `Color`, `ConstVec2`, `ConstVec3`, `ConstVec4` and the images can be global. For the `Scale` of a pattern, multiply its coordinate by a global `Number`, like `Size` in `Plasma`.

In the generated code each material is a function, like `material_Lava`, that returns what is used of it. If it has a normal that the rest of the material reads, that is another function, `material_Lava_normal`.

The graph saves a copy of the material, so it also works in another computer, and it does not change if the original does. In the menu of the node, "Update" reads the original again, and "Turn into nodes" replaces the node by the ones of the material, to edit them.

The mesh, the light, the `instances` and the kind of material (Standard, Phong...) are the ones of the graph that is open. If that kind does not have an input, like `specular` in Standard, what the material has there is not used.

Nodes that save work
-----
- `Gradient`: a color for each position, up to 6. Its output `value` is how bright the color is, as a number.
- `Remap`: changes the range of a value, like from -1..1 to 0..1. `OneMinus` turns it around.
- `PingPong`: goes up to a value and back. With `Time` it is an animation without jumps.
- `Random`: a random number for each number, like the one of `InstanceID`.
- `ColorOverflow`: the colors that are too bright become white, like something very hot. See `Lava`.
- `Lines`: a thin line at each integer, with the same width at any distance.
- `NormalLocal`: the normal of the mesh, that `vertex offset` does not change. In a sphere it is the direction from the center.
- `InstanceGrid`: places the copies of the mesh in a grid.
- `InfiniteFloor`: places the copies of a flat mesh so they reach the horizon, around the camera. With 5 `Copies` the Output needs 25 `instances`. What is drawn on it, like `Waves`, has to use its `position`. `Ocean` is an example.

Moving the vertices
-----
A number connected to `vertex offset` moves each vertex along its normal. A vec3 moves it in any direction, in the space of the object.

To draw many copies of the mesh, write how many in the `instances` property of the Output node. They are all in the same place until the graph moves them with `InstanceID`, that is the number of each one: see `Instancing_grid` and `Grass`. The exported file says how to make the `InstancedMesh`. It does not work in WebGL 1, where `InstanceID` is always 0.

Big graphs
-----
The buttons over the graph, and their keys:

 * See everything, or only the selected nodes (F).
 * Reorganize: places the nodes in columns, that end in Output. The ones of a group stay in it. A graph that is opened is also reorganized and centered, but not the one of the last visit, that comes back as it was. `src/litegraph/graph_layout.js` of ez-node-shaderlib has how.
 * Show all wires: the links of `Time`, `TextureCoords`, the positions, the normals and the camera are drawn as a small label in the input, because they are used everywhere and cross the others. Select one of their nodes to see its links, or press this button to see them all. It only changes how they are drawn, see `src/litegraph/link_chips.js` of ez-node-shaderlib.
 * Find a node by its title, its type or its global name (Ctrl+F). Enter goes to the next one.

`Reroute`, in `tools`, is a point of a link, to take it around other nodes. Click the point in the middle of a link and choose "Add Reroute". It is for any type, also materials, and the shader is the same without it.

Undo, and the graphs that are saved
-----
Ctrl+Z undoes and Ctrl+Shift+Z (or Ctrl+Y) does it again, up to 100 steps, also the properties, the light and opening another graph. `src/editor/history.js` looks at the whole graph after anything that could change it, so new features do not have to do anything for this.

The last graph that was changed is also kept in the browser. In the next visit a message offers to restore it.

Each saved graph has its `format`, a whole number that is in `src/editor/format.js`:

 * It only goes up when the editors from before would read the graph wrong, and then the same file needs the function that changes the previous format. A new node does not change it.
 * With the format 2 the post-process is in `post_process`, and the rest of the file is the material. A file of `kind` postprocess has only a post-process, like the examples. The ones from before could have a list of them: the first one that is on is used, and the editor says which ones are not.
 * A graph with a newer format, or with nodes that this editor does not have, is not opened, and the message says why.
 * The graphs without it are 0, and they are always opened. `version` is the one of litegraph, it is not used.

Sharing a graph
-----
The Share button copies a link with the whole graph inside. Opening it, or pasting it in the Load window, opens the graph. It is the JSON of the graph, compressed and in base64, after the `#` of the address: no server keeps it, and its `format` says if this editor can open it. `src/editor/share.js` has how.

 * Images: only the ones that come with the editor, those of `list.txt`. Share says which ones are not in the link before copying it, and who opens it sees them as a plain texture. The addresses inside a link are never used.
 * Your model is not in the link either, it opens with Lee.

Looking at the values
-----
The mouse over the preview of a node says the exact color of that pixel, from 0 to 255, as it is seen on the screen. `Material` and `MaterialMix` show the whole material on a sphere, with the light of the scene. `SceneDistance` and `SceneDepth`, with `From camera`, go from black, near, to white, far: only in their own image, what they give are still units of the scene. In node materials, the two buttons over the preview with a light bulb and a cloud turn off the light and the environment. They do not change the graph or the file that is exported.

The light
-----
The environment is what the material reflects. It is in Properties, Environment. `studio`, `sunset` and `overcast` also have a `.hdr`, with the real strength of their lights, so metals, glass and car paint look much better. It is loaded only when it is chosen. The raw shader can't use it, and has a normal image of the same place.

`environment_intensity` and `environment_rotation` are how strong it is and where it looks at, in degrees. `tone_mapping` keeps the detail of what is brighter than white. It is `None` by default, so the colors are the exact ones of the graph. They are saved with the graph, and the exported scene and React project have them. They only work with node materials.

To add another one, put `name.jpg`, a cubemap, `thumb_name.jpg` and `name.hdr` in `assets/textures/cubemap`, and its name in `list.txt` and in `hdr_environments` of `src/editor/assets.js`.

Credits
-----
If a graph is based on the work of someone else, select the Output node and write its address in `based_on`. It is saved in the file of the graph, and shown over the preview when the graph is opened.

The `.hdr` environments are from [Poly Haven](https://polyhaven.com), that gives them to everyone with the license [CC0](https://polyhaven.com/license): `studio` is [studio_small_08](https://polyhaven.com/a/studio_small_08), `sunset` is [venice_sunset](https://polyhaven.com/a/venice_sunset) and `overcast` is [overcast_soil_puresky](https://polyhaven.com/a/overcast_soil_puresky). `studio` and `overcast` are half as bright as the original ones.

`Car_paint` and `Carbon_fiber` are based on the [clearcoat example](https://github.com/mrdoob/three.js/blob/master/examples/webgpu_clearcoat.html) of three.js. `carbon.png` and `carbon_normal.png` come from its repository, and `flakes_normal.png` was made with the algorithm of its [FlakesTexture](https://github.com/mrdoob/three.js/blob/master/examples/jsm/textures/FlakesTexture.js). This is its license:

> The MIT License
>
> Copyright (c) 2010-2026 three.js authors
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Renderers and targets
-----
Each option of "Export as" is a renderer, that draws the preview, with its target, that is how its code is written. [ez-render](https://github.com/victhorlopez/ez-render) is hidden, but `?renderer=ez` in the address still opens it.
`?backend=webgl` draws the node materials without WebGPU.

Each node shows an image of its value: a square, or a sphere if it depends on the mesh or the camera. What depends on `SceneDepth` is drawn in the scene of the preview, seen by its camera. In the editor the numbers and colors of the nodes are uniforms, so they can be changed without compiling again, and other changes are compiled while the previous result is still seen. The code that is shown and exported has the numbers as they are. The eye in its title hides it, and that is saved with the graph. The Previews button hides all of them.
`src/editor/previews.js` decides which ones are made again, and the renderer draws them in the canvas of the preview. ez-render does not have them.

To add a renderer, write a file in `js/renderers` and add it to `src/editor/renderers.js`, that explains what it has to do.
Only the files in `js/renderers` can use an engine: the rest of the editor does not know which one is running.
To add a target, write a file in `src/targets` of ez-node-shaderlib. `glsl.js` explains what it needs.

three.js is in `js/external/three`, without changes. It comes from npm, and its version is the one in `package.json`.

Structure of the editor
-----
 * `src/editor`: the graph, compiling, files, textures and the choice of renderer. It does not know about the UI: it only notifies that something changed. `editor.js` connects its parts, that are used directly (`editor.files.openLink()`), and says what each one does. The settings of the light and the material, and the meshes, are in `scene.js`.
 * `src/agent`: what an agent can do, with the parts of the editor.
 * `src/ui`: the UI, made with React and Tailwind. It uses the parts of the editor and draws its state again when notified. Every button and shortcut is in `commands.js`, and every window in `popups/index.js`. The colors and fonts are in `theme.css`, and the generic controls in `controls`.
 * `js/renderers`: the engines of the preview, loaded only when they are used.

`npm run build` makes `js/editor.bundle.js` and `css/editor.css` from `src`, so don't edit those two. They are not in git.
`npm run watch` builds them again with each change.

Building
-----
`three`, `litegraph.js`, `gl-matrix.js`, `ez-node-shaderlib.*.js` and `ez.render.js` in `js/external`, and `litegraph.css` in `css/external`, are copied by the build, so don't edit them there.
three.js comes from npm, `gl-matrix.js` from ez-render, and the other sources are git submodules in `libs`:

 * [ez-node-shaderlib](https://github.com/victhorlopez/ez-node-shaderlib): writes the code of the shaders, and has the nodes.
 * [ez-render](https://github.com/victhorlopez/ez-render)
 * [litegraph.js](https://github.com/jagenjo/litegraph.js): the original library, without changes.

Get them with `git clone --recurse-submodules`, or in an existing clone:

    git submodule sync
    git submodule update --init

Edit the `src` folders of the first two, or the one of the editor, then run this here (needs Node.js):

    npm install
    npm run build

It builds both libraries, copies everything to `js/external` and `css/external`, and builds the editor. None of those files is in git, so run it after cloning and after each pull. `npm test` does it too.
The site is built in the same way when it is deployed, by the workflow of [victhorlopez.github.io](https://github.com/victhorlopez/victhorlopez.github.io).

Each library has its own `build.mjs`, that also works without the editor. `ez-node-shaderlib` is made of modules: a file has to import what it uses, and a new node goes in `src/litegraph/nodes/index.js`. New source files of `ez-render` must be added to the list of its `build.mjs`.

The import map of `index.html` says where `ez-node-shaderlib` and three.js are, so they are not in the bundle. `npm run lint` finds the names that are used and not imported, that the build does not notice. `npm test` does it too.

To save a library change, check out its main branch inside its `libs` folder, commit and push there first, then commit the updated `libs` entry here.

Updating three.js
-----
Its version is exact, so it only changes when you ask for it:

    npm install --save-dev --save-exact three@latest
    npm run build
    npm test

If the editor starts using another addon, add its file to the list in `build.mjs`.

Updating litegraph.js
-----
The graph, the canvas and the nodes of the editor inherit from its classes, they are in `src/litegraph` of ez-node-shaderlib. To get the latest version, inside `libs/litegraph.js`:

    git fetch https://github.com/jagenjo/litegraph.js.git master
    git checkout FETCH_HEAD

Then run `npm run build` and `npm test` here.

Examples of the Load menu
-----
They are the graphs listed in `graphs/catalog/list.json`. Each one has:

 * `kind`: `material`, or `demo` if it is more a scene than a material, like `Grass`. Demos are hidden when choosing the graph of a `Material` node, until "Show demos" is checked.
 * `category`: only one, from the list in `catalog.mjs`. They are the buttons of the menu, and the ones without examples are not shown.
 * `tags`: any other words to find it with the search.

A material can also have its own post-process, like `Nebula`: save it with Download, with both graphs. For an example that is only a post-process, save only what is in `post_process`.

Do not write there what the graph already says: its type (Physical, Standard...) and if it is animated, transparent, displaced... `npm run build` reads that from the graph and writes everything in `graphs/catalog/catalog.json`, so build again after changing an example.

When you add or change one, make its image again (needs `npm install` and Chrome):

    npm run thumbnails -- lava

Without a name it makes all of them. They are saved in `graphs/thumbs`.

Testing
-----
The tests drive the real editor in Chrome, which must be installed:

    npm install
    npm test

Everything is tested with each renderer, and the node materials with and without WebGPU. To use only one: `npx playwright test --project=nodes`.

Each worker has only one page, where the editor starts again for each test, because loading it is most of the time. If a test changes something of the page that is not of the editor, like a prototype of the browser, set `shared.must_load = true`: see `SharedPage` in `tests/editor.mjs`.
`tests/materials.spec.mjs` uses the exported materials in a scene without the editor.
They check that every graph in `graphs` still generates the same shader, that every node in the palette compiles, and that building a graph by hand works.
If you change the generated code on purpose, run `npx playwright test --update-snapshots` and review the changes in `tests/snapshots`.
Known bugs are tests marked with `test.fail`: they start failing once the bug is fixed, and then the mark can be removed.

Other libraries
-----
The project includes some other libraries to fulfill other requirements

 For the UI:
 * React (https://react.dev)
 * Tailwind CSS (https://tailwindcss.com)
 For the icons:
 * Font-awesome: (http://fortawesome.github.io/Font-Awesome/)

 Assets 
-----
The assets for the project all are extracted from the following links.

* http://artsaucebyjesse.blogspot.com.es/2015/02/zbrush-tiling-seamless-texture.html
* http://graphics.cs.williams.edu/data/meshes.xml
* https://forums.epicgames.com/threads/506748-My-skies-and-and-cliff-textures-(large-images
* http://www.humus.name/index.php?page=Textures
* https://github.com/AcademySoftwareFoundation/MaterialX/tree/main/resources/Geometry (the shader ball)
* http://irrlicht.sourceforge.net/forum//viewtopic.php?t=21057
* http://unigine.com/articles/130605-procedural-content-generation/