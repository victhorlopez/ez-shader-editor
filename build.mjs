// Copies the libraries of libs/ and three.js, that comes from npm, to js/external/ and css/external/.
// The ones that are ours are built first, each one with its own build.mjs.
// Then builds the editor, from src/ to js/editor.bundle.js and css/editor.css, with the options of vite.config.mjs.
//
//   npm run build   build and copy everything
//   npm run check   write nothing, fail if something is out of date
//
// It needs: npm install
// If libs/ is empty, run: git submodule update --init

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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
    {
        repo: 'ez-render',
        build: true,
        files: {
            'dist/ez.render.js': 'js/external/ez.render.js',
            'external/gl-matrix.js': 'js/external/gl-matrix.js',
        },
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
    'examples/jsm/loaders/OBJLoader.js': 'js/external/three/loaders/OBJLoader.js',
    'examples/jsm/tsl/WebGLNodesHandler.js': 'js/external/three/tsl/WebGLNodesHandler.js',
    'examples/jsm/utils/BufferGeometryUtils.js': 'js/external/three/utils/BufferGeometryUtils.js',
};

const check = process.argv.includes('--check');

function fail(message) {
    console.error(`build: ${message}`);
    process.exit(1);
}

// Git can change the line endings of the copies
function readText(file) {
    return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
}

if (!fs.existsSync(threeDir)) fail('three is missing. Run: npm install');
for (const { repo, build } of libraries) {
    const repoDir = path.join(libsDir, repo);
    if (!fs.existsSync(path.join(repoDir, 'src'))) fail(`${repo} not found at ${repoDir}. Run: git submodule update --init`);
    if (!build) continue;
    console.log(`${repo}:`);
    const { status } = spawnSync(process.execPath, [path.join(repoDir, 'build.mjs'), ...(check ? ['--check'] : [])], { stdio: 'inherit' });
    if (status !== 0) fail(`${repo} failed`);
}

console.log('editor:');
const outdated = [];
function update(name, source) {
    const content = readText(source);
    const target = path.join(editorDir, name);
    if (fs.existsSync(target) && readText(target) === content) {
        console.log(`up to date  ${name}`);
    } else if (check) {
        outdated.push(name);
    } else {
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, content);
        console.log(`written     ${name}`);
    }
}

for (const { repo, files } of libraries) {
    for (const [file, target] of Object.entries(files)) update(target, path.join(libsDir, repo, file));
}
for (const [file, target] of Object.entries(threeFiles)) update(target, path.join(threeDir, file));

// It is built in another folder, to compare it before writing anything
const { build } = await import('vite').catch(() => fail('vite is missing. Run: npm install'));
const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ez-shader-editor-'));
try {
    await build({ root: editorDir, configFile: path.join(editorDir, 'vite.config.mjs'), logLevel: 'warn', build: { outDir } });
    for (const name of ['js/editor.bundle.js', 'css/editor.css']) update(name, path.join(outDir, name));
} finally {
    fs.rmSync(outDir, { recursive: true, force: true });
}

if (outdated.length) fail(`out of date, run "npm run build": ${outdated.join(', ')}`);
