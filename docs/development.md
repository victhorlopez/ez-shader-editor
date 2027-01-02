# Developing the editor

## Renderers and targets

Each "Kind" of the window to export is a renderer, that draws the preview, with its target, that is how its code is written.
`?backend=webgl` draws the node materials without WebGPU.

Each node shows an image of its value: a square, or a sphere if it depends on the mesh or the camera. What depends on `SceneDepth` is drawn in the scene of the preview, seen by its camera. In the editor the numbers and colors of the nodes are uniforms, so they can be changed without compiling again, and other changes are compiled while the previous result is still seen. The code that is shown and exported has the numbers as they are. The eye in its title hides it, and that is saved with the graph. The Previews button hides all of them.
`src/editor/previews.js` decides which ones are made again, and the renderer draws them in the canvas of the preview.

To add a renderer, write a file in `js/renderers` and add it to `src/editor/renderers.js`, that explains what it has to do.
Only the files in `js/renderers` can use an engine: the rest of the editor does not know which one is running.
To add a target, write a file in `src/targets` of ez-node-shaderlib. `glsl.js` explains what it needs.

three.js is in `js/external/three`, without changes. It comes from npm, and its version is the one in `package.json`.

## Structure of the editor

* `src/editor`: the graph, compiling, files, textures and the choice of renderer. It does not know about the UI: it only notifies that something changed. `editor.js` connects its parts, that are used directly (`editor.files.openLink()`), and says what each one does. The settings of the light and the material, and the meshes, are in `scene.js`.
 * `src/agent`: what an agent can do, with the parts of the editor.
 * `src/ui`: the UI, made with React and Tailwind. It uses the parts of the editor and draws its state again when notified. Every button and shortcut is in `commands.js`, and every window in `popups/index.js`. The generic controls are in `controls`, the icons in `controls/Icon.jsx` and where each panel goes in `layout/model.js`.
 * `js/renderers`: the engines of the preview, loaded only when they are used.

The colors, the fonts and the sizes of the whole editor, also of the graph, are in `theme.config.mjs`. Change them there, and `npm run build` or `npm run watch` applies them. `npm run theme` only checks them: it says which text would have too little contrast to be read, and then the build stops too. The classes of the buttons and the menus are in `src/ui/theme.css`.

`npm run build` makes `js/editor.bundle.js`, `js/gallery.*.bundle.js` and `css/editor.css` from `src`, so don't edit them. They are not in git.
`npm run watch` builds them again with each change.

## Building

`three`, `litegraph.js` and `ez-node-shaderlib.*.js` in `js/external`, and `litegraph.css` and the fonts in `css/external`, are copied by the build, so don't edit them there.
three.js comes from npm, and the other sources are git submodules in `libs`:

 * [ez-node-shaderlib](https://github.com/nodeshaders/ez-node-shaderlib): writes the code of the shaders, and has the nodes.
 * [ez-gallery](https://github.com/nodeshaders/ez-gallery): the gallery. The editor uses the files of its `src` that talk to the backend, it does not build it.
 * [litegraph.js](https://github.com/jagenjo/litegraph.js): the original library, without changes.

Get them with `git clone --recurse-submodules`, or in an existing clone:

    git submodule sync
    git submodule update --init

Edit the `src` folder of `ez-node-shaderlib`, or the one of the editor, then run this here (needs Node.js):

    npm install
    npm run build

It builds the library, copies everything to `js/external` and `css/external`, and builds the editor. None of those files is in git, so run it after cloning and after each pull. `npm test` does it too.
The site is built in the same way when it is deployed, by the workflow of [nodeshaders.github.io](https://github.com/nodeshaders/nodeshaders.github.io).

`ez-node-shaderlib` has its own `build.mjs`, that also works without the editor. It is made of modules: a file has to import what it uses, and a new node goes in `src/litegraph/nodes/index.js`.

The import map of `index.html` says where `ez-node-shaderlib` and three.js are, so they are not in the bundle. `npm run lint` finds the names that are used and not imported, that the build does not notice. `npm test` does it too.

To save a library change, check out its main branch inside its `libs` folder, commit and push there first, then commit the updated `libs` entry here.

## Updating three.js

Its version is exact, so it only changes when you ask for it:

    npm install --save-dev --save-exact three@latest
    npm run build
    npm test

If the editor starts using another addon, add its file to the list in `build.mjs`.

## Updating litegraph.js

The graph, the canvas and the nodes of the editor inherit from its classes, they are in `src/litegraph` of ez-node-shaderlib. To get the latest version, inside `libs/litegraph.js`:

    git fetch https://github.com/jagenjo/litegraph.js.git master
    git checkout FETCH_HEAD

Then run `npm run build` and `npm test` here.

## Examples of the Load menu

They are the graphs listed in `graphs/catalog/list.json`. Each one has:

 * `kind`: `material`, or `demo` if it is more a scene than a material, like `Grass`. Demos are hidden when choosing the graph of a `Material` node, until "Show demos" is checked.
 * `category`: only one, from the list in `catalog.mjs`. They are the buttons of the menu, and the ones without examples are not shown.
 * `tags`: any other words to find it with the search.
 * `description`: one sentence, for `materials.html` and `README.md`. `npm run build` makes the page and the list of the readme, so do not edit them there. Commit the readme with the example.

A material can also have its own post-process, like `Nebula`: save it with "Graph file" in Export, with both graphs. For an example that is only a post-process, save only what is in `post_process`.

Do not write there what the graph already says: its type (Physical, Standard...) and if it is animated, transparent, displaced... `npm run build` reads that from the graph and writes everything in `graphs/catalog/catalog.json`, so build again after changing an example.

When you add or change one, make its image again (needs `npm install` and Chrome):

    npm run thumbnails -- lava

Without a name it makes all of them. They are saved in `graphs/thumbs`, and in `graphs/thumbs/large` for the page of each sample in the gallery.

## Documentation

[nodeshaders.com/docs](https://nodeshaders.com/docs/) is made by `npm run build`, from `docs-pages.mjs`, and only it by `npm run docs`. It is in `docs-html`, that is not in git, so do not edit it there:

 * The page of a node has what the node really has: its inputs, outputs, types, default values and limits. The texts are the ones of `src/litegraph/node_help.js` of ez-node-shaderlib, that are also in Node Details. A new node has its page without doing anything else.
 * The examples of a node are the graphs of `graphs/catalog/list.json` that use it.
 * The guides are the files of `docs`. A new one also goes in `GUIDES`, in `docs-pages.mjs`. The names of nodes and examples between \` are links.
 * `docs-pages` has the style, the search, and how the nodes are read without a browser.

To see it, run `node tests/server.mjs` and open `http://127.0.0.1:4173/docs/`.

## Testing

The tests drive the real editor in Chrome, which must be installed:

    npm install
    npm test

Everything is tested with each renderer, and the node materials with and without WebGPU. To use only one: `npx playwright test --project=nodes`.

Each worker has only one page, where the editor starts again for each test, because loading it is most of the time. If a test changes something of the page that is not of the editor, like a prototype of the browser, set `shared.must_load = true`: see `SharedPage` in `tests/editor.mjs`.
`tests/materials.spec.mjs` uses the exported materials in a scene without the editor.
They check that every graph in `graphs` still generates the same shader, that every node in the palette compiles, and that building a graph by hand works.
If you change the generated code on purpose, run `npx playwright test --update-snapshots` and review the changes in `tests/snapshots`.
Known bugs are tests marked with `test.fail`: they start failing once the bug is fixed, and then the mark can be removed.
