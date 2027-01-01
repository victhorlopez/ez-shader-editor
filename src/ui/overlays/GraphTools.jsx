import { useEffect, useRef, useState } from 'react';
import { graph_tools, touch_tools } from '../commands.js';
import { useCommands } from '../useCommands.js';
import { useEditor } from '../useEditor.js';

function Tool({ id, icon, title, is_on, is_disabled, run }) {
    return <button type="button" id={id} title={title} aria-label={title} aria-pressed={is_on} disabled={is_disabled} onClick={run}
        className={`${is_on ? 'text-accent!' : ''} h-[24px] w-[26px] cursor-pointer rounded-[3px] border-0 bg-back/80 bg-none! text-[14px] text-text hover:text-bright disabled:cursor-default disabled:opacity-40`}>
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
    const nodes = editor.graph_view.findNodes(text);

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
            onChange={({ target }) => { setText(target.value); go(editor.graph_view.findNodes(target.value), 0); }}
            className="search h-full w-[150px] border-0 bg-transparent px-[8px] text-light outline-none" />
        <span id="find_count" className="min-w-[38px] pr-[8px] text-right">{text.trim() && (nodes.length ? `${Math.min(index, nodes.length - 1) + 1}/${nodes.length}` : '0')}</span>
    </div>;
}

// What goes over the graph
export function GraphTools({ hidden, is_finding, onFind }) {
    const { uses_touch } = useEditor().graph_view;
    const tools = useCommands(graph_tools);
    const touch = useCommands(touch_tools);
    return <div id="graph_tools" className={`absolute top-[12px] right-[12px] flex flex-col items-end gap-[3px] ${hidden ? 'hidden' : ''}`}>
        <div className="flex gap-[3px]">
            {is_finding && <Find onClose={() => onFind(false)} />}
            {tools.map((tool) => <Tool key={tool.id} {...tool} />)}
        </div>
        {uses_touch && <div id="touch_tools" className="flex gap-[3px]">{touch.map((tool) => <Tool key={tool.id} {...tool} />)}</div>}
    </div>;
}
