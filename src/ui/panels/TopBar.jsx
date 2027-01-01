import { useEditor } from '../useEditor.js';

const item = `float-left box-border w-[96px] cursor-pointer border border-t-0 border-[#111] border-l-button bg-linear-to-b text-center font-bar text-[16px] font-bold leading-[normal]`;
const idle = 'from-back to-panel text-text hover:from-[#3a3a3a] hover:to-[#4f4f4f] hover:text-bright';
const pressed = 'from-[#3a3a3a] to-[#4f4f4f] text-bright';

function Button({ icon, active, children, ...anchor }) {
    return <div className={`${item} ${active ? pressed : idle}`}>
        <a className="block px-0 py-[4px] whitespace-nowrap text-inherit no-underline" {...anchor}><i className={`fa ${icon} block! text-center`} />{children}</a>
    </div>;
}

function Select({ id, icon, title, value, options, onChange, className }) {
    return <div className={`${item} ${idle} cursor-default`}>
        <i className={`fa ${icon} block! pt-[4px] text-center`} />
        <select id={id} title={title} aria-label={title} value={value ?? ''} onChange={(event) => onChange(event.target.value)}
            className={`mb-[4px] rounded-[3px] border border-line bg-button font-bar font-bold text-inherit ${className}`}>
            {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select>
    </div>;
}

// The link saves the file. It is written when it is clicked
function setFile(event, file) {
    if (!file) return event.preventDefault();
    event.currentTarget.download = file.name;
    event.currentTarget.href = file.url;
}

export function TopBar({ is_full_screen, onFullScreen, onLoad, onShare, onClear, onAbout }) {
    const editor = useEditor();
    const { live_update, materials } = editor;
    return <div className="absolute inset-x-0 top-0 h-[44px] overflow-hidden rounded-[4px] bg-panel text-light">
        <div id="top-buttons" className="ml-[10px]">
            <Button id="load_graph" icon="fa-upload" onClick={onLoad}>Load</Button>
            <Button id="download_code" icon="fa-download" onClick={(event) => setFile(event, editor.saveGraph())}>Download</Button>
            <Button id="export_code" icon="fa-file-code-o" onClick={(event) => setFile(event, editor.exportShader())}>Export</Button>
            <Button id="share" icon="fa-link" onClick={onShare}>Share</Button>
            <Select id="renderer_select" icon="fa-cubes" title="Export as" className="w-[90px] text-[12px]"
                value={editor.renderer_id} options={editor.getRenderers()} onChange={(id) => editor.chooseRenderer(id)} />
            {materials && <Select id="material_select" icon="fa-adjust" title="Material" className="w-[90px] text-[14px]"
                value={editor.material_id} options={materials} onChange={(id) => editor.chooseMaterial(id)} />}
            <Button id="live_update" icon={`fa-refresh ${live_update ? 'fa-spin' : ''}`} active={live_update} onClick={() => editor.setLiveUpdate(!live_update)}>Live Update</Button>
            <Button id="apply" icon="fa-check-circle" onClick={() => editor.compile(true)}>Apply</Button>
            {editor.has_previews && <Button id="node_previews" icon={editor.show_previews ? 'fa-eye' : 'fa-eye-slash'} active={editor.show_previews} onClick={() => editor.togglePreviews()}>Previews</Button>}
            <Button id="clean_graph" icon="fa-trash-o" onClick={onClear}>Clean Up</Button>
            <Button id="change_layout" icon="fa-desktop" onClick={onFullScreen}>{is_full_screen ? 'Edit Graph' : 'Full Screen'}</Button>
            <Button id="about" icon="fa-info" onClick={onAbout}>About</Button>
            <Button id="contact" icon="fa-linkedin-square" href="https://www.linkedin.com/in/victhorlopez/">Contact</Button>
        </div>
    </div>;
}
