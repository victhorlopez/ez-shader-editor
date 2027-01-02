# Getting started

The editor makes materials for [three.js](https://threejs.org) by connecting nodes, without writing code. It runs in the browser: there is nothing to install, and it needs no account.

## The idea

A **node** does one small thing, like making noise or mixing two colors. Its inputs are at its left, and its outputs at its right. A link takes what one node gives to another one.

Everything ends in `Output`, that is the material: what is connected to `albedo` is its color, `roughness` is how matte it is, and `normal` is its relief. What is not connected has a default value.

The graph is calculated for each pixel that is drawn. So a node does not give an image, it gives the value of that pixel: a number (`float`), or a vector with two, three or four (`vec2`, `vec3`, `vec4`). A color is a vector.

## A first material

1. Open [the editor](https://nodeshaders.com/editor/), press New in the menu, and start a material.
2. Drag `Noise` and `Gradient` from Nodes, at the left, to the graph, where `Output` already is. Connect the `result` of `Noise` to the `position` of `Gradient`.
3. Connect the `color` of `Gradient` to the `albedo` of `Output`. The preview has the pattern now.
4. Select `Gradient` and change its colors under the preview. There is also what the node is, and a link to its page.
5. Connect the `result` of `Noise` to the `roughness` of `Output` too, so some parts shine more than others.

To change an existing one is also a good way to learn: Load, in the menu, has all the examples, and [this page](https://nodeshaders.com/editor/materials.html) shows them.

## Use it in three.js

Press Export, and use the file in your scene:

```js
import * as THREE from 'three/webgpu';
import { createMaterial } from './material.three.js';

scene.add(new THREE.Mesh(geometry, createMaterial()));
```

Node materials need `WebGPURenderer`, that uses WebGL 2 if there is no WebGPU. [Exporting materials and post-processes](exporting.md) has the rest: images, React Three Fiber, GLSL and whole scenes.

## What next

- [Using the editor](editor.md): patterns, water, volumes, and materials inside other graphs.
- [Making materials with an AI agent](agents.md): ChatGPT or Claude can build the graph that is open.
