import { Icon } from '../controls/Icon.jsx';
import { followMouse, onPress } from '../followMouse.js';
import { Splitter } from '../layout/Splitter.jsx';
import { MainMenu } from '../panels/MainMenu.jsx';
import { LiveUpdateOff } from '../panels/TopBar.jsx';
import { useCommands } from '../useCommands.js';
import { useEditor } from '../useEditor.js';

const tabs = [
    { id: 'Palette', icon: 'add', title: 'Add' },
    { id: 'Details', icon: 'node', title: 'Node' },
    { id: 'Properties', icon: 'material', title: 'Material' },
    { id: 'Code', icon: 'code', title: 'Code' },
    { id: 'Agent', icon: 'agent', title: 'Agent' },
];

const toStyle = ({ x, y, width, height }) => ({ left: x, top: y, width, height });

function Button({ icon, title, ...props }) {
    return <button type="button" className="phone-button" title={title} aria-label={title} {...props}><Icon name={icon} size={20} /></button>;
}

// What is used all the time. The menu has the rest of the bar of the big screens, so nothing is missing here
function Bar() {
    const [undo, redo, export_code] = useCommands(['undo', 'redo', 'export_code']);
    return <div id="phone_bar">
        <MainMenu className="phone-button" others={['use_agent', 'publish']} />
        <LiveUpdateOff />
        <Button id="phone_undo" icon="undo" title="Undo" disabled={undo.is_disabled} onClick={undo.run} />
        <Button id="phone_redo" icon="redo" title="Redo" disabled={redo.is_disabled} onClick={redo.run} />
        <Button id="phone_export" icon={export_code.icon} title="Export" onClick={export_code.run} />
    </div>;
}

function SheetHeader({ layout }) {
    const { areas, sheet } = layout;
    const title = tabs.find(({ id }) => id === sheet).title;

    function start(event) {
        event.preventDefault();
        const measure = (event) => areas.is_turned ? event.clientX : event.clientY;
        const from = measure(event);
        followMouse(() => {}, (event) => layout.moveSheet(measure(event) - from));
    }

    return <div id="sheet_header" style={toStyle(areas.header)}>
        <div className="sheet-title touch-none" {...onPress(start)}>{title}<Icon name={layout.is_tall ? 'collapse' : 'expand'} size={13} /></div>
        <Button id="sheet_close" icon="close" title="Close" onClick={layout.closeSheet} />
    </div>;
}

// What goes around the panels in a phone
export function PhoneFrame({ layout }) {
    const editor = useEditor();
    const { areas, sheet } = layout;
    const names = { Details: editor.graph_view.selected_count ? editor.inspector.details.node?.title : null };
    return <>
        <Bar />
        {areas.grip && <Splitter area={areas.grip} horizontal={!areas.is_turned} limits={layout.grip_limits} onMove={layout.moveGrip} />}
        {areas.header && <SheetHeader layout={layout} />}
        <div id="phone_tabs" className={areas.is_turned ? 'is-turned' : ''} style={toStyle(areas.tabs)}>
            {tabs.map(({ id, icon, title }) => <button key={id} type="button" id={`tab_${id}`} aria-pressed={id === sheet} onClick={() => layout.toggleSheet(id)}>
                <Icon name={icon} size={19} /><span>{names[id] || title}</span>
            </button>)}
        </div>
    </>;
}
