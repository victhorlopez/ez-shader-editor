import { useMemo, useState } from 'react';
import { categories as colors } from '../../../theme.config.mjs';
import { getPalette } from '../../editor/palette.js';
import { Folder, RowList } from '../controls/Folder.jsx';
import { getLabel } from '../controls/names.js';
import { useEditor } from '../useEditor.js';

// The nodes, to drag them to the graph. With a finger they are added with a tap
export function Palette({ hidden, onAdd }) {
    const editor = useEditor();
    const categories = useMemo(() => getPalette(editor.document.kind), [editor.document.kind]);
    const [text, setText] = useState('');
    const words = text.trim().toLowerCase();
    const matches = ({ title, desc }) => [title, desc].some((value) => value.toLowerCase().includes(words));
    return <div id="palette" className={`h-full flex-col ${hidden ? 'hidden' : 'flex'}`}>
        <div className="p-[12px] pb-[4px]">
            <input type="search" placeholder="Search nodes" aria-label="Search nodes" value={text} onChange={(event) => setText(event.target.value)} className="search h-[32px] w-full" />
        </div>
        <RowList className="palette-list scroll-thin min-h-0 flex-1 overflow-auto">
            {categories.map(({ name, nodes }) => <Folder key={name} title={name === 'postprocess' ? 'Post-process' : getLabel(name)} color={colors[name]} is_closed is_forced={!!words} hidden={!nodes.some(matches)}>
                {nodes.map((node) => <li key={node.id} className={`cr px-[8px] ${matches(node) ? '' : 'hidden'}`}>
                    <span id={node.id} title={node.desc} draggable
                        className="block cursor-grab truncate rounded-control py-[5px] pr-[8px] pl-[28px] text-text hover:bg-raised hover:text-bright pointer-coarse:py-[11px]"
                        onClick={({ nativeEvent }) => {
                            if (!['touch', 'pen'].includes(nativeEvent.pointerType)) return;
                            editor.graph_view.addNode(node.id);
                            onAdd();
                        }}
                        onDragStart={(event) => event.dataTransfer.setData('text', node.id)}>{node.title}</span>
                </li>)}
            </Folder>)}
        </RowList>
    </div>;
}
