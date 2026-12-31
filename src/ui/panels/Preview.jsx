import { useEditor } from '../useEditor.js';

const meshes = [
    ['sphere', 'fa-globe', 'Sphere'],
    ['box', 'fa-cube', 'Cube'],
    ['plane', 'fa-square-o', 'Plane'],
    ['pool', 'fa-tint', 'Pool, to see through water'],
    ['torus', 'fa-circle-o', 'Torus'],
    ['lee', 'fa-user', 'Lee'],
];

function Button({ id, icon, title, onClick }) {
    return <div className="float-left mr-[7px] cursor-pointer font-bar text-[16px] font-bold text-text hover:text-bright">
        <a id={id} title={title} onClick={onClick}><i className={`fa ${icon}`} /></a>
    </div>;
}

// What goes over the preview. Its canvas is next to it, the editor puts it there.
export function PreviewButtons() {
    const editor = useEditor();
    return <div id="mesh-changer" className="absolute top-[15px] right-[15px]">
        {meshes.map(([id, icon, title]) => <Button key={id} id={id} icon={icon} title={title} onClick={() => editor.setMesh(id)} />)}
        <Button id="grid" icon="fa-th" title="Toggle Grid" onClick={() => editor.toggleGrid()} />
        <Button id="cubemap" icon="fa-file-image-o" title="Toggle Skybox" onClick={() => editor.toggleSkybox()} />
        <Button id="drop_mesh" icon="fa-folder-open" title="Mesh Dropped" onClick={() => editor.setMesh('drop_mesh')} />
    </div>;
}
