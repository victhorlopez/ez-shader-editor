import { useEffect, useRef, useState } from 'react';
import { loadList } from '../../editor/assets.js';
import { MATERIAL_PREFIX } from '../../editor/editor.js';
import { getPalette } from '../../editor/palette.js';
import { Folder, RowList } from '../controls/Folder.jsx';
import { ActionRow } from '../controls/Row.jsx';
import { useEditor } from '../useEditor.js';

// The nodes, to drag them to the graph
export function Palette({ hidden }) {
    const [categories] = useState(getPalette);
    const [text, setText] = useState('');
    const editor = useEditor();
    const [examples, setExamples] = useState([]);
    const file = useRef(null);
    useEffect(() => { loadList('graph').then((names) => setExamples(names.filter(Boolean)), console.error); }, []);
    // not replaceAll: litegl has another one
    const materials = examples.map((name) => ({ id: MATERIAL_PREFIX + name, title: name.replace(/_/g, ' ') }));
    const matches = ({ title }) => title.toLowerCase().includes(text.toLowerCase());
    return <div id="palette" className={`h-full flex-col ${hidden ? 'hidden' : 'flex'}`}>
        <input type="search" placeholder="search" value={text} onChange={(event) => setText(event.target.value)}
            className="search mx-[23px] my-[14px] w-4/5 shrink-0 rounded-[3px] border border-title bg-title px-[8px] py-[7px] text-[12px] text-field outline-none
                placeholder:text-[#777] focus:border-white/10 focus:bg-[#484848] focus:text-text" />
        <RowList className="palette-list scroll-thin min-h-0 flex-1 overflow-auto shadow-[0_0_8px_rgba(0,0,0,0.7)]">
            {categories.map(({ name, nodes }) => <Folder key={name} title={name} hidden={![...nodes, ...(name === 'materials' ? materials : [])].some(matches)}>
                {nodes.map((node) => <ActionRow key={node.id} name={node.title} hidden={!matches(node)} id={node.id} draggable
                    onDragStart={(event) => event.dataTransfer.setData('text', node.id)} />)}
                {name === 'materials' && <>
                    {/* the other graphs, each one is a node */}
                    {materials.map((material) => <ActionRow key={material.id} name={material.title} hidden={!matches(material)} id={material.id} draggable
                        onDragStart={(event) => event.dataTransfer.setData('text', material.id)} />)}
                    <ActionRow name="From file..." hidden={text !== ''} id="material_file" onClick={() => file.current.click()} />
                </>}
            </Folder>)}
        </RowList>
        <input ref={file} type="file" accept=".json" className="hidden" onChange={({ target }) => {
            if (target.files[0]) editor.addMaterialFromFile(target.files[0]);
            target.value = ''; // the same one can be chosen again
        }} />
    </div>;
}
