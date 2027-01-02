import { top_bar } from '../commands.js';
import { Icon } from '../controls/Icon.jsx';
import { ViewSwitch } from '../overlays/GraphSwitch.jsx';
import { useCommands } from '../useCommands.js';
import { useEditor } from '../useEditor.js';
import { MainMenu } from './MainMenu.jsx';

// The name of the graph, that is also the button to save it
function GraphName() {
    const { files } = useEditor();
    const [{ title, run }] = useCommands(['save_graph']);
    return <button type="button" id="graph_name" title={title} onClick={run} className="btn btn-quiet block! min-w-0 truncate px-[8px] text-light">{files.title || 'Untitled'}</button>;
}

// Says that the preview does not follow the graph, and turns it on again
export function LiveUpdateOff() {
    const editor = useEditor();
    if (editor.compiler.live_update) return null;
    return <button type="button" id="live_update_off" title="The preview does not change with the graph. Click to turn it on" className="btn text-warning"
        onClick={() => editor.compiler.setLiveUpdate(true)}><Icon name="pause" size={14} />Live update is off</button>;
}

// What is used the most. The rest is in the menu. `views` are what can be seen in the center, see ViewSwitch
export function TopBar({ views }) {
    const commands = useCommands(top_bar);
    return <div id="top_bar" className="absolute inset-x-0 top-0 z-122 grid h-top grid-cols-[1fr_auto_1fr] items-center gap-[12px] border-b border-line bg-panel px-[12px]">
        <div className="flex min-w-0 items-center gap-[6px]">
            <MainMenu className="btn btn-icon btn-quiet" />
            <GraphName />
        </div>
        {views.length ? <ViewSwitch id="view_switch" views={views} /> : <span />}
        <div className="flex items-center justify-end gap-[8px]">
            <LiveUpdateOff />
            {commands.map(({ id, label, title, icon, run }) => <button key={id} type="button" id={id} title={title}
                className={`btn ${id === 'export_code' ? 'btn-main' : ''}`} onClick={run}><Icon name={icon} size={15} />{label}</button>)}
        </div>
    </div>;
}
