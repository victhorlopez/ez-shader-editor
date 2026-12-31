Node-Based Shader Editor
=========

Node based Shader Editor in webGL done as my final degree's project, a demo can be checked online on http://victhorlopez.github.io/editor/.
Many thanks to my tutor, Javier Agenjo (https://github.com/jagenjo) who advised me throughout the entire project and also provided me with very useful libraries to develop this project.

 * Litegl.js(https://github.com/jagenjo/litegl.js) is a library that wraps WebGL to make it more user-friendly.
 * Litegraph.js(https://github.com/jagenjo/litegraph.js) is the core library of the project used to create graphs and nodes visually.

Building
-----
`litegraph.js`, `nodes_for_shader_editor.js` and `ez.render.js` in `js/external` are generated, so don't edit them there.
Their sources live in [litegraph.js](https://github.com/victhorlopez/litegraph.js) and [ez-render](https://github.com/victhorlopez/ez-render).

Both are git submodules in `libs`. Get them with `git clone --recurse-submodules`, or in an existing clone:

    git submodule update --init

Edit their `src` folders, then run this here (needs Node.js, nothing to install):

    npm run build

It updates `js/external` and the `dist` folder of each library. `npm run check` tells you if any of them is out of date.
New source files must be added to the list in `build.mjs`.

To save a library change, check out `master` inside its `libs` folder, commit and push there first, then commit the updated `libs` entry and bundles here.

Updating litegraph.js
-----
Our fork is the [original library](https://github.com/jagenjo/litegraph.js) plus the shader nodes. `src/litegraph.js` is a copy where only the exports at the end are different (they fix `require()`), so don't edit it:
what the editor needs to change is in `src/shader_lib/core/shader_graph.js`. To get the latest version, inside `libs/litegraph.js`:

    git pull --no-rebase https://github.com/jagenjo/litegraph.js.git master

Then copy its `css/litegraph.css` to `css/external`, and run `npm run build` and `npm test` here.

Testing
-----
The tests drive the real editor in Chrome, which must be installed:

    npm install
    npm test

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