// Copies the libraries of libs/, and three.js and the fonts, that come from npm, to js/external/ and css/external/.
// The ones that are ours are built first, each one with its own build.mjs.
// Then builds the editor, from src/ to js/editor.bundle.js and css/editor.css, with the options of vite.config.mjs.
//
// It also makes graphs/catalog/catalog.json, see catalog.mjs, and materials.html and the list of materials of README.md, see materials-page.mjs.
// The documentation, docs-html/, is made by docs-pages.mjs.
//
// Only README.md is in git, not the other files: run it with npm run build after cloning, pulling or changing something.
// It needs: npm install
// If libs/ is empty, run: git submodule update --init

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readCatalog } from './catalog.mjs';
import { writePage, writeReadme } from './materials-page.mjs';

const editorDir = path.dirname(fileURLToPath(import.meta.url));
const libsDir = path.join(editorDir, 'libs');
const threeDir = path.join(editorDir, 'node_modules', 'three');

// The files to copy, and where
const libraries = [
    { // the original library, it does not have to be built
        repo: 'litegraph.js',
        files: {
            'src/litegraph.js': 'js/external/litegraph.js',
            'css/litegraph.css': 'css/external/litegraph.css',
        },
    },
    {
        repo: 'ez-node-shaderlib',
        build: true,
        files: {
            'dist/ez-node-shaderlib.core.js': 'js/external/ez-node-shaderlib.core.js',
            'dist/ez-node-shaderlib.litegraph.js': 'js/external/ez-node-shaderlib.litegraph.js',
        },
    },
    { // the editor uses its src/, for the materials that people share
        repo: 'ez-gallery',
        files: {},
    },
];

// The addons import each other with relative paths, so they keep their folders
const threeFiles = {
    'LICENSE': 'js/external/three/LICENSE',
    'build/three.core.js': 'js/external/three/three.core.js',
    'build/three.module.js': 'js/external/three/three.module.js',
    'build/three.nodes.js': 'js/external/three/three.nodes.js',
    'build/three.tsl.js': 'js/external/three/three.tsl.js',
    'build/three.webgpu.js': 'js/external/three/three.webgpu.js',
    'examples/jsm/controls/OrbitControls.js': 'js/external/three/controls/OrbitControls.js',
    'examples/jsm/exporters/GLTFExporter.js': 'js/external/three/exporters/GLTFExporter.js',
    'examples/jsm/loaders/GLTFLoader.js': 'js/external/three/loaders/GLTFLoader.js',
    'examples/jsm/loaders/HDRLoader.js': 'js/external/three/loaders/HDRLoader.js',
    'examples/jsm/loaders/OBJLoader.js': 'js/external/three/loaders/OBJLoader.js',
    'examples/jsm/tsl/WebGLNodesHandler.js': 'js/external/three/tsl/WebGLNodesHandler.js',
    'examples/jsm/tsl/display/BloomNode.js': 'js/external/three/tsl/display/BloomNode.js',
    'examples/jsm/tsl/display/DenoiseNode.js': 'js/external/three/tsl/display/DenoiseNode.js',
    'examples/jsm/tsl/display/DepthOfFieldNode.js': 'js/external/three/tsl/display/DepthOfFieldNode.js',
    'examples/jsm/tsl/display/FXAANode.js': 'js/external/three/tsl/display/FXAANode.js',
    'examples/jsm/tsl/display/GTAONode.js': 'js/external/three/tsl/display/GTAONode.js',
    'examples/jsm/tsl/display/GaussianBlurNode.js': 'js/external/three/tsl/display/GaussianBlurNode.js',
    'examples/jsm/tsl/display/SMAANode.js': 'js/external/three/tsl/display/SMAANode.js',
    'examples/jsm/utils/BufferGeometryUtils.js': 'js/external/three/utils/BufferGeometryUtils.js',
    'examples/jsm/utils/SkeletonUtils.js': 'js/external/three/utils/SkeletonUtils.js',
};

// Each one has a css with its files, by alphabet: the browser only downloads the ones that the page needs
const fonts = ['geist', 'geist-mono'];

function fail(message) {
    console.error(`build: ${message}`);
    process.exit(1);
}

function copy(source, target) {
    fs.mkdirSync(path.dirname(path.join(editorDir, target)), { recursive: true });
    fs.copyFileSync(source, path.join(editorDir, target));
    console.log(`copied  ${target}`);
}

if (!fs.existsSync(threeDir)) fail('three is missing. Run: npm install');
for (const { repo, build } of libraries) {
    const repoDir = path.join(libsDir, repo);
    if (!fs.existsSync(path.join(repoDir, 'src'))) fail(`${repo} not found at ${repoDir}. Run: git submodule update --init`);
    if (!build) continue;
    console.log(`${repo}:`);
    const { status } = spawnSync(process.execPath, [path.join(repoDir, 'build.mjs')], { stdio: 'inherit' });
    if (status !== 0) fail(`${repo} failed`);
}

console.log('editor:');
for (const { repo, files } of libraries) {
    for (const [file, target] of Object.entries(files)) copy(path.join(libsDir, repo, file), target);
}
for (const [file, target] of Object.entries(threeFiles)) copy(path.join(threeDir, file), target);
for (const font of fonts) {
    const fontDir = path.join(editorDir, 'node_modules', '@fontsource-variable', font);
    if (!fs.existsSync(fontDir)) fail(`the font ${font} is missing. Run: npm install`);
    const files = fs.readdirSync(path.join(fontDir, 'files')).filter((file) => file.endsWith('-wght-normal.woff2'));
    for (const file of ['index.css', 'LICENSE', ...files.map((file) => `files/${file}`)]) copy(path.join(fontDir, file), `css/external/fonts/${font}/${file}`);
}

try {
    const catalog = readCatalog();
    fs.writeFileSync(path.join(editorDir, 'graphs', 'catalog', 'catalog.json'), JSON.stringify(catalog));
    fs.writeFileSync(path.join(editorDir, 'materials.html'), writePage(catalog));
    const readmeFile = path.join(editorDir, 'README.md');
    const before = fs.readFileSync(readmeFile, 'utf8');
    const readme = writeReadme(before, catalog);
    if (readme !== before.replaceAll('\r\n', '\n')) fs.writeFileSync(readmeFile, readme);
} catch (error) {
    fail(error.message);
}
console.log('built   graphs/catalog/catalog.json, materials.html, README.md');

// In its own process, because it makes some globals of a page
if (spawnSync(process.execPath, [path.join(editorDir, 'docs-pages.mjs')], { stdio: 'inherit' }).status !== 0) fail('the documentation failed');

const { build } = await import('vite').catch(() => fail('vite is missing. Run: npm install'));
await build({ root: editorDir, configFile: path.join(editorDir, 'vite.config.mjs'), logLevel: 'warn' });
console.log('built   js/editor.bundle.js, js/gallery.*.bundle.js, css/editor.css');
