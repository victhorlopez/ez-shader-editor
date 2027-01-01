import { useRef } from 'react';
import { useEditor } from '../useEditor.js';

const meshes = [
    ['sphere', 'fa-globe', 'Sphere'],
    ['shaderball', 'fa-dot-circle-o', 'Shader ball'],
    ['box', 'fa-cube', 'Cube'],
    ['plane', 'fa-square-o', 'Plane'],
    ['floor', 'fa-minus', 'Floor'],
    ['pool', 'fa-tint', 'Pool, to see through water'],
    ['torus', 'fa-circle-o', 'Torus'],
    ['lee', 'fa-user', 'Lee'],
    ['suzanne', 'fa-smile-o', 'Suzanne'],
    ['grass', 'fa-leaf', 'Blade of grass'],
];

function Button({ id, icon, title, is_off, onClick }) {
    return <div className="float-left mr-[7px] cursor-pointer font-bar text-[16px] font-bold text-text hover:text-bright">
        <a id={id} title={title} aria-pressed={is_off === undefined ? undefined : !is_off} className={is_off ? 'opacity-40' : ''} onClick={onClick}><i className={`fa ${icon}`} /></a>
    </div>;
}

// Whose work the graph is based on. Graphs are files that people share, so only the addresses of web pages are links.
export function Credits() {
    const { based_on } = useEditor();
    if (!based_on) return null;
    return <div id="credits" className="absolute bottom-[12px] left-[12px] max-w-[calc(100%-24px)] rounded-[3px] bg-back/80 px-[7px] py-[4px] font-row text-[11px] text-light wrap-anywhere">
        based on: {/^https?:\/\//i.test(based_on)
            ? <a href={based_on} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-bright">{based_on}</a>
            : based_on}
    </div>;
}

// What goes over the preview. Its canvas is next to it, the editor puts it there.
export function PreviewButtons() {
    const editor = useEditor();
    const file = useRef(null);
    return <div id="mesh-changer" className="absolute top-[15px] right-[15px]">
        {meshes.map(([id, icon, title]) => <Button key={id} id={id} icon={icon} title={title} onClick={() => editor.setMesh(id)} />)}
        <Button id="grid" icon="fa-th" title="Toggle Grid" onClick={() => editor.toggleGrid()} />
        <Button id="cubemap" icon="fa-file-image-o" title="Toggle Skybox" onClick={() => editor.toggleSkybox()} />
        {editor.has_lighting && <>
            <Button id="light" icon="fa-lightbulb-o" title="Light, only for the preview" is_off={!editor.view.show_light} onClick={() => editor.toggleLight()} />
            <Button id="environment" icon="fa-cloud" title="Environment, only for the preview" is_off={!editor.view.show_environment} onClick={() => editor.toggleEnvironment()} />
        </>}
        <Button id="drop_mesh" icon="fa-folder-open" title={editor.has_model ? 'Your model. Click it again to choose another one' : 'Your model: choose a .glb or an .obj, or drop it here'}
            onClick={() => editor.has_model && !editor.shows_model ? editor.setMesh('drop_mesh') : file.current.click()} />
        <input ref={file} id="model_file_input" type="file" accept=".glb,.obj" className="hidden" onChange={({ target }) => {
            editor.addModel(target.files[0]);
            target.value = '';
        }} />
    </div>;
}
