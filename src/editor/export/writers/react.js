import { describeMaterial } from './textures.js';

// GraphMaterial.jsx: the material as a component of React Three Fiber
export function writeComponent(source) {
    const { shader, renderer } = source;
    const { imports, has_textures } = describeMaterial(source);
    const update = renderer.writeUpdate(shader);
    return `// Made with ez-shader-editor. The material for React Three Fiber 9, inside of a mesh:
//
//   <mesh>
//     <sphereGeometry />
//     <GraphMaterial />
//   </mesh>
//
// \`uniforms\` changes the values of material.uniforms, like <GraphMaterial uniforms={{ name: 2 }} />. The other props are of the material.
${has_textures ? '// It waits for its images, so it has to be inside of a <Suspense>.\n' : ''}import { ${has_textures ? 'use, ' : ''}useEffect, useMemo } from 'react';
${update.length ? "import { useFrame } from '@react-three/fiber';\n" : ''}${imports.join('\n')}

${has_textures ? 'let loading = null; // the images are loaded once, for all the components\n\n' : ''}export function GraphMaterial({ uniforms, ...props }) {
${has_textures ? `    const images = use(loading ??= loadTextures(urls));
    const material = useMemo(() => createMaterial(images), [images]);` : '    const material = useMemo(() => createMaterial(), []);'}
    useEffect(() => () => material.dispose(), [material]);
    useEffect(() => {
        for (const [name, value] of Object.entries(uniforms || {})) {
            const uniform = material.uniforms?.[name];
            if (!uniform) console.warn(\`The material does not have the uniform \${name}\`);
            else if (Array.isArray(value) && uniform.value?.fromArray) uniform.value.fromArray(value);
            else uniform.value = value;
        }
    }, [material, uniforms]);
${update.length ? `    useFrame((state, delta) => {
        const time = performance.now() / 1000;
${update.map((line) => `        ${line}\n`).join('')}    });
` : ''}    return <primitive object={material} attach="material" {...props} />;
}
`;
}

// App.jsx: the scene of the preview with the component
export function writeApp({ shader, renderer, view }, { controls, has_environment }) {
    const has_tone_mapping = renderer.has_lighting && view.environment.tone_mapping !== 'None';
    const names = ['createRenderer', 'createSurroundings', 'loadGeometry', 'view', ...(has_environment ? ['addEnvironment'] : [])];
    const hooks = ['useMemo', 'use', 'Suspense', ...(controls || has_environment ? ['useEffect'] : [])].sort();
    return `import { ${hooks.join(', ')} } from 'react';
import { Canvas${controls || has_environment ? ', useThree' : ''} } from '@react-three/fiber';
${controls ? "import { OrbitControls } from 'three/addons/controls/OrbitControls.js';\n" : ''}import { GraphMaterial } from './GraphMaterial.jsx';
import { ${names.join(', ')} } from './stage.js';

const geometry_loading = loadGeometry();
${controls ? `
function Controls() {
    const { camera, gl } = useThree();
    useEffect(() => {
        const controls = new OrbitControls(camera, gl.domElement);
        controls.target.set(...view.mesh);
        controls.update();
        return () => controls.dispose();
    }, [camera, gl]);
    return null;
}
` : ''}${has_environment ? `
function Environment() {
    const scene = useThree(({ scene }) => scene);
    useEffect(() => { addEnvironment(scene); }, [scene]);
    return null;
}
` : ''}
function Mesh() {
    const geometry = use(geometry_loading);
    return <${shader.instances > 1 ? 'instancedMesh args={[null, null, view.instances]}' : 'mesh'} geometry={geometry} position={view.mesh} frustumCulled={false} renderOrder={2}>
        <GraphMaterial />
    </${shader.instances > 1 ? 'instancedMesh' : 'mesh'}>;
}

export function App() {
    const surroundings = useMemo(createSurroundings, []);
    // \`flat\` is without ${has_tone_mapping ? 'the tone mapping of React Three Fiber, the one of the editor is in the view' : 'tone mapping, like in the editor'}. The material needs the renderer of stage.js
    return <Canvas flat gl={createRenderer} camera={view.camera} onCreated={${has_tone_mapping ? `({ camera, gl }) => {
        camera.lookAt(...view.mesh);
        gl.toneMapping = view.tone_mapping;
    }` : '({ camera }) => camera.lookAt(...view.mesh)'}}>
        <primitive object={surroundings} />
${has_environment ? '        <Environment />\n' : ''}${controls ? '        <Controls />\n' : ''}        <Suspense fallback={null}>
            <Mesh />
        </Suspense>
    </Canvas>;
}
`;
}

export function writeEntry() {
    return `import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';

createRoot(document.querySelector('#root')).render(<App />);
`;
}

// The versions that were tested with these files
export const dependencies = { '@react-three/fiber': '^9.8.2', react: '^19.3.1', 'react-dom': '^19.3.1' };
export const development = { '@vitejs/plugin-react': '^6.4.0' };

export function writeConfig() {
    return `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({ plugins: [react()] });
`;
}
