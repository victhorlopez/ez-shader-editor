import { useMemo, useState } from 'react';
import { getPalette } from '../../editor/palette.js';
import { Folder, RowList } from '../controls/Folder.jsx';
import { ActionRow } from '../controls/Row.jsx';
import { useEditor } from '../useEditor.js';

// The nodes, to drag them to the graph. With a finger they are added with a tap
export function Palette({ hidden, onAdd }) {
    const editor = useEditor();
    const categories = useMemo(() => getPalette(editor.document.kind), [editor.document.kind]);
    const [text, setText] = useState('');
    const matches = ({ title, desc }) => [title, desc].some((value) => value.toLowerCase().includes(text.trim().toLowerCase()));
    return <div id="palette" className={`h-full flex-col ${hidden ? 'hidden' : 'flex'}`}>
        <input type="search" placeholder="search" value={text} onChange={(event) => setText(event.target.value)}
            className="search mx-[23px] my-[14px] w-4/5 shrink-0 rounded-[3px] border border-title bg-title px-[8px] py-[7px] text-[12px] text-field outline-none
                placeholder:text-[#777] focus:border-white/10 focus:bg-[#484848] focus:text-text" />
        <RowList className="palette-list scroll-thin min-h-0 flex-1 overflow-auto shadow-[0_0_8px_rgba(0,0,0,0.7)]">
            {categories.map(({ name, nodes }) => <Folder key={name} title={name} hidden={!nodes.some(matches)}>
                {nodes.map((node) => <ActionRow key={node.id} name={node.title} hidden={!matches(node)} id={node.id} title={node.desc} draggable
                    onClick={({ nativeEvent }) => {
                        if (!['touch', 'pen'].includes(nativeEvent.pointerType)) return;
                        editor.graph_view.addNode(node.id);
                        onAdd();
                    }}
                    onDragStart={(event) => event.dataTransfer.setData('text', node.id)} />)}
            </Folder>)}
        </RowList>
    </div>;
}
