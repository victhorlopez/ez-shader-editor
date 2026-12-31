// Builds the editor's library bundles from the git submodules in libs/.
//
//   npm run build   write the bundles to js/external/ and to each library's dist/
//   npm run check   write nothing, fail if any of those files is out of date
//
// If libs/ is empty, run: git submodule update --init

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const editorDir = path.dirname(fileURLToPath(import.meta.url));
const libsDir = path.join(editorDir, 'libs');

// Files are joined in the order listed, so dependencies go first.
// A root is a folder or a single file. Every .js file under `roots` must be listed: a new file fails the build until it is added.
const bundles = [
    {
        repo: 'litegraph.js',
        output: 'litegraph.js',
        roots: ['src/litegraph.js', 'src/shader_lib'],
        files: [
            'src/litegraph.js', // from upstream, unmodified
            'src/shader_lib/core/shader_graph.js',
            'src/shader_lib/core/code_piece.js',
            'src/shader_lib/core/shader_code.js',
            'src/shader_lib/core/shader_constructor.js',
            'src/shader_lib/frame_time_piece.js',
            'src/shader_lib/piece/1param_func.js',
            'src/shader_lib/piece/2param_func.js',
            'src/shader_lib/piece/3param_func.js',
            'src/shader_lib/piece/constant_piece.js',
            'src/shader_lib/piece/coordinates/camera_to_pixel_ws_piece.js',
            'src/shader_lib/piece/coordinates/depth_piece.js',
            'src/shader_lib/piece/coordinates/pixel_normal_ws_piece.js',
            'src/shader_lib/piece/coordinates/reflected_vector_piece.js',
            'src/shader_lib/piece/coordinates/uvs_piece.js',
            'src/shader_lib/piece/coordinates/vec_to_vec_piece.js',
            'src/shader_lib/piece/coordinates/vertex_pos_ws_piece.js',
            'src/shader_lib/piece/if_piece.js',
            'src/shader_lib/piece/operation.js',
            'src/shader_lib/piece/operations/fresnel_piece.js',
            'src/shader_lib/piece/operations/panner_piece.js',
            'src/shader_lib/piece/textures/texture_sample_cube_piece.js',
            'src/shader_lib/piece/textures/texture_sample_piece.js',
            'src/shader_lib/piece/time_piece.js',
        ],
    },
    {
        repo: 'litegraph.js',
        output: 'nodes_for_shader_editor.js',
        roots: ['src/shader_nodes'],
        files: [
            'src/shader_nodes/1param_node.js',
            'src/shader_nodes/2param_node.js',
            'src/shader_nodes/3param_node.js',
            'src/shader_nodes/constants/color.js',
            'src/shader_nodes/constants/constant.js',
            'src/shader_nodes/constants/frame_time.js',
            'src/shader_nodes/constants/time.js',
            'src/shader_nodes/constants/vec2.js',
            'src/shader_nodes/constants/vec3.js',
            'src/shader_nodes/constants/vec4.js',
            'src/shader_nodes/coordinates/cameratopixelws.js',
            'src/shader_nodes/coordinates/depth.js',
            'src/shader_nodes/coordinates/pixelnormalws.js',
            'src/shader_nodes/coordinates/uvs.js',
            'src/shader_nodes/coordinates/vertexposws.js',
            'src/shader_nodes/core/shader_node.js',
            'src/shader_nodes/gl/comps_to_vec.js',
            'src/shader_nodes/gl/preview.js',
            'src/shader_nodes/gl/texturesample.js',
            'src/shader_nodes/gl/texturesamplecube.js',
            'src/shader_nodes/gl/vec_to_components.js',
            'src/shader_nodes/gl/vec_to_vec.js',
            'src/shader_nodes/math/abs.js',
            'src/shader_nodes/math/cos.js',
            'src/shader_nodes/math/exp.js',
            'src/shader_nodes/math/frac.js',
            'src/shader_nodes/math/normalize.js',
            'src/shader_nodes/math/sin.js',
            'src/shader_nodes/operations/operation.js',
            'src/shader_nodes/operations/add.js',
            'src/shader_nodes/operations/clamp.js',
            'src/shader_nodes/operations/div.js',
            'src/shader_nodes/operations/dot.js',
            'src/shader_nodes/operations/fresnel.js',
            'src/shader_nodes/operations/if.js',
            'src/shader_nodes/operations/mix.js',
            'src/shader_nodes/operations/mul.js',
            'src/shader_nodes/operations/panner.js',
            'src/shader_nodes/operations/pow.js',
            'src/shader_nodes/operations/reflect.js',
            'src/shader_nodes/operations/smoothstep.js',
            'src/shader_nodes/operations/sub.js',
        ],
    },
    {
        repo: 'ez-render',
        output: 'ez.render.js',
        roots: ['src'],
        files: [
            'src/ez.render.js',
            'src/entities/entity.js',
            'src/entities/mesh.js',
            'src/entities/scene.js',
            'src/entities/camera.js',
            'src/controllers/cameracontroller.js',
            'src/renderer/renderer.js',
        ],
    },
];

function fail(message) {
    console.error(`build: ${message}`);
    process.exit(1);
}

function readText(file) {
    return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
}

function listScripts(repoDir, root) {
    if (root.endsWith('.js')) return fs.existsSync(path.join(repoDir, root)) ? [root] : [];
    return fs.readdirSync(path.join(repoDir, root), { withFileTypes: true }).flatMap((entry) => {
        const child = `${root}/${entry.name}`;
        if (entry.isDirectory()) return listScripts(repoDir, child);
        return entry.name.endsWith('.js') ? [child] : [];
    });
}

function buildBundle({ repo, output, roots, files }) {
    const repoDir = path.join(libsDir, repo);
    if (!fs.existsSync(path.join(repoDir, 'src'))) {
        fail(`${repo} not found at ${repoDir}. Run: git submodule update --init`);
    }

    const present = roots.flatMap((root) => listScripts(repoDir, root));
    const unlisted = present.filter((file) => !files.includes(file));
    const missing = files.filter((file) => !present.includes(file));
    if (unlisted.length) fail(`add to the ${output} list in build.mjs: ${unlisted.join(', ')}`);
    if (missing.length) fail(`listed for ${output} but not in ${repo}: ${missing.join(', ')}`);

    // The require/declare lines only document dependencies; they are not real modules.
    const sources = files.map((file) =>
        readText(path.join(repoDir, file)).replace(/^[ \t]*(?:EZ\.)?(?:require|declare)\(.*?\);[ \t]*\n/gm, '').trim());

    const header = `// Generated from ${repo}/src by ez-shader-editor/build.mjs. Do not edit.\n\n`;
    return header + sources.join('\n\n') + '\n';
}

const check = process.argv.includes('--check');
// Build everything first, so an error leaves no half-written set of bundles.
const results = bundles.map((bundle) => ({ ...bundle, content: buildBundle(bundle) }));
const outdated = [];

for (const { repo, output, content } of results) {
    const targets = [
        path.join(editorDir, 'js', 'external', output),
        path.join(libsDir, repo, 'dist', output),
    ];
    for (const target of targets) {
        const name = path.relative(editorDir, target);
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
}

if (outdated.length) fail(`out of date, run "npm run build": ${outdated.join(', ')}`);
