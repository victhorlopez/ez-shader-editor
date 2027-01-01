// The scene of the preview as the files of a project of three.js, for Export. What is different between the renderers comes from them.

const number = (value) => String(Math.round(value * 10000) / 10000);
export const numbers = (values) => Array.from(values, number).join(', ');

/**
 * The code of main.js
 *
 *   imports      lines after the one of THREE
 *   three        the module of THREE
 *   renderer     lines that make `renderer`
 *   setup        lines that add the lights and the environment to `scene`, they can use `camera`
 *   material     expression that makes the material
 *   mesh         {call, functions}: expression that makes the geometry, and the source of the functions that it needs
 *   instances    how many copies of the mesh
 *   pool         source of the function that makes what is under the water, or null
 *   camera       its position
 *   update       lines for each frame, they can use `time` in seconds
 */
export function writeMain({ three, imports, renderer, setup, material, mesh, instances, pool, camera, has_controls, update }) {
    const functions = [...mesh.functions, ...(pool ? [pool] : [])];
    return `// Made with ez-shader-editor: the scene of its preview.
import * as THREE from '${three}';
${has_controls ? "import { OrbitControls } from 'three/addons/controls/OrbitControls.js';\n" : ''}${imports.map((line) => `${line}\n`).join('')}
${renderer.join('\n')}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x333333);
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
camera.position.set(${numbers(camera)});
${has_controls ? `const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.5, 0);
controls.update();` : 'camera.lookAt(0, 0.5, 0);'}

${setup.length ? `${setup.join('\n')}\n\n` : ''}const material = ${material};
const geometry = ${mesh.call};
const mesh = ${instances > 1 ? `new THREE.InstancedMesh(geometry, material, ${instances}); // the shader moves each copy with its number` : 'new THREE.Mesh(geometry, material);'}
mesh.position.set(0, 0.5, 0);
mesh.frustumCulled = false; // the vertices can be moved by the shader
mesh.renderOrder = 2;
scene.add(mesh);
${pool ? `
const pool = createPool();
pool.position.copy(mesh.position);
scene.add(pool);
` : ''}
function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

renderer.setAnimationLoop((${update.length ? 'now' : ''}) => {
${update.map((line) => `    ${line}\n`).join('')}    renderer.render(scene, camera);
});
${functions.map((code) => `\n${code}\n`).join('')}`;
}

/**
 * The page that runs it
 *
 *   script      the code, if it is inside of the page. Without it, it is in main.js
 *   has_vite    Vite finds three.js in node_modules. Without it, it comes from a CDN
 */
export function writePage(version, { script, has_vite }) {
    const url = `https://cdn.jsdelivr.net/npm/three@${version}`;
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Made with ez-shader-editor</title>
    <style>
        body { margin: 0; overflow: hidden; background: #333; }
        canvas { display: block; }
    </style>
${has_vite ? '' : `    <script type="importmap">
    { "imports": {
        "three": "${url}/build/three.module.js",
        "three/webgpu": "${url}/build/three.webgpu.js",
        "three/tsl": "${url}/build/three.tsl.js",
        "three/addons/": "${url}/examples/jsm/"
    } }
    </script>
`}</head>
<body>
${script ? `    <script type="module">
${script.replace(/<(\/script|!--)/gi, '<\\$1')}
    </script>` : `${has_vite ? '' : '    <!-- Browsers do not load modules from a file: open it with a local server, like: npx serve -->\n'}    <script type="module" src="./main.js"></script>`}
</body>
</html>
`;
}

export function writePackage(version) {
    return `${JSON.stringify({
        name: 'ez-shader-scene',
        private: true,
        type: 'module',
        scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
        dependencies: { three: `^${version}` },
        devDependencies: { vite: '^8.4.6' },
    }, null, 2)}\n`;
}
