import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useEditor } from '../useEditor.js';

function Tool({ id, icon, title, disabled, onClick }) {
    return <button type="button" id={id} title={title} aria-label={title} disabled={disabled} onClick={onClick}
        className="h-[24px] w-[26px] cursor-pointer rounded-[3px] border-0 bg-back/80 bg-none! text-[14px] text-text hover:text-bright disabled:cursor-default disabled:opacity-40">
        <i className={`fa ${icon}`} />
    </button>;
}

// Finds nodes of the graph. Enter goes to the next one, and Shift+Enter to the previous one
function Find({ onClose }) {
    const editor = useEditor();
    const [text, setText] = useState('');
    const [index, setIndex] = useState(0);
    const input = useRef(null);
    useEffect(() => input.current.focus(), []);
    const nodes = editor.findNodes(text);

    function go(nodes, index) {
        setIndex(index);
        if (nodes.length) editor.showNode(nodes[index]);
    }

    function onKeyDown(event) {
        if (event.key === 'Escape') onClose();
        if (event.key !== 'Enter' || !nodes.length) return;
        go(nodes, (index + (event.shiftKey ? nodes.length - 1 : 1)) % nodes.length);
    }

    return <div id="find" className="flex h-[24px] items-center rounded-[3px] bg-back/95 font-row text-[12px] text-text">
        <input ref={input} type="search" placeholder="find a node" aria-label="Find a node" value={text} onKeyDown={onKeyDown}
            onChange={({ target }) => { setText(target.value); go(editor.findNodes(target.value), 0); }}
            className="search h-full w-[150px] border-0 bg-transparent px-[8px] text-light outline-none" />
        <span id="find_count" className="min-w-[38px] pr-[8px] text-right">{text.trim() && (nodes.length ? `${Math.min(index, nodes.length - 1) + 1}/${nodes.length}` : '0')}</span>
    </div>;
}

// What goes over the graph
export function GraphTools({ hidden, is_finding, onFind }) {
    const editor = useEditor();
    const { history } = editor;
    useSyncExternalStore(history.subscribe, history.getVersion);
    return <div id="graph_tools" className={`absolute top-[12px] right-[12px] flex gap-[3px] ${hidden ? 'hidden' : ''}`}>
        {is_finding && <Find onClose={() => onFind(false)} />}
        <Tool id="undo" icon="fa-undo" title="Undo (Ctrl+Z)" disabled={!history.can_undo} onClick={() => history.undo()} />
        <Tool id="redo" icon="fa-repeat" title="Redo (Ctrl+Shift+Z)" disabled={!history.can_redo} onClick={() => history.redo()} />
        <Tool id="zoom_fit" icon="fa-arrows-alt" title="See everything, or what is selected (F)" onClick={() => editor.zoomToFit()} />
        <Tool id="arrange" icon="fa-sitemap" title="Reorganize the nodes" onClick={() => editor.arrange()} />
        <Tool id="find_node" icon="fa-search" title="Find a node (Ctrl+F)" onClick={() => onFind(!is_finding)} />
    </div>;
}
