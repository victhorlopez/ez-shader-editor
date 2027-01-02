import { top_bar } from '../commands.js';
import { useCommands } from '../useCommands.js';
import { useEditor } from '../useEditor.js';
import { MainMenu } from './MainMenu.jsx';

const button = 'flex h-[30px] shrink-0 cursor-pointer items-center gap-[7px] rounded-[4px] border border-line bg-none! bg-button px-[12px] font-bar text-[13px] font-bold whitespace-nowrap text-light hover:bg-title hover:text-bright';
const main = 'border-accent! bg-accent! text-white! hover:brightness-115';

// The name of the graph, that is also the button to save it
function GraphName() {
    const { files } = useEditor();
    const [{ title, run }] = useCommands(['save_graph']);
    return <button type="button" id="graph_name" title={title} onClick={run}
        className="min-w-0 cursor-pointer truncate rounded-[4px] border-0 bg-none! bg-transparent px-[8px] py-[6px] font-bar text-[14px] font-bold text-bright hover:bg-button">{files.title || 'Untitled'}</button>;
}

// Says that the preview does not follow the graph, and turns it on again
export function LiveUpdateOff() {
    const editor = useEditor();
    if (editor.compiler.live_update) return null;
    return <button type="button" id="live_update_off" title="The preview does not change with the graph. Click to turn it on" className={button}
        onClick={() => editor.compiler.setLiveUpdate(true)}><i className="fa fa-pause" />Live update is off</button>;
}

// What is used the most. The rest is in the menu
export function TopBar() {
    const commands = useCommands(top_bar);
    return <div id="top_bar" className="absolute inset-x-0 top-0 flex h-[44px] items-center gap-[8px] rounded-[4px] bg-panel px-[8px] text-light">
        <MainMenu className={`${button} text-[15px]!`} />
        <GraphName />
        <div className="grow" />
        <LiveUpdateOff />
        {commands.map(({ id, label, title, icon, is_on, run }) => <button key={id} type="button" id={id} title={title} aria-pressed={is_on}
            className={`${button} ${id === 'export_code' ? main : is_on ? 'text-accent!' : ''}`} onClick={run}><i className={`fa ${icon}`} />{label}</button>)}
    </div>;
}
