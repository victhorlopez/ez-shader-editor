import { listCredits } from '../../editor/credits.js';
import { meshes, model_mesh } from '../../editor/scene.js';
import { preview_switches } from '../commands.js';
import { Flyout } from '../controls/Flyout.jsx';
import { Folder, RowList } from '../controls/Folder.jsx';
import { CheckField } from '../controls/fields.jsx';
import { Icon } from '../controls/Icon.jsx';
import { ActionRow } from '../controls/Row.jsx';
import { Settings } from '../controls/Settings.jsx';
import { usePopup } from '../popups/PopupProvider.jsx';
import { useCommands } from '../useCommands.js';
import { useEditor } from '../useEditor.js';

const button = 'preview-button floating grid h-[30px] w-[30px] shrink-0 cursor-pointer place-items-center p-0 text-light hover:text-accent';
const OPEN = 'open'; // the option to choose a file

// The addresses of a text as links, and the rest as it is
const linkAddresses = (text) => text.split(/(\s+)/).map((part, i) => (/^https?:\/\//i.test(part) ? <Link key={i} url={part}>{part}</Link> : part));

const Link = ({ url, children }) => <a href={url} target="_blank" rel="noopener noreferrer" className="text-light hover:text-accent">{children}</a>;

// Who made the graph, its license and whose work it is based on. Graphs are files that people share, so only the addresses of web pages are links.
export function Credits() {
    const editor = useEditor();
    const { material, postprocess } = editor.document.credits;
    const list = listCredits({ material, postprocess: editor.compiler.has_effect ? postprocess : null });
    if (!list.length) return null;
    return <div id="credits" className="absolute bottom-[12px] left-[12px] max-w-[calc(100%-24px)] rounded-control bg-back/70 px-[9px] py-[4px] text-tiny text-light wrap-anywhere">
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
        className="preview-button h-[30px] max-w-[150px] min-w-0 border-line! bg-panel/88! py-0! text-small backdrop-blur-sm">
        {meshes.filter(({ id, is_hidden }) => !is_hidden || id === mesh).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        {preview.has_model && <option value={model_mesh}>Your model</option>}
        <option value={OPEN}>Open your model...</option>
    </select>;
}

// A row that turns something on and off
function Switch({ id, label, title, is_on, run }) {
    return <li className="cr" title={title}>
        <label className="flex min-h-row cursor-pointer items-center gap-[10px] px-[14px]">
            <span className="w-[38%] shrink-0 text-text">{label}</span>
            <CheckField id={id} value={is_on} onChange={run} />
        </label>
    </li>;
}

// How the material is seen
function PreviewSettings() {
    const editor = useEditor();
    const popups = usePopup();
    const switches = useCommands(preview_switches);
    const chooseEnvironment = () => popups.open('image', { kind: 'cubemap', onPick: (file) => editor.setEnvironment(file) });
    return <div className="w-[330px] max-w-full"><RowList id="preview_settings">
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
        <Flyout id="preview_menu" icon="settings" title="Light, environment and what is shown" align="right" beside=".panel" className={button}><PreviewSettings /></Flyout>
        <button type="button" id={id} title={title} aria-label={title} aria-pressed={is_on} className={button} onClick={run}><Icon name={icon} size={15} /></button>
    </div>;
}
