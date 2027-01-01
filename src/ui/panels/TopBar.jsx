import { useEditor } from '../useEditor.js';

const box = `float-left box-border cursor-pointer border border-t-0 border-[#111] border-l-button bg-linear-to-b text-center font-bar text-[16px] font-bold leading-[normal]`;
const item = `${box} w-[96px] max-[1200px]:w-[84px] max-[1200px]:text-[14px]`; // all of them fit in 1040 pixels
const idle = 'from-back to-panel text-text hover:from-[#3a3a3a] hover:to-[#4f4f4f] hover:text-bright';
const pressed = 'from-[#3a3a3a] to-[#4f4f4f] text-bright';

function Button({ icon, active, children, ...anchor }) {
    return <div className={`${item} ${active ? pressed : idle}`}>
        <a className="block px-0 py-[4px] whitespace-nowrap text-inherit no-underline" {...anchor}><i className={`fa ${icon} block! text-center`} />{children}</a>
    </div>;
}

// The arrow at the right of a button, with its options. The menu is the one of the browser, over the arrow and transparent
function Options({ id, title, value, options, onChange }) {
    const label = options.find((option) => option.id === value)?.label;
    return <div className={`${box} ${idle} relative flex h-[44px] w-[22px] items-center justify-center focus-within:text-bright focus-within:outline focus-within:-outline-offset-2 focus-within:outline-accent`}>
        <i className="fa fa-caret-down" />
        <select id={id} title={label ? `${title}: ${label}` : title} aria-label={title} value={value ?? ''} onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer bg-button text-[14px] text-light opacity-0">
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

// The link is for search engines, and to open the page in another tab. A normal click opens the window
function openHere(event, onOpen) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    onOpen();
}

export function TopBar({ is_full_screen, onFullScreen, onLoad, onDownload, onExport, onShare, onAgent, has_agent, onNew, onAbout }) {
    const editor = useEditor();
    const { live_update } = editor;
    return <div className="absolute inset-x-0 top-0 h-[44px] overflow-hidden rounded-[4px] bg-panel text-light">
        <div id="top-buttons" className="ml-[10px]">
            <Button id="load_graph" icon="fa-upload" onClick={onLoad}>Load</Button>
            <Button id="download_code" icon="fa-download" onClick={(event) => {
                if (!editor.shows_model) return setFile(event, editor.saveGraph());
                event.preventDefault();
                onDownload();
            }}>Download</Button>
            <Button id="export_code" icon="fa-file-code-o" onClick={onExport}>Export</Button>
            <Options id="renderer_select" title="Export as" value={editor.renderer_id} options={editor.getRenderers()} onChange={(id) => editor.chooseRenderer(id)} />
            <Button id="share" icon="fa-link" onClick={onShare}>Share</Button>
            <Button id="use_agent" icon="fa-magic" active={has_agent} title="Make a material with ChatGPT, Claude or another agent" onClick={onAgent}>AI Agent</Button>
            <Button id="live_update" icon={`fa-refresh ${live_update ? 'fa-spin' : ''}`} active={live_update} onClick={() => editor.setLiveUpdate(!live_update)}>Live Update</Button>
            <Button id="apply" icon="fa-check-circle" onClick={() => editor.compile(true)}>Apply</Button>
            {editor.has_previews && <Button id="node_previews" icon={editor.show_previews ? 'fa-eye' : 'fa-eye-slash'} active={editor.show_previews} onClick={() => editor.togglePreviews()}>Previews</Button>}
            <Button id="clean_graph" icon="fa-file-o" title="Start a new graph" onClick={onNew}>New</Button>
            <Button id="change_layout" icon="fa-desktop" onClick={onFullScreen}>{is_full_screen ? 'Edit Graph' : 'Full Screen'}</Button>
            <Button id="about" icon="fa-info" href="about.html" onClick={(event) => openHere(event, onAbout)}>About</Button>
            <Button id="contact" icon="fa-linkedin-square" href="https://www.linkedin.com/in/victhorlopez/">Contact</Button>
        </div>
    </div>;
}
