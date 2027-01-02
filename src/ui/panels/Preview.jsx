import { listCredits } from '../../editor/credits.js';
import { meshes, model_mesh } from '../../editor/scene.js';
import { preview_switches } from '../commands.js';
import { Flyout } from '../controls/Flyout.jsx';
import { Folder, RowList } from '../controls/Folder.jsx';
import { ActionRow } from '../controls/Row.jsx';
import { Settings } from '../controls/Settings.jsx';
import { usePopup } from '../popups/PopupProvider.jsx';
import { useCommands } from '../useCommands.js';
import { useEditor } from '../useEditor.js';

const button = 'preview-button grid h-[26px] w-[28px] shrink-0 cursor-pointer place-items-center rounded-[4px] border border-line bg-none! bg-back/80 text-[14px] text-light hover:bg-button hover:text-bright';
const OPEN = 'open'; // the option to choose a file

// The addresses of a text as links, and the rest as it is
const linkAddresses = (text) => text.split(/(\s+)/).map((part, i) => (/^https?:\/\//i.test(part) ? <Link key={i} url={part}>{part}</Link> : part));

const Link = ({ url, children }) => <a href={url} target="_blank" rel="noopener noreferrer" className="text-accent hover:text-bright">{children}</a>;

// Who made the graph, its license and whose work it is based on. Graphs are files that people share, so only the addresses of web pages are links.
export function Credits() {
    const editor = useEditor();
    const { material, postprocess } = editor.document.credits;
    const list = listCredits({ material, postprocess: editor.compiler.has_effect ? postprocess : null });
    if (!list.length) return null;
    return <div id="credits" className="absolute bottom-[12px] left-[12px] max-w-[calc(100%-24px)] rounded-[3px] bg-back/80 px-[7px] py-[4px] font-row text-[11px] text-light wrap-anywhere">
        {list.map(({ graph, author, license, based_on }) => <div key={graph}>
            {[
                author && <span key="author">by {author}</span>,
                license && <span key="license">{license.url ? <Link url={license.url}>{license.label}</Link> : license.label}</span>,
                based_on && <span key="based_on">based on: {linkAddresses(based_on)}</span>,
            ].filter(Boolean).flatMap((part, i) => (i ? [' · ', part] : graph === 'postprocess' ? ['Post-FX ', part] : [part]))}
        </div>)}
    </div>;
}

function MeshSelect() {
    const { preview } = useEditor();
    const [{ run: openMesh }] = useCommands(['open_mesh']);
    const { mesh } = preview.view;
    return <select id="mesh_select" title="Mesh" aria-label="Mesh" value={mesh} onChange={({ target }) => (target.value === OPEN ? openMesh() : preview.setMesh(target.value))}
        className="preview-button h-[26px] max-w-[150px] min-w-0 cursor-pointer rounded-[4px] border border-line! bg-back/80 px-[6px] font-bar text-[12px] text-light">
        {meshes.filter(({ id, is_hidden }) => !is_hidden || id === mesh).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        {preview.has_model && <option value={model_mesh}>Your model</option>}
        <option value={OPEN}>Open your model...</option>
    </select>;
}

// A row that turns something on and off
function Switch({ id, label, title, is_on, run }) {
    return <li className="cr h-[27px] overflow-hidden border-l-3 border-l-boolean bg-panel leading-[27px]">
        <label className="flex cursor-pointer" title={title}>
            <span className="w-2/5 shrink-0 pl-[12px]">{label}</span>
            <input id={id} type="checkbox" className="mt-[9px] cursor-pointer" checked={is_on} onChange={run} />
        </label>
    </li>;
}

// How the material is seen
function PreviewSettings() {
    const editor = useEditor();
    const popups = usePopup();
    const switches = useCommands(preview_switches);
    const chooseEnvironment = () => popups.open('image', { kind: 'cubemap', onPick: (file) => editor.setEnvironment(file) });
    return <div className="w-[350px] max-w-full"><RowList id="preview_settings">
        <Folder title="Show">{switches.map((item) => <Switch key={item.id} {...item} />)}</Folder>
        <Folder title="Lighting"><Settings group="Lighting" /></Folder>
        <Folder title="Environment">
            <ActionRow name={`Image: ${editor.document.scene_properties.environment_name}`} onClick={chooseEnvironment} />
            <Settings group="Environment" />
        </Folder>
    </RowList></div>;
}

// What goes over the preview. Its canvas is next to it, the editor puts it there
export function PreviewButtons() {
    const [{ id, icon, title, is_on, run }] = useCommands(['full_screen']);
    return <div id="preview_buttons" className="pointer-events-none absolute inset-x-[12px] top-[12px] z-1 flex gap-[6px] *:pointer-events-auto">
        <MeshSelect />
        <div className="pointer-events-none! grow" />
        <Flyout id="preview_menu" icon="fa-cog" title="Light, environment and what is shown" align="right" className={button}><PreviewSettings /></Flyout>
        <button type="button" id={id} title={title} aria-label={title} aria-pressed={is_on} className={button} onClick={run}><i className={`fa ${icon}`} /></button>
    </div>;
}
