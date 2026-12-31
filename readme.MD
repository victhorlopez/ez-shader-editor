Node-Based Shader Editor
=========

Node based Shader Editor in webGL done as my final degree's project, a demo can be checked online on http://victhorlopez.github.io/editor/.
Many thanks to my tutor, Javier Agenjo (https://github.com/jagenjo) who advised me throughout the entire project and also provided me with very useful libraries to develop this project.

 * Litegl.js(https://github.com/jagenjo/litegl.js) is a library that wraps WebGL to make it more user-friendly.
 * Litegraph.js(https://github.com/jagenjo/litegraph.js) is the core library of the project used to create graphs and nodes visually.

Renderers and targets
-----
The Renderer menu of the top bar chooses the engine that draws the preview: [ez-render](https://github.com/victhorlopez/ez-render) or [three.js](https://threejs.org). `?renderer=three` in the address also works.
Each renderer has a target, that is how its code is written: WebGL or three.js. The Code tab and the Export button give the same code that the renderer is using.

To add a renderer, write a file in `js/renderers` and add it to `js/renderers.js`, that explains what it has to do.
Only the files in `js/renderers` can use an engine: the rest of the editor does not know which one is running.
To add a target, write a file in `src/targets` of ez-node-shaderlib. `webgl.js` explains what it needs.

three.js is in `js/external/three`, version 0.188.0, without changes.

Building
-----
`litegraph.js`, `ez-node-shaderlib.*.js` and `ez.render.js` in `js/external` are generated, so don't edit them there.
Their sources are git submodules in `libs`:

 * [ez-node-shaderlib](https://github.com/victhorlopez/ez-node-shaderlib): writes the code of the shaders, and has the nodes.
 * [ez-render](https://github.com/victhorlopez/ez-render)
 * [litegraph.js](https://github.com/jagenjo/litegraph.js): the original library, without changes.

Get them with `git clone --recurse-submodules`, or in an existing clone:

    git submodule sync
    git submodule update --init

Edit the `src` folders of the first two, then run this here (needs Node.js, nothing to install):

    npm run build

It builds both and copies them to `js/external`. `npm run check` tells you if anything is out of date.
Each library has its own `build.mjs`, that also works without the editor. New source files must be added to its list.

To save a library change, check out its main branch inside its `libs` folder, commit and push there first, then commit the updated `libs` entry and bundles here.

Updating litegraph.js
-----
The graph, the canvas and the nodes of the editor inherit from its classes, they are in `src/litegraph` of ez-node-shaderlib. To get the latest version, inside `libs/litegraph.js`:

    git fetch https://github.com/jagenjo/litegraph.js.git master
    git checkout FETCH_HEAD

Then copy its `css/litegraph.css` to `css/external`, and run `npm run build` and `npm test` here.

Testing
-----
The tests drive the real editor in Chrome, which must be installed:

    npm install
    npm test

Everything is tested with each renderer. To use only one: `npx playwright test --project=three`.
They check that every graph in `graphs` still generates the same shader, that every node in the palette compiles, and that building a graph by hand works.
If you change the generated code on purpose, run `npx playwright test --update-snapshots` and review the changes in `tests/snapshots`.
Known bugs are tests marked with `test.fail`: they start failing once the bug is fixed, and then the mark can be removed.

Other libraries
-----
The project includes some other libraries to fulfill other requirements

 For the UI:
 * Dat.gui (https://code.google.com/p/dat-gui/)  
 * w2ui (http://w2ui.com/web/)
 For the icons:
 * Font-awesome: (http://fortawesome.github.io/Font-Awesome/)
 General utility:
 * Jquery: (https://jquery.com/).

 Assets 
-----
The assets for the project all are extracted from the following links.

* http://artsaucebyjesse.blogspot.com.es/2015/02/zbrush-tiling-seamless-texture.html
* http://graphics.cs.williams.edu/data/meshes.xml
* https://forums.epicgames.com/threads/506748-My-skies-and-and-cliff-textures-(large-images
* http://www.humus.name/index.php?page=Textures
* http://irrlicht.sourceforge.net/forum//viewtopic.php?t=21057
* http://unigine.com/articles/130605-procedural-content-generation/