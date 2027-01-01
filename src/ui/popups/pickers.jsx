import { useEffect, useState } from 'react';
import { loadCatalog, paths } from '../../editor/assets.js';
import { useEditor } from '../useEditor.js';
import { findExamples, getCategories, getTypes } from './examples.js';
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

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

function Example({ example, onClick }) {
    const { name, category, material, features, tags } = example;
    const [has_image, setHasImage] = useState(true);
    return <li id={name} title={[category, ...features, ...tags].join(', ')} className="cursor-pointer overflow-hidden border border-title bg-button hover:border-accent hover:bg-[#3a3a3a]" onClick={onClick}>
        {/* the background is what is seen if there is no image */}
        <div className="graph-image relative aspect-square bg-line">
            {has_image && <img src={`${paths.graph}thumbs/${name.toLowerCase()}.jpg`} alt="" loading="lazy" className="block h-full w-full" onError={() => setHasImage(false)} />}
            <span className="absolute right-[4px] bottom-[4px] rounded-[3px] bg-black/60 px-[5px] text-[10px] leading-[16px] text-light">{capitalize(material)}</span>
        </div>
        <span className="block overflow-hidden px-[4px] text-center text-ellipsis">{name.replaceAll('_', ' ')}</span>
    </li>;
}

function Category({ name, is_active, onClick }) {
    return <button type="button" aria-pressed={is_active} onClick={onClick}
        className={`cursor-pointer rounded-[3px] px-[8px] py-[3px] text-[11px] ${is_active ? 'border-accent! text-bright!' : ''}`}>{name}</button>;
}

const field = 'rounded-[3px] border border-line bg-back px-[8px] text-light outline-none';

/**
 * To choose one of the examples. The images are made with: npm run thumbnails
 *
 *   kind            only the ones of this kind, see `kinds` in postprocess.js. Without it there are all of them
 *   only_materials  hides the ones that are more a scene than a material, until the person asks for them
 *   onPick          gets its name
 *   onLink          gets the link of a graph that was pasted, without it there is no place for that
 *   onFile          when the person wants one of their files, without it there is no button for that
 */
export function GraphPicker({ title, kind, only_materials, onPick, onLink, onFile, onClosed }) {
    const { uses_touch } = useEditor().graph_view;
    const [catalog, setCatalog] = useState([]);
    const [text, setText] = useState('');
    const [category, setCategory] = useState(''); // all of them
    const [material, setMaterial] = useState('');
    const [has_demos, setHasDemos] = useState(!only_materials);
    useEffect(() => { loadCatalog().then(setCatalog, console.error); }, []);

    const of_kind = catalog.filter((example) => !kind || (example.kind === 'postprocess') === (kind === 'postprocess'));
    const available = has_demos ? of_kind : of_kind.filter((example) => example.kind !== 'demo');
    const found = findExamples(available, { text, category, material });
    return <Popup title={title} width={640} height={560} onClosed={onClosed}>
        {(close) => <div className="flex h-full w-full flex-col pt-[42px]">
            {onLink && <form id="graph_link" className="mb-[8px] flex shrink-0 gap-[6px] px-[10px]" onSubmit={(event) => {
                event.preventDefault();
                const text = new FormData(event.currentTarget).get('link').trim();
                if (!text) return;
                close();
                onLink(text);
            }}>
                <input name="link" autoComplete="off" spellCheck={false} placeholder="paste the link of a graph" aria-label="Link of a graph"
                    className={`min-w-0 flex-1 ${field}`} />
                <button>Open</button>
            </form>}
            <div id="graph_filters" className="flex shrink-0 flex-col gap-[8px] px-[10px]">
                <div className="flex items-center gap-[6px]">
                    <input type="search" autoFocus={!uses_touch /* it opens the keyboard */} autoComplete="off" spellCheck={false} placeholder="search: bricks, animated, car..." aria-label="Search the examples"
                        value={text} onChange={(event) => setText(event.target.value)} className={`search min-w-0 flex-1 py-[4px] ${field}`} />
                    <select aria-label="Type of material" value={material} onChange={(event) => setMaterial(event.target.value)} className={field}>
                        <option value="">Any type</option>
                        {getTypes(of_kind).map((type) => <option key={type} value={type}>{capitalize(type)}</option>)}
                    </select>
                    {only_materials && <label className="flex cursor-pointer items-center gap-[4px] text-[11px] whitespace-nowrap">
                        <input type="checkbox" checked={has_demos} onChange={(event) => {
                            setHasDemos(event.target.checked);
                            setCategory(''); // it could be one that only has demos
                        }} />Show demos
                    </label>}
                </div>
                <div role="group" aria-label="Category" className="flex flex-wrap gap-[5px]">
                    {['', ...getCategories(available)].map((name) => <Category key={name} name={name || 'All'} is_active={name === category} onClick={() => setCategory(name)} />)}
                </div>
            </div>
            <div className="scroll-thin min-h-0 flex-1 overflow-auto">
                <ul id="popup-list" className={`${list} grid! grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-[10px] p-[10px]!`}>
                    {onFile && <li id="material_file" className="flex min-h-[140px] cursor-pointer items-center justify-center border border-title bg-button hover:border-accent hover:bg-[#3a3a3a]"
                        onClick={() => { close(); onFile(); }}>From file...</li>}
                    {found.map((example) => <Example key={example.name} example={example} onClick={() => { close(); onPick(example.name); }} />)}
                </ul>
                {catalog.length > 0 && !found.length && <p id="no_examples" className="m-0 p-[10px] text-center text-text">No example matches that.</p>}
            </div>
        </div>}
    </Popup>;
}
