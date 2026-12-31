// Copies the libraries of libs/ to js/external/. The ones that are ours are built first, each one with its own build.mjs.
//
//   npm run build   build the libraries and copy them
//   npm run check   write nothing, fail if a library or its copy is out of date
//
// If libs/ is empty, run: git submodule update --init

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const editorDir = path.dirname(fileURLToPath(import.meta.url));
const libsDir = path.join(editorDir, 'libs');

const libraries = [
    { repo: 'litegraph.js', files: ['src/litegraph.js'] }, // the original library, it does not have to be built
    { repo: 'ez-node-shaderlib', build: true, files: ['dist/ez-node-shaderlib.core.js', 'dist/ez-node-shaderlib.litegraph.js'] },
    { repo: 'ez-render', build: true, files: ['dist/ez.render.js'] },
];

const check = process.argv.includes('--check');

function fail(message) {
    console.error(`build: ${message}`);
    process.exit(1);
}

// Git can change the line endings of the copies
function readText(file) {
    return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
}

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
for (const { repo, files } of libraries) {
    for (const file of files) {
        const content = readText(path.join(libsDir, repo, file));
        const name = `js/external/${path.basename(file)}`;
        const target = path.join(editorDir, name);
        if (fs.existsSync(target) && readText(target) === content) {
            console.log(`up to date  ${name}`);
        } else if (check) {
            outdated.push(name);
        } else {
            fs.writeFileSync(target, content);
            console.log(`written     ${name}`);
        }
    }
}

if (outdated.length) fail(`out of date, run "npm run build": ${outdated.join(', ')}`);
