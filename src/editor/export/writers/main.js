import { describeMaterial } from './textures.js';

// main.js: the scene, with only three.js. What depends on the renderer is in stage.js
export function writeMain(source, { controls, has_environment, has_pipeline }) {
    const { shader, renderer } = source;
    const { imports, has_textures } = describeMaterial(source);
    const update = renderer.writeUpdate(shader);
    const names = ['createRenderer', 'createSurroundings', 'loadGeometry', 'view', ...(has_environment ? ['addEnvironment'] : [])];
    const render = has_pipeline ? 'pipeline.render()' : 'renderer.render(scene, camera)';
    return `// Made with ez-shader-editor: the scene of its preview.
import { ${shader.instances > 1 ? 'InstancedMesh' : 'Mesh'}, PerspectiveCamera, Scene } from 'three';
${controls ? "import { OrbitControls } from 'three/addons/controls/OrbitControls.js';\n" : ''}${imports.join('\n')}
${has_pipeline ? "import { createPipeline } from './pipeline.js';\n" : ''}import { ${names.join(', ')} } from './stage.js';

const renderer = await createRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.querySelector('#root').append(renderer.domElement);

const scene = new Scene();
scene.add(createSurroundings());
${has_environment ? 'await addEnvironment(scene);\n' : ''}
const camera = new PerspectiveCamera(view.camera.fov, 1, view.camera.near, view.camera.far);
camera.position.set(...view.camera.position);
${controls ? `const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(...view.mesh);
controls.update();` : 'camera.lookAt(...view.mesh);'}

const material = createMaterial(${has_textures ? 'await loadTextures(urls)' : ''});
const geometry = await loadGeometry();
const mesh = ${shader.instances > 1 ? 'new InstancedMesh(geometry, material, view.instances)' : 'new Mesh(geometry, material)'};
mesh.position.set(...view.mesh);
mesh.frustumCulled = false; // the vertices can be moved by the shader
mesh.renderOrder = 2;
scene.add(mesh);
${has_pipeline ? 'const pipeline = await createPipeline(renderer, scene, camera);\n' : ''}
function resize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

${update.length ? `let last = performance.now() / 1000;
renderer.setAnimationLoop(() => {
    const time = performance.now() / 1000;
    const delta = time - last;
    last = time;
${update.map((line) => `    ${line}\n`).join('')}    ${render};
});` : `renderer.setAnimationLoop(() => ${render});`}
`;
}
