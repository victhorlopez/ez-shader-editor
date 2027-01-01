/**
 * What can be exported. To add another one, put it here: the popup and the destinations do not know which ones there are.
 *
 *   label, help
 *   needs        methods of the renderer, see renderers.js. Without them it can't be chosen
 *   choices      ids of `choices` that it has. {with: id} if it only does something with another one
 *   is_project   if it can run by itself with the choice `vite`
 *   create       (source, options, assets) => promise of {files, notes}. The first file is the one to look at, and the ones of
 *                `assets` are added at the end. source is {shader, file, renderer, view}, and file is what exportFile of the target returns
 *
 * options has the values of the choices, and is_inline, if all the files have to be text.
 */
import { link } from './linker.js';
import { writeMain } from './writers/main.js';
import { writePackage, writePage } from './writers/page.js';
import * as react from './writers/react.js';
import { writeTextures } from './writers/textures.js';

/**
 * The checkboxes, or a list with `values`
 *
 *   initial     its value the first time
 *   needs       like in the formats
 *   excludes    the ones that do nothing with it
 */
export const choices = {
    images: { label: 'Images', help: 'The textures of the material', initial: true, needs: ['getCubeFaces'] },
    vite: { label: 'npm project', help: 'The whole preview, to run it with Vite: npm install, npm run dev', initial: false },
    environment: { label: 'Environment', help: 'The image around it, for the reflections and the background', initial: true },
    controls: { label: 'Mouse controls', help: 'Turn around the mesh and zoom', initial: true },
    size: { label: 'Size of the images', initial: '1024', values: ['512', '1024', '2048', '4096'] },
    graph: { label: 'Graph', help: 'To open it again in the editor', initial: false },
    single: { label: 'All in one file', help: 'With the images inside of the code', initial: false, needs: ['getCubeFaces'], excludes: ['vite', 'graph'] },
};

const text = (path, text) => text ? [{ path, text }] : [];

// The modules of the preview that are around the material, in the order that they need
async function createStage({ shader, renderer, view }, assets, { has_environment, is_hdr }) {
    const { modules, file } = await renderer.getMesh(view);
    const mesh_url = file === null ? null : await assets.add(file.path, new Blob([file.data], { type: file.type }));
    return [...modules, { path: 'stage.js', text: renderer.writeStage(shader, view, { mesh_url, has_environment, is_hdr }) }];
}

const material = {
    label: 'Material',
    help: 'To use it in your own scene',
    choices: { images: {}, graph: {}, single: {} },
    async create(source, { images, single }, assets) {
        const { name, content } = source.file;
        const textures = images ? (await writeTextures(source, assets, { images })).text : null;
        if (single && textures) return { files: text(name, link([content, textures])) };
        return { files: [...text(name, content), ...text('textures.js', textures)] };
    },
};

const react_material = {
    label: 'React component',
    help: 'For React Three Fiber',
    needs: ['writeStage'],
    choices: { images: {}, vite: {}, environment: { with: 'vite' }, controls: { with: 'vite' }, graph: {}, single: {} },
    is_project: true,
    async create(source, { images, environment, controls, vite, single }, assets) {
        const { file, renderer } = source;
        const component = react.writeComponent(source);
        const textures = await writeTextures(source, assets, { images, environment });
        if (single) return { files: text('GraphMaterial.jsx', link([file.content, ...(textures.text ? [textures.text] : []), component])) };
        const files = [...text('GraphMaterial.jsx', component), ...text(file.name, file.content), ...text('textures.js', textures.text)];
        if (!vite) return { files };
        const { has_environment } = textures;
        return {
            files: [
                ...files,
                ...text('App.jsx', react.writeApp(source, { controls, has_environment })),
                ...await createStage(source, assets, textures),
                ...text('main.jsx', react.writeEntry()),
                ...text('index.html', writePage({ entry: 'main.jsx' })),
                ...text('vite.config.js', react.writeConfig()),
                ...text('package.json', writePackage({ ...react.dependencies, three: `^${renderer.three_version}` }, react.development)),
            ],
        };
    },
};

const scene = {
    label: 'Scene',
    help: 'The whole preview, ready to run: three.js, mesh, lights and camera',
    needs: ['writeStage'],
    choices: { images: {}, environment: {}, controls: {}, vite: {}, graph: {}, single: {} },
    is_project: true,
    async create(source, { images, environment, controls, vite, single }, assets) {
        const { file, renderer } = source;
        const { three_version } = renderer;
        const { text: textures, has_environment, is_hdr } = await writeTextures(source, assets, { images, environment });
        const stage = await createStage(source, assets, { has_environment, is_hdr });
        const main = writeMain(source, { controls, has_environment });
        if (single) {
            const script = link([file.content, ...(textures ? [textures] : []), ...stage.map(({ text }) => text), main], true);
            return { files: text('index.html', writePage({ script, three_version })) };
        }
        return {
            files: [
                ...text('main.js', main),
                ...text(file.name, file.content),
                ...text('textures.js', textures),
                ...stage,
                ...text('index.html', writePage({ entry: 'main.js', three_version: vite ? null : three_version })),
                ...(vite ? text('package.json', writePackage({ three: `^${three_version}` })) : []),
            ],
        };
    },
};

const glb = {
    label: '3D model (.glb)',
    help: 'The mesh with the material in images, for Blender, Unity, Godot...',
    needs: ['createGlb'],
    choices: { size: {}, graph: {} },
    async create({ shader, renderer, view }, { size }) {
        const { blob, images, notes } = await renderer.createGlb(shader, view, { size: Number(size) });
        return { files: [{ path: 'model.glb', blob, images }], notes };
    },
};

export const formats = { material, react: react_material, scene, glb };
