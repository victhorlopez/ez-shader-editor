import { listCredits } from '../../editor/credits.js';
import { meshes } from '../../editor/scene.js';
import { preview_tools } from '../commands.js';
import { useCommands } from '../useCommands.js';
import { useEditor } from '../useEditor.js';

function Button({ id, icon, title, is_on, onClick }) {
    return <div className="float-left mr-[7px] cursor-pointer font-bar text-[16px] font-bold text-text hover:text-bright">
        <a id={id} title={title} aria-pressed={is_on} className={is_on === false ? 'opacity-40' : ''} onClick={onClick}><i className={`fa ${icon}`} /></a>
    </div>;
}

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

// What goes over the preview. Its canvas is next to it, the editor puts it there
export function PreviewButtons() {
    const editor = useEditor();
    return <div id="mesh-changer" className="absolute top-[15px] right-[15px]">
        {meshes.map(({ id, icon, label }) => <Button key={id} id={id} icon={icon} title={label} onClick={() => editor.preview.setMesh(id)} />)}
        {useCommands(preview_tools).map(({ id, icon, title, is_on, run }) => <Button key={id} id={id} icon={icon} title={title} is_on={is_on} onClick={run} />)}
    </div>;
}
