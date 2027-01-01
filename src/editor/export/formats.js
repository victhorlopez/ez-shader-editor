/**
 * What can be exported. To add another one, put it here: the popup and the destinations do not know which ones there are.
 *
 *   label, help
 *   needs        methods of the renderer, see renderers.js. Without them it can't be chosen
 *   choices      ids of `choices` that it has. {with: id} if it only does something with another one
 *   is_project   if it can run by itself with the choice `vite`
 *   kind         of the graph, see postprocess.js. Without it, it is for both
 *   create       (source, options, assets) => promise of {files, notes}. The first file is the one to look at, and the ones of
 *                `assets` are added at the end. source is {kind, shader, file, effects, renderer, view}, and file is what exportFile of the
 *                target returns. They are of the material: the one that is open, or the one under a post-process. effects are the
 *                post-processes, [{name, shader, exportFile}]: the ones over the material, or only the one that is open, that also has its file
 *
 * options has the values of the choices, and is_inline, if all the files have to be text.
 */
import { link } from './linker.js';
import { writeMain } from './writers/main.js';
import { writePackage, writePage } from './writers/page.js';
import * as react from './writers/react.js';
import { createEffects, describeEffect } from './writers/effects.js';
import { writeTextures } from './writers/textures.js';

/**
 * The checkboxes, or a list with `values`
 *
 *   initial     its value the first time
 *   needs       like in the formats
 *   excludes    the ones that do nothing with it
 *   is_possible (source) => if it does something with this graph
 */
export const choices = {
    images: { label: 'Images', help: 'The textures of the graph', initial: true, needs: ['getCubeFaces'] },
    vite: { label: 'npm project', help: 'The whole preview, to run it with Vite: npm install, npm run dev', initial: false },
    postprocess: { label: 'Post-process', help: 'The ones of the list, over the whole scene', initial: true, needs: ['writePipeline'],
        is_possible: ({ kind, effects }) => kind === 'material' && effects.length > 0 },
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

// What is around the components to run them with Vite. `post` is how App draws the post-processes, see writeApp
async function createReactProject(source, { controls }, assets, { has_environment, is_hdr }, post) {
    return [
        ...text('App.jsx', react.writeApp(source, { controls, has_environment, post })),
        ...await createStage(source, assets, { has_environment, is_hdr }),
        ...text('main.jsx', react.writeEntry()),
        ...text('index.html', writePage({ entry: 'main.jsx' })),
        ...text('vite.config.js', react.writeConfig()),
        ...text('package.json', writePackage({ ...react.dependencies, three: `^${source.renderer.three_version}` }, react.development)),
    ];
}

// The post-processes of a scene. The one that is open is always there, and the ones of a material are a choice
const getEffects = ({ kind, effects }, { postprocess }) => (kind === 'postprocess' || postprocess ? createEffects(effects) : []);

const material = {
    kind: 'material',
    label: 'Material',
    help: 'To use it in your own scene',
    choices: { images: {}, graph: {}, single: {} },
    async create(source, { images, single }, assets) {
        const { name, content } = source.file;
        const textures = images ? (await writeTextures([source], source.renderer, assets, { images })).text : null;
        if (single && textures) return { files: text(name, link([content, textures])) };
        return { files: [...text(name, content), ...text('textures.js', textures)] };
    },
};

const postprocess = {
    label: 'Post-process',
    help: 'To use it in your own scene, with any material',
    kind: 'postprocess',
    choices: { images: {}, graph: {}, single: {} },
    async create({ effects: [effect], renderer }, { images, single }, assets) {
        const { name, content } = effect.file;
        const { urls_name } = describeEffect(effect);
        const textures = images ? (await writeTextures([{ shader: effect.shader, name: urls_name }], renderer, assets, { images })).text : null;
        if (single && textures) return { files: text(name, link([content, textures])) };
        return { files: [...text(name, content), ...text('textures.js', textures)] };
    },
};

const react_material = {
    kind: 'material',
    label: 'React component',
    help: 'For React Three Fiber',
    needs: ['writeStage'],
    choices: { images: {}, vite: {}, postprocess: { with: 'vite' }, environment: { with: 'vite' }, controls: { with: 'vite' }, graph: {}, single: {} },
    is_project: true,
    async create(source, options, assets) {
        const { images, environment, vite, single } = options;
        const { file, renderer } = source;
        const component = react.writeComponent(source);
        const effects = getEffects(source, options);
        const textures = await writeTextures([source, ...effects.map(({ shader, urls_name: name }) => ({ shader, name }))], renderer, assets, { images, environment });
        if (single) return { files: text('GraphMaterial.jsx', link([file.content, ...(textures.text ? [textures.text] : []), component])) };
        const files = [...text('GraphMaterial.jsx', component), ...text(file.name, file.content), ...text('textures.js', textures.text)];
        if (!vite) return { files };
        const pipeline = effects.length ? [...text('pipeline.js', renderer.writePipeline(effects)), ...effects.flatMap(({ file, path }) => text(path, file.content))] : [];
        return { files: [...files, ...pipeline, ...await createReactProject(source, options, assets, textures, effects.length ? 'pipeline' : null)] };
    },
};

const react_postprocess = {
    label: 'React component',
    help: 'For React Three Fiber, inside of its Canvas',
    kind: 'postprocess',
    needs: ['writeStage'],
    choices: { images: {}, vite: {}, environment: { with: 'vite' }, controls: { with: 'vite' }, graph: {}, single: {} },
    is_project: true,
    async create(source, options, assets) {
        const { images, environment, vite, single } = options;
        const { file, renderer, effects: [effect] } = source;
        const { urls_name: name } = describeEffect(effect);
        const component = react.writeEffectComponent(effect);
        const textures = await writeTextures([...(vite ? [source] : []), { shader: effect.shader, name }], renderer, assets, { images, environment });
        if (single) return { files: text('GraphPostProcess.jsx', link([effect.file.content, ...(textures.text ? [textures.text] : []), component])) };
        const files = [...text('GraphPostProcess.jsx', component), ...text(effect.file.name, effect.file.content), ...text('textures.js', textures.text)];
        if (!vite) return { files };
        return { files: [...files, ...text('GraphMaterial.jsx', react.writeComponent(source)), ...text(file.name, file.content),
            ...await createReactProject(source, options, assets, textures, 'component')] };
    },
};

const scene = {
    label: 'Scene',
    help: 'The whole preview, ready to run: three.js, mesh, lights and camera',
    needs: ['writeStage'],
    choices: { images: {}, postprocess: {}, environment: {}, controls: {}, vite: {}, graph: {}, single: {} },
    is_project: true,
    async create(source, options, assets) {
        const { images, environment, controls, vite, single } = options;
        const { file, renderer } = source;
        const { three_version } = renderer;
        const effects = getEffects(source, options);
        const { text: textures, has_environment, is_hdr } = await writeTextures([source, ...effects.map(({ shader, urls_name: name }) => ({ shader, name }))],
            renderer, assets, { images, environment });
        const stage = await createStage(source, assets, { has_environment, is_hdr });
        const pipeline = effects.length ? renderer.writePipeline(effects) : null;
        const main = writeMain(source, { controls, has_environment, has_pipeline: !!pipeline });
        if (single) {
            const script = link([file.content, ...(textures ? [textures] : []), ...effects.map(({ file }) => file.content), ...(pipeline ? [pipeline] : []),
                ...stage.map(({ text }) => text), main], true);
            return { files: text('index.html', writePage({ script, three_version })) };
        }
        return {
            files: [
                ...text('main.js', main),
                ...text(file.name, file.content),
                ...text('textures.js', textures),
                ...text('pipeline.js', pipeline),
                ...effects.flatMap(({ file, path }) => text(path, file.content)),
                ...stage,
                ...text('index.html', writePage({ entry: 'main.js', three_version: vite ? null : three_version })),
                ...(vite ? text('package.json', writePackage({ three: `^${three_version}` })) : []),
            ],
        };
    },
};

const glb = {
    kind: 'material',
    label: '3D model (.glb)',
    help: 'The mesh with the material in images, for Blender, Unity, Godot...',
    needs: ['createGlb'],
    choices: { size: {}, graph: {} },
    async create({ shader, renderer, view, effects }, { size }) {
        const { blob, images, notes } = await renderer.createGlb(shader, view, { size: Number(size) });
        return { files: [{ path: 'model.glb', blob, images }], notes: [...notes, ...(effects.length ? ['The post-processes are not in it: they are of the scene, and not of the model'] : [])] };
    },
};

export const formats = { material, postprocess, react: react_material, react_postprocess, scene, glb };
