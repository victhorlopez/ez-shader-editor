# Using the editor

The icons of the left open and close a drawer: Nodes, Material and Agent. Drag a node from there to the graph, or search it by its name with a double click on the graph, or with Tab after a click on it. Under the preview are the properties of the node that is selected, and a link to its page of the documentation. The mouse over an input, an output or the name of a property says what it is for.

## Your own model

"Open your model...", at the end of the list of meshes over the preview, opens a `.glb` or an `.obj`, up to 50 MB, and they can also be dropped there. A `.glb` is joined in only one mesh, in the pose that it has without animations, centered and as big as the other meshes. Only its shape is used, not its materials. It has to be without compression (Draco or Meshopt), and with everything inside of the file.

The exported scene has the file of the model. "Graph file", in Export, asks if it has to be inside of the graph. Undo, the links and the graph that is kept in the browser do not have it.

## Patterns

The nodes of `procedural` do not need images. `Noise` and `Voronoi` use the texture coordinates if there is nothing connected, or a solid pattern with a position, and they only move with a `Time` connected. `HeightToNormal` makes the normal of Output from any height. `Stylized_water` is an example with the three.

`Noise` has three types: Smooth, Ridged, with bright lines like veins, and Turbulence, round like smoke. `Bricks`, `Checker`, `Dots` and `Hexagons` repeat in the texture coordinates, and give a mask and a random number for each cell. `Softness` makes their edges round, for `HeightToNormal`. `Shape` is only one circle, box, ring or polygon: with the `coordinate` of `Bricks` it is in each brick. `Brick_wall` and `Hex_panels` are examples.

`Waves` is the surface of the sea, for a flat mesh that looks up, like Floor or Pool. It adds up to 32 waves and gives how they move the vertices, for `vertex offset`, and their exact normal, that does not depend on how many vertices there are. `height` and `crest` are for the color and the foam. In a large sea `Variation` makes the waves different from one place to another, without it a pattern is seen from far. It is not in the post-processes, because it needs a mesh. `Ocean` is an example.

`Volume` is for clouds, smoke and nebulae: it goes through the mesh step by step, and what is connected to `density` and `color` is calculated in each step, and not on the surface. It only works in node materials, with Sphere or Cube and the camera outside. It has its own light, not the one of the scene, and `Light_steps` is how well the shadows inside are calculated. With 0 it has no light, for what shines. Use it in a Basic material with `blending` and `alpha_blended`. Inside of it `Noise` reads a pattern that is calculated only once, by the code itself, so an exported file needs no images. It repeats every 16 cells. `Nebula` and `Explosion` are examples. With `Refraction` the ray bends when it enters, like in glass: `Galaxy_marble` has its color multiplied by its alpha in the emission of a black Physical material, and `Deep_ice` the same in one with transmission, so what is behind is also seen.

`InsidePosition`, in `coordinates`, is the position of what is seen at some depth under the surface: with it as the coordinate of a pattern, the pattern is inside. The stars of `Galaxy_marble` are an example. `Interior` draws a room behind each window of a Cube, without more geometry. Its rooms are in a grid, so a building can be made taller or moved if it is by whole rooms,. `Gem` follows the light inside of the mesh Cut stone, and gives where each color comes from, to read a cubemap: `Diamond` is an example. `sharp` in `TextureSampleCube` takes away the lines between its sides. The sides of that stone are in the node and in the mesh, so it only works with it. The three also work in the raw shader.

`Gravity` in `Volume` is the radius of a black hole in the center of a Sphere, that bends the ray around it, and `GravityLens` gives where the light of what is behind comes from, with the same value. `Black_hole` has both: a flat disc of gas, and stars. `Raindrops` makes the drops of a wet glass: its `offset` is added to the coordinates of what is seen through them, as in `Rainy_window`. It also works in a post-process.

`Triplanar`, in `texture`, puts an image on the mesh from its three axes, so it needs no texture coordinates. It also does it with normal maps. `NormalBlend`, in `math`, joins two normals and keeps the details of both. `graphs/mossy_bricks.json`, that is not in the menu, is an example: the moss is where the bricks look up, and `RotateUV` turns its image.

The nodes of `color` work with the numbers that the material has. In node materials the colors are linear, so the lightness of `RGBToHSL` is not the one of an image editor.

`SceneDepth`, in `coordinates`, is the distance from the surface to what is seen behind it: with it water can be clear at the shore and dark where it is deep. The material has to be drawn after the rest of the scene, and the exported one already is. It only works in node materials with `WebGPURenderer`: in the raw shader it is always far. The Pool button of the preview has something to see through the water.
Its `mode` can also give the distance from the camera to what is behind, in the units of the scene (`From camera`) or from 0 to 1 between its near and far planes (`Camera 0-1`).

`VertexPositionLocal`, in `coordinates`, is the position in the space of the object, so a pattern made with it moves with the object. `VertexPositionWS` is the one in the world. `Wobbly_ball` uses the first one to move the vertices of a sphere.

## Materials inside other graphs

Any graph can be a node of another one. Drag `Material` from Nodes and choose its `graph` in the details of the node, under the preview, or with a double click on the node: one of the examples, or "From file..." for one that you saved. It can be changed for another one at any time. `Lava_rock` is an example: stones with lava in their cracks. `Reactor_core`, `Solar_core`, `Toxic_core` and `Warp_core` are the same two materials, `Plasma` and `Armor_panels`, with other colors and another mask. `Water_core` has `Cartoon_water` in the place of `Plasma`.

 * Its output `material` has everything, for the `material` input of Output or for `MaterialMix`. The others are the inputs that its Output node uses. What is connected to another input of Output replaces the one of the material.
 * `MaterialMix` goes from one material to another with a mask. If only one of them uses an input, the other has its default value. `refraction` is the exception: with it the whole object is seen as glass.
 * `UVs` replaces the texture coordinates of the material, keeping their tiling. What it makes from positions does not change.
 * The global nodes of the material are the properties of the node, and each node has its own values. They are also in `material.uniforms` of the exported file, with names like `float_Lava_Inner_speed`.
 * Only `Number`, `Color`, `ConstVec2`, `ConstVec3`, `ConstVec4` and the images can be global. For the `Scale` of a pattern, multiply its coordinate by a global `Number`, like `Size` in `Plasma`.

In the generated code each material is a function, like `material_Lava`, that returns what is used of it. If it has a normal that the rest of the material reads, that is another function, `material_Lava_normal`.

The graph saves a copy of the material, so it also works in another computer, and it does not change if the original does. In the menu of the node, "Update" reads the original again, and "Turn into nodes" replaces the node by the ones of the material, to edit them.

The mesh, the light, the `instances` and the kind of material (Standard, Phong...) are the ones of the graph that is open. If that kind does not have an input, like `specular` in Standard, what the material has there is not used.

## Nodes that save work

- `Gradient`: a color for each position, up to 6. Its output `value` is how bright the color is, as a number.
- `Remap`: changes the range of a value, like from -1..1 to 0..1. `OneMinus` turns it around.
- `PingPong`: goes up to a value and back. With `Time` it is an animation without jumps.
- `Random`: a random number for each number, like the one of `InstanceID`.
- `ColorOverflow`: the colors that are too bright become white, like something very hot. See `Lava`.
- `Lines`: a thin line at each integer, with the same width at any distance.
- `NormalLocal`: the normal of the mesh, that `vertex offset` does not change. In a sphere it is the direction from the center.
- `InstanceGrid`: places the copies of the mesh in a grid.
- `InfiniteFloor`: places the copies of a flat mesh so they reach the horizon, around the camera. With 5 `Copies` the Output needs 25 `instances`. What is drawn on it, like `Waves`, has to use its `position`. `Ocean` is an example.

## Moving the vertices

A number connected to `vertex offset` moves each vertex along its normal. A vec3 moves it in any direction, in the space of the object.

To draw many copies of the mesh, write how many in the `instances` property of the Output node. They are all in the same place until the graph moves them with `InstanceID`, that is the number of each one: see `Instancing_grid` and `Grass`. The exported file says how to make the `InstancedMesh`.

## Big graphs

The buttons over the graph, and their keys:

 * See everything, or only the selected nodes (F).
 * Reorganize: places the nodes in columns, that end in Output. The ones of a group stay in it. A graph that is opened is also reorganized and centered, but not the one of the last visit, that comes back as it was. `src/litegraph/graph_layout.js` of ez-node-shaderlib has how.
 * Show all wires: the links of `Time`, `TextureCoords`, the positions, the normals and the camera are drawn as a small label in the input, because they are used everywhere and cross the others. Select one of their nodes to see its links, or press this button to see them all. It only changes how they are drawn, see `src/litegraph/link_chips.js` of ez-node-shaderlib.
 * Find a node by its title, its type or its global name (Ctrl+F). Enter goes to the next one.

`Reroute`, in `tools`, is a point of a link, to take it around other nodes. Click the point in the middle of a link and choose "Add Reroute". It is for any type, also materials, and the shader is the same without it.

## Undo, and the graphs that are saved

Ctrl+Z undoes and Ctrl+Shift+Z (or Ctrl+Y) does it again, up to 100 steps, also the properties, the light and opening another graph. `src/editor/history.js` looks at the whole graph after anything that could change it, so new features do not have to do anything for this.

Save, in the menu (Ctrl+S, or a click on the name of the graph), keeps the graph in the browser with a name, and Load shows these graphs above the examples, where they can also be deleted. They are in the `localStorage` of the page, that has about 5 MB, and they are lost if the data of the browser is deleted: use "Graph file" in Export to have a file. Your own model is not in them. `src/editor/saved.js` has how.

The last graph that was changed is also kept in the browser. In the next visit a message offers to restore it. Each tab also has its own copy, with its address: going back to the editor from another page, or loading it again, opens the graph as it was. `src/editor/autosave.js` has how.

Each saved graph has its `format`, a whole number that is in `src/editor/format.js`:

 * It only goes up when the editors from before would read the graph wrong, and then the same file needs the function that changes the previous format. A new node does not change it.
 * With the format 2 the post-process is in `post_process`, and the rest of the file is the material. A file of `kind` postprocess has only a post-process, like the examples. The ones from before could have a list of them: the first one that is on is used, and the editor says which ones are not.
 * A graph with a newer format, or with nodes that this editor does not have, is not opened, and the message says why.
 * The graphs without it are 0, and they are always opened. `version` is the one of litegraph, it is not used.

## Sharing a graph

"Copy link", in Export, copies a link with the whole graph inside. Opening it, or pasting it in the Load window, opens the graph. It is the JSON of the graph, compressed and in base64, after the `#` of the address: no server keeps it, and its `format` says if this editor can open it. `src/editor/share.js` has how.

 * Images: only the ones that come with the editor, those of `list.txt`. It says which ones are not in the link before copying it, and who opens it sees them as a plain texture. The addresses inside a link are never used.
 * Your model is not in the link either, it opens with a sphere.

## Publishing in the gallery

The Publish button shares the graph in the gallery, with an image of the preview. It needs sign-in, and the graph waits in the tab while the person is in the page of GitHub or Google. `?creation=` with the id of a material opens it.

 * The code that talks to the backend is in `src/gallery/`. The gallery, that is not in this repository, uses the same files. `settings.js` says where the backend is, and without one the button is not there. `src/editor/gallery.js` has the rest.
 * The graph keeps in `creation` the id of the material that it was opened from. So publishing it again is another version if it is of the same person, and a remix if it is not. The remix has the address of the other one in `based_on`.
 * As in a link, it only has the images and the models that come with the editor. With others it can't be published.
 * To try it in your computer, you need the backend and the gallery, that are private: start `ez-backend`, and then `npm run dev:backend` in `ez-gallery`, with `EDITOR_DIR` in the folder of this editor.

## Looking at the values

The mouse over the preview of a node says the exact color of that pixel, from 0 to 255, as it is seen on the screen. `Material` and `MaterialMix` show the whole material on a sphere, with the light of the scene. `SceneDistance` and `SceneDepth`, with `From camera`, go from black, near, to white, far: only in their own image, what they give are still units of the scene. In node materials, the settings of the preview can turn off the light and the environment. They do not change the graph or the file that is exported.

## The light

The environment is what the material reflects. It is in the settings of the preview, the button with a gear. `studio`, `sunset` and `overcast` also have a `.hdr`, with the real strength of their lights, so metals, glass and car paint look much better. It is loaded only when it is chosen. The raw shader can't use it, and has a normal image of the same place.

`environment_intensity` and `environment_rotation` are how strong it is and where it looks at, in degrees. `tone_mapping` keeps the detail of what is brighter than white. It is `None` by default, so the colors are the exact ones of the graph. They are saved with the graph, and the exported scene and React project have them. They only work with node materials.

To add another one, put `name.jpg`, a cubemap, `thumb_name.jpg` and `name.hdr` in `assets/textures/cubemap`, and its name in `list.txt` and in `hdr_environments` of `src/editor/assets.js`.
