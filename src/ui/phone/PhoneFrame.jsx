import { useSyncExternalStore } from 'react';
import { followMouse, onPress } from '../followMouse.js';
import { Splitter } from '../layout/Splitter.jsx';
import { TopBar } from '../panels/TopBar.jsx';
import { useEditor } from '../useEditor.js';
import { Menu } from './Menu.jsx';

const tabs = [
    { id: 'Palette', icon: 'fa-plus', title: 'Add' },
    { id: 'Details', icon: 'fa-sliders', title: 'Node' },
    { id: 'Properties', icon: 'fa-globe', title: 'Material' },
    { id: 'Code', icon: 'fa-code', title: 'Code' },
    { id: 'Agent', icon: 'fa-magic', title: 'Agent' },
];

const toStyle = ({ x, y, width, height }) => ({ left: x, top: y, width, height });

function Button({ icon, title, ...props }) {
    return <button type="button" className="phone-button" title={title} aria-label={title} {...props}><i className={`fa ${icon}`} /></button>;
}

// What is used all the time. The menu has the bar of the big screens, so nothing is missing here
function Bar({ layout, actions }) {
    const { history } = useEditor();
    useSyncExternalStore(history.subscribe, history.getVersion);
    return <div id="phone_bar">
        <Button id="phone_load" icon="fa-folder-open-o" title="Load" onClick={actions.onLoad} />
        <Button id="phone_undo" icon="fa-undo" title="Undo" disabled={!history.can_undo} onClick={() => history.undo()} />
        <Button id="phone_redo" icon="fa-repeat" title="Redo" disabled={!history.can_redo} onClick={() => history.redo()} />
        <Button id="phone_share" icon="fa-link" title="Share" onClick={actions.onShare} />
        <Menu id="phone_more" icon="fa-ellipsis-h" title="More" closes_on_use>
            <TopBar is_full_screen={layout.is_full_screen} onFullScreen={layout.toggleFullScreen} {...actions} />
        </Menu>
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
        <div className="sheet-title touch-none" {...onPress(start)}>{title}<i className={`fa ${layout.is_tall ? 'fa-compress' : 'fa-expand'}`} /></div>
        <Button id="sheet_close" icon="fa-times" title="Close" onClick={layout.closeSheet} />
    </div>;
}

// What goes around the panels in a phone
export function PhoneFrame({ layout, actions }) {
    const editor = useEditor();
    const { areas, sheet } = layout;
    const names = { Details: editor.selected_count ? editor.details.node?.title : null };
    return <>
        <Bar layout={layout} actions={actions} />
        {areas.grip && <Splitter area={areas.grip} horizontal={!areas.is_turned} limits={layout.grip_limits} onMove={layout.moveGrip} />}
        {areas.header && <SheetHeader layout={layout} />}
        <div id="phone_tabs" className={areas.is_turned ? 'is-turned' : ''} style={toStyle(areas.tabs)}>
            {tabs.map(({ id, icon, title }) => <button key={id} type="button" id={`tab_${id}`} aria-pressed={id === sheet} onClick={() => layout.toggleSheet(id)}>
                <i className={`fa ${icon}`} /><span>{names[id] || title}</span>
            </button>)}
        </div>
    </>;
}
