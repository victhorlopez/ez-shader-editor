# Node Based Shader Editor for three.js

A free and open source shader graph editor that runs in the browser. Connect nodes to make a material, see it at once in WebGPU or WebGL, and use it in your own [three.js](https://threejs.org) scene. There is nothing to install and no account.

**[Open the editor](https://victhorlopez.github.io/editor/)** · [See all the materials](https://victhorlopez.github.io/editor/materials.html) · [About](https://victhorlopez.github.io/editor/about.html)

[![The shader editor, with the preview of a material next to its graph of nodes](img/demo.jpg)](https://victhorlopez.github.io/editor/)

- **Made with nodes:** noise, patterns, waves, volumes, textures, and other materials as nodes.
- **Exports** TSL node materials, GLSL shaders, React Three Fiber components, whole scenes and `.glb` models.
- **Post-processes:** bloom, depth of field, outlines and your own effects, in the same document.
- **AI agents:** ChatGPT, Claude and others can build the graph that is open, with no key.

## Quick start

1. Open [an example](#materials-you-can-make), or start with an empty graph.
2. Connect nodes to the inputs of Output, like `albedo`, `roughness` or `normal`.
3. Press Export, and use the file in your scene:

```js
import * as THREE from 'three/webgpu';
import { createMaterial } from './material.three.js';

scene.add(new THREE.Mesh(geometry, createMaterial()));
```

Node materials need three.js r188 or later and `WebGPURenderer`, that uses WebGL 2 if there is no WebGPU. If the material has images, see [how to load them](docs/exporting.md).

## Materials you can make

Each example opens in the editor, to see how it is made and change it.

<!-- materials: made by npm run build, see materials-page.mjs -->

### Metal

Metals reflect the environment, tinted with their color. What changes from one to another is mostly the color, the roughness and the wear.

<a href="https://victhorlopez.github.io/editor/?graph=gold.json"><img src="graphs/thumbs/gold.webp" width="96" height="96" alt="Gold material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=copper.json"><img src="graphs/thumbs/copper.webp" width="96" height="96" alt="Copper material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=chrome.json"><img src="graphs/thumbs/chrome.webp" width="96" height="96" alt="Chrome material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=brushed_metal.json"><img src="graphs/thumbs/brushed_metal.webp" width="96" height="96" alt="Brushed metal material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=liquid_oil.json"><img src="graphs/thumbs/liquid_oil.webp" width="96" height="96" alt="Liquid oil material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=armor_panels.json"><img src="graphs/thumbs/armor_panels.webp" width="96" height="96" alt="Armor panels material"></a>

- [Gold](https://victhorlopez.github.io/editor/?graph=gold.json): Polished gold with small changes in its color and roughness.
- [Copper](https://victhorlopez.github.io/editor/?graph=copper.json): Worn copper with green patina, which is rougher and not metallic.
- [Chrome](https://victhorlopez.github.io/editor/?graph=chrome.json): A clean chrome mirror, made with only a color, metalness and roughness.
- [Brushed metal](https://victhorlopez.github.io/editor/?graph=brushed_metal.json): Steel or aluminium with fine scratches in one direction.
- [Liquid oil](https://victhorlopez.github.io/editor/?graph=liquid_oil.json): Black liquid metal that moves and has the rainbow colors of petrol.
- [Armor panels](https://victhorlopez.github.io/editor/?graph=armor_panels.json): Dark metal plates with thin gaps, like a spaceship, also useful as a layer of other materials.

### Glass & liquid

Glass, water and seas, with refraction, foam and waves.

<a href="https://victhorlopez.github.io/editor/?graph=stylized_water.json"><img src="graphs/thumbs/stylized_water.webp" width="96" height="96" alt="Stylized water material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=glass.json"><img src="graphs/thumbs/glass.webp" width="96" height="96" alt="Glass material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=cartoon_water.json"><img src="graphs/thumbs/cartoon_water.webp" width="96" height="96" alt="Cartoon water material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=ocean.json"><img src="graphs/thumbs/ocean.webp" width="96" height="96" alt="Ocean material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=galaxy_marble.json"><img src="graphs/thumbs/galaxy_marble.webp" width="96" height="96" alt="Galaxy marble material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=deep_ice.json"><img src="graphs/thumbs/deep_ice.webp" width="96" height="96" alt="Deep ice material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=diamond.json"><img src="graphs/thumbs/diamond.webp" width="96" height="96" alt="Diamond material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=rainy_window.json"><img src="graphs/thumbs/rainy_window.webp" width="96" height="96" alt="Rainy window material"></a>

- [Stylized water](https://victhorlopez.github.io/editor/?graph=stylized_water.json): Clear water with foam at the shore, caustics and refraction, that gets darker where it is deep. It uses no images.
- [Glass](https://victhorlopez.github.io/editor/?graph=glass.json): Transparent glass that bends what is behind it and reflects more at its edges.
- [Cartoon water](https://victhorlopez.github.io/editor/?graph=cartoon_water.json): Flat blue water with white lines of foam, in the style of a cartoon.
- [Ocean](https://victhorlopez.github.io/editor/?graph=ocean.json): A dark sea with waves and foam that reaches the horizon.
- [Galaxy marble](https://victhorlopez.github.io/editor/?graph=galaxy_marble.json): A glass marble with a nebula and stars inside, that have real depth when the camera moves.
- [Deep ice](https://victhorlopez.github.io/editor/?graph=deep_ice.json): A clear block of blue ice with a milky middle and white cracks inside, drawn as a real volume.
- [Diamond](https://victhorlopez.github.io/editor/?graph=diamond.json): A cut diamond that follows the light while it bounces inside, and separates its colors.
- [Rainy window](https://victhorlopez.github.io/editor/?graph=rainy_window.json): Rain sliding down a foggy window at night, with the lights of the city upside down in each drop.

### Stone & ground

Bricks, marble, lava and gems.

<a href="https://victhorlopez.github.io/editor/?graph=material_physical.json"><img src="graphs/thumbs/material_physical.webp" width="96" height="96" alt="Material physical material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=lava.json"><img src="graphs/thumbs/lava.webp" width="96" height="96" alt="Lava material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=lava_rock.json"><img src="graphs/thumbs/lava_rock.webp" width="96" height="96" alt="Lava rock material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=marble.json"><img src="graphs/thumbs/marble.webp" width="96" height="96" alt="Marble material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=brick_wall.json"><img src="graphs/thumbs/brick_wall.webp" width="96" height="96" alt="Brick wall material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=black_opal.json"><img src="graphs/thumbs/black_opal.webp" width="96" height="96" alt="Black opal material"></a>

- [Material physical](https://victhorlopez.github.io/editor/?graph=material_physical.json): Old stone bricks partly covered with gold, with a clear coat on top and real relief.
- [Lava](https://victhorlopez.github.io/editor/?graph=lava.json): Flowing lava, where the hottest parts become white.
- [Lava rock](https://victhorlopez.github.io/editor/?graph=lava_rock.json): Stones with moving lava in the cracks between them, made by mixing two other materials with a mask.
- [Marble](https://victhorlopez.github.io/editor/?graph=marble.json): Polished white marble with dark veins made from noise.
- [Brick wall](https://victhorlopez.github.io/editor/?graph=brick_wall.json): A red brick wall with mortar, where each brick has its own color. It uses no images.
- [Black opal](https://victhorlopez.github.io/editor/?graph=black_opal.json): A dark polished gem with green and blue flashes that change with the point of view.

### Fabric

Cloth with soft edges, made with the sheen of the Physical material or of Subsurface.

<a href="https://victhorlopez.github.io/editor/?graph=velvet.json"><img src="graphs/thumbs/velvet.webp" width="96" height="96" alt="Velvet material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=cloth.json"><img src="graphs/thumbs/cloth.webp" width="96" height="96" alt="Cloth material"></a>

- [Velvet](https://victhorlopez.github.io/editor/?graph=velvet.json): Soft red velvet, with the light edges that fabric has, made with sheen.
- [Cloth](https://victhorlopez.github.io/editor/?graph=cloth.json): A red curtain with folds that move in the wind, a fine weave and light that passes through.

### Paint & plastic

Smooth surfaces, many of them with a clear coat.

<a href="https://victhorlopez.github.io/editor/?graph=reflection.json"><img src="graphs/thumbs/reflection.webp" width="96" height="96" alt="Reflection material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=car_paint.json"><img src="graphs/thumbs/car_paint.webp" width="96" height="96" alt="Car paint material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=carbon_fiber.json"><img src="graphs/thumbs/carbon_fiber.webp" width="96" height="96" alt="Carbon fiber material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=plastic.json"><img src="graphs/thumbs/plastic.webp" width="96" height="96" alt="Plastic material"></a>

- [Reflection](https://victhorlopez.github.io/editor/?graph=reflection.json): A shiny blue surface that reflects the sky of a cubemap.
- [Car paint](https://victhorlopez.github.io/editor/?graph=car_paint.json): Metallic blue car paint with flakes under a clear coat.
- [Carbon fiber](https://victhorlopez.github.io/editor/?graph=carbon_fiber.json): Woven carbon fiber under a shiny clear coat.
- [Plastic](https://victhorlopez.github.io/editor/?graph=plastic.json): Red plastic with a fine grain, like the one of a toy.

### Organic

Skin, hair, wood and plants.

<a href="https://victhorlopez.github.io/editor/?graph=lee.json"><img src="graphs/thumbs/lee.webp" width="96" height="96" alt="Lee material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=leaf.json"><img src="graphs/thumbs/leaf.webp" width="96" height="96" alt="Leaf material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=grass.json"><img src="graphs/thumbs/grass.webp" width="96" height="96" alt="Grass material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=hair.json"><img src="graphs/thumbs/hair.webp" width="96" height="96" alt="Hair material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=wood.json"><img src="graphs/thumbs/wood.webp" width="96" height="96" alt="Wood material"></a>

- [Lee](https://victhorlopez.github.io/editor/?graph=lee.json): Human skin with light that passes through it, from photos of the color, the normals and the shine.
- [Leaf](https://victhorlopez.github.io/editor/?graph=leaf.json): A leaf cut out of a flat plane with the transparency of its image.
- [Grass](https://victhorlopez.github.io/editor/?graph=grass.json): 400 blades of grass that bend in the wind, drawn with instances.
- [Hair](https://victhorlopez.github.io/editor/?graph=hair.json): A lock of hair made of separate strands, with the long highlights of real hair, from anisotropy.
- [Wood](https://victhorlopez.github.io/editor/?graph=wood.json): Brown wood with the rings of the tree, that go through the whole object.

### Stylized

Materials that do not try to look real: patterns, outlines of light and science fiction.

<a href="https://victhorlopez.github.io/editor/?graph=rim_lighting.json"><img src="graphs/thumbs/rim_lighting.webp" width="96" height="96" alt="Rim lighting material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=checkers.json"><img src="graphs/thumbs/checkers.webp" width="96" height="96" alt="Checkers material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=wireframe.json"><img src="graphs/thumbs/wireframe.webp" width="96" height="96" alt="Wireframe material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=hex_panels.json"><img src="graphs/thumbs/hex_panels.webp" width="96" height="96" alt="Hex panels material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=reactor_core.json"><img src="graphs/thumbs/reactor_core.webp" width="96" height="96" alt="Reactor core material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=solar_core.json"><img src="graphs/thumbs/solar_core.webp" width="96" height="96" alt="Solar core material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=toxic_core.json"><img src="graphs/thumbs/toxic_core.webp" width="96" height="96" alt="Toxic core material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=warp_core.json"><img src="graphs/thumbs/warp_core.webp" width="96" height="96" alt="Warp core material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=water_core.json"><img src="graphs/thumbs/water_core.webp" width="96" height="96" alt="Water core material"></a>

- [Rim lighting](https://victhorlopez.github.io/editor/?graph=rim_lighting.json): Skin with a bright blue outline of light, made with a Fresnel effect.
- [Checkers](https://victhorlopez.github.io/editor/?graph=checkers.json): A yellow and black checkerboard, calculated from the texture coordinates.
- [Wireframe](https://victhorlopez.github.io/editor/?graph=wireframe.json): The lines of a triangle grid over a white surface, with the same width at any distance.
- [Hex panels](https://victhorlopez.github.io/editor/?graph=hex_panels.json): Dark hexagonal panels, where some of them light up in blue.
- [Reactor core](https://victhorlopez.github.io/editor/?graph=reactor_core.json): Blue plasma that shines through the cracks of dark armor.
- [Solar core](https://victhorlopez.github.io/editor/?graph=solar_core.json): Orange plasma under brass plates, made with the same materials as Reactor core.
- [Toxic core](https://victhorlopez.github.io/editor/?graph=toxic_core.json): Green energy in veins over dark plates, with an alien look.
- [Warp core](https://victhorlopez.github.io/editor/?graph=warp_core.json): Purple rings of flowing energy around a dark armored ball.
- [Water core](https://victhorlopez.github.io/editor/?graph=water_core.json): Cartoon water between plates of armor.

### Effects

Animated effects for games and scenes, like fire, holograms and energy.

<a href="https://victhorlopez.github.io/editor/?graph=animated_material.json"><img src="graphs/thumbs/animated_material.webp" width="96" height="96" alt="Animated Material material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=wobbly_ball.json"><img src="graphs/thumbs/wobbly_ball.webp" width="96" height="96" alt="Wobbly ball material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=dissolve.json"><img src="graphs/thumbs/dissolve.webp" width="96" height="96" alt="Dissolve material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=explosion.json"><img src="graphs/thumbs/explosion.webp" width="96" height="96" alt="Explosion material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=fake_volume.json"><img src="graphs/thumbs/fake_volume.webp" width="96" height="96" alt="Fake volume material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=hologram.json"><img src="graphs/thumbs/hologram.webp" width="96" height="96" alt="Hologram material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=instancing_grid.json"><img src="graphs/thumbs/instancing_grid.webp" width="96" height="96" alt="Instancing grid material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=ripple.json"><img src="graphs/thumbs/ripple.webp" width="96" height="96" alt="Ripple material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=wire_ripple.json"><img src="graphs/thumbs/wire_ripple.webp" width="96" height="96" alt="Wire ripple material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=plasma.json"><img src="graphs/thumbs/plasma.webp" width="96" height="96" alt="Plasma material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=burning_ember.json"><img src="graphs/thumbs/burning_ember.webp" width="96" height="96" alt="Burning ember material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=nebula.json"><img src="graphs/thumbs/nebula.webp" width="96" height="96" alt="Nebula material"></a>
<a href="https://victhorlopez.github.io/editor/?graph=black_hole.json"><img src="graphs/thumbs/black_hole.webp" width="96" height="96" alt="Black hole material"></a>

- [Animated Material](https://victhorlopez.github.io/editor/?graph=animated_material.json): Dark bricks that move in and out, with a blue glow that pulses at their edges.
- [Wobbly ball](https://victhorlopez.github.io/editor/?graph=wobbly_ball.json): A soft ball that wobbles like jelly, by moving its vertices with a sine wave.
- [Dissolve](https://victhorlopez.github.io/editor/?graph=dissolve.json): An object that disappears with noise and leaves a glowing edge, like burning paper.
- [Explosion](https://victhorlopez.github.io/editor/?graph=explosion.json): A ball of fire that bursts, rolls and turns into smoke, drawn as a real volume and with a bloom post-process.
- [Fake volume](https://victhorlopez.github.io/editor/?graph=fake_volume.json): A volume imitated with 30 copies of a sphere, one inside of the other, cut with noise.
- [Hologram](https://victhorlopez.github.io/editor/?graph=hologram.json): A blue science fiction hologram with scanlines and a moving glitch.
- [Instancing grid](https://victhorlopez.github.io/editor/?graph=instancing_grid.json): A grid of 100 boxes that go up and down with noise, drawn with instances.
- [Ripple](https://victhorlopez.github.io/editor/?graph=ripple.json): Round waves that move out from the center of a surface, with a little noise.
- [Wire ripple](https://victhorlopez.github.io/editor/?graph=wire_ripple.json): Glowing yellow rings on a surface that moves in waves.
- [Plasma](https://victhorlopez.github.io/editor/?graph=plasma.json): Electric blue plasma with white filaments, also useful as a layer of other materials.
- [Burning ember](https://victhorlopez.github.io/editor/?graph=burning_ember.json): Coal covered with grey ash, with a fire that glows in its cracks.
- [Nebula](https://victhorlopez.github.io/editor/?graph=nebula.json): A glowing cloud of gas in space, drawn as a real volume and with a bloom post-process.
- [Black hole](https://victhorlopez.github.io/editor/?graph=black_hole.json): A black hole that bends the light: its disc of hot gas is seen behind it, over and under the shadow.

### Post-process

Effects for the image of the whole scene. Each one can be used alone or together with a material.

<a href="https://victhorlopez.github.io/editor/?graph=vignette.json"><img src="graphs/thumbs/vignette.webp" width="96" height="96" alt="Vignette post-process"></a>
<a href="https://victhorlopez.github.io/editor/?graph=pixelate.json"><img src="graphs/thumbs/pixelate.webp" width="96" height="96" alt="Pixelate post-process"></a>
<a href="https://victhorlopez.github.io/editor/?graph=chromatic_aberration.json"><img src="graphs/thumbs/chromatic_aberration.webp" width="96" height="96" alt="Chromatic aberration post-process"></a>
<a href="https://victhorlopez.github.io/editor/?graph=outline.json"><img src="graphs/thumbs/outline.webp" width="96" height="96" alt="Outline post-process"></a>
<a href="https://victhorlopez.github.io/editor/?graph=glow.json"><img src="graphs/thumbs/glow.webp" width="96" height="96" alt="Glow post-process"></a>
<a href="https://victhorlopez.github.io/editor/?graph=tilt_shift.json"><img src="graphs/thumbs/tilt_shift.webp" width="96" height="96" alt="Tilt shift post-process"></a>
<a href="https://victhorlopez.github.io/editor/?graph=cinematic.json"><img src="graphs/thumbs/cinematic.webp" width="96" height="96" alt="Cinematic post-process"></a>

- [Vignette](https://victhorlopez.github.io/editor/?graph=vignette.json): An old film look, with dark borders, less color and moving grain.
- [Pixelate](https://victhorlopez.github.io/editor/?graph=pixelate.json): Turns the image into large pixels, like a retro game.
- [Chromatic aberration](https://victhorlopez.github.io/editor/?graph=chromatic_aberration.json): Separates the red, green and blue at the borders, like a cheap lens.
- [Outline](https://victhorlopez.github.io/editor/?graph=outline.json): Draws a dark line around objects, like a comic, from how far each pixel is.
- [Glow](https://victhorlopez.github.io/editor/?graph=glow.json): Bloom around the bright parts, with tone mapping and antialiasing.
- [Tilt shift](https://victhorlopez.github.io/editor/?graph=tilt_shift.json): Blurs the top and the bottom of the image, so the scene looks like a miniature.
- [Cinematic](https://victhorlopez.github.io/editor/?graph=cinematic.json): A film look with ambient occlusion, depth of field, bloom and tone mapping.

### Types of material

Each material is one of the types of three.js, chosen in the Output node:

- **Standard**: for most surfaces, with metalness and roughness.
- **Physical**: adds clear coat, sheen, transmission and anisotropy, for car paint, fabric, glass or hair.
- **Subsurface**: for what lets some light through, like skin, leaves or cloth.
- **Phong**: simple highlights, cheaper than Standard.
- **Lambert**: matte surfaces without highlights, the cheapest one with light.
- **Toon**: light in flat steps, like a cartoon.
- **Basic**: without light, for effects that shine by themselves.

<!-- /materials -->

## What it exports

| Export | What you get |
| --- | --- |
| Material | A three.js node material in TSL, that works with the lights, shadows, fog and environment of your scene |
| Raw shader | The GLSL code in a `RawShaderMaterial`, for `WebGLRenderer` |
| React component | The material for React Three Fiber |
| Post-process | The effect over the image, for your own scene |
| Scene | The whole preview as a page that runs, also in StackBlitz |
| 3D model (.glb) | The mesh with the material in images, for programs like Blender, Unity or Godot |

## Documentation

- [Exporting materials and post-processes](docs/exporting.md)
- [Using the editor](docs/editor.md): patterns, water, volumes, materials inside other graphs, instances and light
- [Making materials with an AI agent](docs/agents.md)
- [Developing the editor](docs/development.md): its structure, renderers, examples and tests
- [Credits](docs/credits.md)

## Build it

It needs Node.js, and Chrome for the tests.

```sh
git clone --recurse-submodules https://github.com/victhorlopez/ez-shader-editor.git
cd ez-shader-editor
npm install
npm run build
npm test
```

After the build, open the folder with any local server, like `npx serve`.

## License and thanks

The code has the [MIT License](LICENSE). The parts made by others keep their own licenses, which are in the [third-party notices](THIRD_PARTY_NOTICES.md).

This editor started as my final degree's project. Many thanks to my tutor, [Javier Agenjo](https://github.com/jagenjo), who advised me throughout the entire project and also provided me with very useful libraries to develop it:

- [Litegl.js](https://github.com/jagenjo/litegl.js) is a library that wraps WebGL to make it more user-friendly.
- [Litegraph.js](https://github.com/jagenjo/litegraph.js) is the core library of the project, used to create graphs and nodes visually.

### Assets

The assets of the project come from these links:

- http://artsaucebyjesse.blogspot.com.es/2015/02/zbrush-tiling-seamless-texture.html
- http://graphics.cs.williams.edu/data/meshes.xml
- https://forums.epicgames.com/threads/506748-My-skies-and-and-cliff-textures-(large-images
- http://www.humus.name/index.php?page=Textures
- https://github.com/AcademySoftwareFoundation/MaterialX/tree/main/resources/Geometry (the shader ball)
- http://irrlicht.sourceforge.net/forum//viewtopic.php?t=21057
- http://unigine.com/articles/130605-procedural-content-generation/
