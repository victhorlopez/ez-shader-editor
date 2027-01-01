import { useSyncExternalStore } from 'react';
import { useEditor } from '../useEditor.js';

function Tool({ id, icon, title, disabled, onClick }) {
    return <button type="button" id={id} title={title} aria-label={title} disabled={disabled} onClick={onClick}
        className="h-[24px] w-[26px] cursor-pointer rounded-[3px] border-0 bg-back/80 bg-none! text-[14px] text-text hover:text-bright disabled:cursor-default disabled:opacity-40">
        <i className={`fa ${icon}`} />
    </button>;
}

// What goes over the graph
export function GraphTools({ hidden }) {
    const { history } = useEditor();
    useSyncExternalStore(history.subscribe, history.getVersion);
    return <div id="graph_tools" className={`absolute top-[12px] right-[12px] flex gap-[3px] ${hidden ? 'hidden' : ''}`}>
        <Tool id="undo" icon="fa-undo" title="Undo (Ctrl+Z)" disabled={!history.can_undo} onClick={() => history.undo()} />
        <Tool id="redo" icon="fa-repeat" title="Redo (Ctrl+Shift+Z)" disabled={!history.can_redo} onClick={() => history.redo()} />
    </div>;
}
