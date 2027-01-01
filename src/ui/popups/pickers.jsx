import { useEffect, useState } from 'react';
import { loadList, paths } from '../../editor/assets.js';
import { useEditor } from '../useEditor.js';
import { Popup } from './Popup.jsx';

const list = 'm-0 w-full list-none p-0 font-row text-[11px] leading-[27px] text-text text-shadow-[0_-1px_0_#111]';

// To choose one of the images that come with the editor
export function ImagePicker({ kind, onPick, onClosed }) {
    const names = useEditor().images[kind];
    const prefix = paths[kind] + (kind === 'cubemap' ? 'thumb_' : ''); // cubemaps are big
    return <Popup title={kind === 'cubemap' ? 'Load Cubemap' : 'Load Texture'} width={300} height={700} onClosed={onClosed}>
        {(close) => <div className="mt-[40px] h-4/5 w-full">
            <ul id="popup-list" className={list}>
                {names.map((name) => <li key={name} className="h-[100px] cursor-pointer overflow-hidden border-y border-t-title border-b-button bg-button pr-[4px] pl-[5px] hover:border-b-accent hover:bg-[#3a3a3a]"
                    onClick={() => { close(); onPick(name); }}>
                    <img src={prefix + name} alt="" className="float-right h-[100px] w-[100px]" />
                    <span className="float-left h-[100px] w-3/5 overflow-hidden text-center leading-[100px] text-ellipsis">{name}</span>
                </li>)}
            </ul>
        </div>}
    </Popup>;
}

function Example({ name, onClick }) {
    const [has_image, setHasImage] = useState(true);
    return <li id={name} className="cursor-pointer overflow-hidden border border-title bg-button hover:border-accent hover:bg-[#3a3a3a]" onClick={onClick}>
        {/* the background is what is seen if there is no image */}
        <div className="graph-image aspect-square bg-line">
            {has_image && <img src={`${paths.graph}thumbs/${name.toLowerCase()}.jpg`} alt="" loading="lazy" className="block h-full w-full" onError={() => setHasImage(false)} />}
        </div>
        <span className="block overflow-hidden px-[4px] text-center text-ellipsis">{name.replaceAll('_', ' ')}</span>
    </li>;
}

/**
 * To choose one of the examples. The images are made with: npm run thumbnails
 *
 *   onPick  gets its name
 *   onLink  gets the link of a graph that was pasted, without it there is no place for that
 *   onFile  when the person wants one of their files, without it there is no button for that
 */
export function GraphPicker({ title, onPick, onLink, onFile, onClosed }) {
    const [names, setNames] = useState([]);
    useEffect(() => { loadList('graph').then((names) => setNames(names.filter(Boolean)), console.error); }, []);
    return <Popup title={title} width={640} height={560} onClosed={onClosed}>
        {(close) => <div className="mt-[40px] h-4/5 w-full">
            {onLink && <form id="graph_link" className="mb-[8px] flex gap-[6px] px-[10px]" onSubmit={(event) => {
                event.preventDefault();
                const text = new FormData(event.currentTarget).get('link').trim();
                if (!text) return;
                close();
                onLink(text);
            }}>
                <input name="link" autoComplete="off" spellCheck={false} placeholder="paste the link of a graph" aria-label="Link of a graph"
                    className="min-w-0 flex-1 rounded-[3px] border border-line bg-back px-[8px] text-light outline-none" />
                <button>Open</button>
            </form>}
            <ul id="popup-list" className={`${list} grid! grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-[10px] p-[10px]!`}>
                {onFile && <li id="material_file" className="flex min-h-[140px] cursor-pointer items-center justify-center border border-title bg-button hover:border-accent hover:bg-[#3a3a3a]"
                    onClick={() => { close(); onFile(); }}>From file...</li>}
                {names.map((name) => <Example key={name} name={name} onClick={() => { close(); onPick(name); }} />)}
            </ul>
        </div>}
    </Popup>;
}
