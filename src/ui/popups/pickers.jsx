import { useEffect, useState } from 'react';
import { loadCatalog, paths } from '../../editor/assets.js';
import { useEditor } from '../useEditor.js';
import { findExamples, findSaved, getCategories, getTypes } from './examples.js';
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

const grid = 'grid! grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-[10px] p-[10px]!';

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

const parts = { material: 'Graph', postprocess: 'Post-FX Graph' }; // as their tabs
const part_labels = { material: 'Material', postprocess: 'Post-FX' };

// has_parts is explained in GraphPicker. Without onClick it can't be chosen
function Example({ example, has_parts, onClick }) {
    const { name, category, material, graphs, features, tags } = example;
    const [has_image, setHasImage] = useState(true);
    return <li id={name} title={onClick ? [category, ...features, ...tags].join(', ') : `It does not have a ${graphs.includes('material') ? 'post-process' : 'material'}`} aria-disabled={!onClick}
        className={`overflow-hidden border border-title bg-button ${onClick ? 'cursor-pointer hover:border-accent hover:bg-[#3a3a3a]' : 'cursor-not-allowed opacity-30'}`} onClick={onClick}>
        {/* the background is what is seen if there is no image */}
        <div className="graph-image relative aspect-square bg-line">
            {has_image && <img src={`${paths.graph}thumbs/${name.toLowerCase()}.webp`} alt="" loading="lazy" className="block h-full w-full" onError={() => setHasImage(false)} />}
            {has_parts && <span className="parts absolute top-[4px] left-[4px] rounded-[3px] bg-black/60 px-[5px] text-[10px] leading-[16px] text-light">{graphs.map((name) => part_labels[name]).join(' + ')}</span>}
            {!(has_parts && material === 'post-process') && <span className="absolute right-[4px] bottom-[4px] rounded-[3px] bg-black/60 px-[5px] text-[10px] leading-[16px] text-light">{capitalize(material)}</span>}
        </div>
        <span className="block overflow-hidden px-[4px] text-center text-ellipsis">{name.replaceAll('_', ' ')}</span>
    </li>;
}

// A graph that the person saved in the browser. To delete it there is a question, because it can't be undone
function SavedGraph({ graph: { name, date, image }, onClick, onRemove }) {
    const [is_asking, setAsking] = useState(false);
    return <li data-name={name} title={`${name}, ${new Date(date).toLocaleString()}`} className="relative overflow-hidden border border-title bg-button hover:border-accent hover:bg-[#3a3a3a]">
        <button type="button" aria-label={name} className="m-0! block! h-auto! w-full! cursor-pointer border-0! bg-transparent! p-0! text-inherit! shadow-none!" onClick={onClick}>
            <span className="graph-image block aspect-square bg-line">{image && <img src={image} alt="" className="block h-full w-full object-cover" />}</span>
            <span className="block overflow-hidden px-[4px] text-center font-row text-[11px] leading-[27px] text-ellipsis whitespace-nowrap">{name}</span>
        </button>
        {is_asking ? <div role="group" aria-label={`Delete ${name}?`} className="absolute inset-0 flex flex-col items-center justify-center gap-[8px] bg-black/80 leading-[normal] text-light">
            <span>Delete it?</span>
            <button type="button" onClick={onRemove}>Delete</button>
            <button type="button" autoFocus onClick={() => setAsking(false)}>Keep</button>
        </div> : <button type="button" title="Delete" aria-label={`Delete ${name}`} onClick={() => setAsking(true)}
            className="absolute top-[4px] right-[4px] m-0! h-[24px]! w-[24px]! min-w-0! cursor-pointer rounded-[3px] border-0! bg-black/60! p-0! text-light!"><i className="fa fa-trash-o" /></button>}
    </li>;
}

// The line between what is from one place and from another
function Separator({ children }) {
    return <h3 className="m-0 flex items-center gap-[8px] px-[10px] pt-[10px] text-[11px] font-bold text-light after:h-px after:flex-1 after:bg-line">{children}</h3>;
}

function Category({ name, is_active, onClick }) {
    return <button type="button" aria-pressed={is_active} onClick={onClick}
        className={`cursor-pointer rounded-[3px] px-[8px] py-[3px] text-[11px] ${is_active ? 'border-accent! text-bright!' : ''}`}>{name}</button>;
}

// Which graphs of the document are replaced. There is always one, so the last one can't be unchecked
function Parts({ only, onChange }) {
    const names = Object.keys(parts);
    return <div id="graph_parts" role="group" aria-label="Replace" className="flex flex-wrap items-center gap-x-[14px] gap-y-[4px] text-[11px]">
        <span>Replace:</span>
        {names.map((name) => <label key={name} className={`flex items-center gap-[4px] whitespace-nowrap ${only === name ? '' : 'cursor-pointer'}`} title={only === name ? 'At least one has to be replaced' : ''}>
            <input type="checkbox" checked={!only || only === name} disabled={only === name}
                onChange={(event) => onChange(event.target.checked ? null : names.find((other) => other !== name))} />{parts[name]}
        </label>)}
        <span className="text-text">{only ? `Your ${parts[names.find((name) => name !== only)]} stays.` : 'A post-process alone keeps your material.'}</span>
    </div>;
}

const field = 'rounded-[3px] border border-line bg-back px-[8px] text-light outline-none';

/**
 * To choose one of the examples. The images are made with: npm run thumbnails
 *
 *   kind            only the ones of this kind, see `kinds` in postprocess.js. Without it there are all of them
 *   only_materials  hides the ones that are more a scene than a material, until the person asks for them
 *   has_parts       the person can replace only one of the graphs of the document, and each example says which ones it has
 *   saved           the graphs of the person in the browser, above the examples: {list(), onPick(name, only), onRemove(name)}
 *   onPick          gets its name. This one and the next two also get the name of the only graph to replace, or null for both
 *   onLink          gets the link of a graph that was pasted, without it there is no place for that
 *   onFile          when the person wants one of their files, without it there is no button for that
 */
export function GraphPicker({ title, kind, only_materials, has_parts, saved, onPick, onLink, onFile, onClosed }) {
    const { uses_touch } = useEditor().graph_view;
    const [catalog, setCatalog] = useState([]);
    const [text, setText] = useState('');
    const [category, setCategory] = useState(''); // all of them
    const [material, setMaterial] = useState('');
    const [only, setOnly] = useState(null); // it is always both at first
    const [has_demos, setHasDemos] = useState(!only_materials);
    const [saved_graphs, setSavedGraphs] = useState(() => saved?.list() ?? []);
    useEffect(() => { loadCatalog().then(setCatalog, console.error); }, []);

    const of_kind = catalog.filter((example) => !kind || (example.kind === 'postprocess') === (kind === 'postprocess'));
    const available = has_demos ? of_kind : of_kind.filter((example) => example.kind !== 'demo');
    const canPick = ({ graphs }) => !only || graphs.includes(only);
    const found = findExamples(available, { text, category, material }).sort((a, b) => canPick(b) - canPick(a)); // the others go at the end
    const found_saved = category || material ? [] : findSaved(saved_graphs, text); // those two are of the examples
    return <Popup title={title} width={640} height={560} onClosed={onClosed}>
        {(close) => <div className="flex h-full w-full flex-col pt-[42px]">
            {has_parts && <div className="mb-[8px] shrink-0 px-[10px]"><Parts only={only} onChange={setOnly} /></div>}
            {onLink && <form id="graph_link" className="mb-[8px] flex shrink-0 gap-[6px] px-[10px]" onSubmit={(event) => {
                event.preventDefault();
                const text = new FormData(event.currentTarget).get('link').trim();
                if (!text) return;
                close();
                onLink(text, only);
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
                {found_saved.length > 0 && <>
                    <Separator>Saved in this browser</Separator>
                    <ul id="saved_graphs" className={`${list} ${grid}`}>
                        {found_saved.map((graph) => <SavedGraph key={graph.name} graph={graph} onClick={() => { close(); saved.onPick(graph.name, only); }}
                            onRemove={() => { saved.onRemove(graph.name); setSavedGraphs(saved.list()); }} />)}
                    </ul>
                    <Separator>Examples</Separator>
                </>}
                <ul id="popup-list" className={`${list} ${grid}`}>
                    {onFile && <li id="material_file" className="flex min-h-[140px] cursor-pointer items-center justify-center border border-title bg-button hover:border-accent hover:bg-[#3a3a3a]"
                        onClick={() => { close(); onFile(only); }}>From file...</li>}
                    {found.map((example) => <Example key={example.name} example={example} has_parts={has_parts}
                        onClick={canPick(example) ? () => { close(); onPick(example.name, only); } : undefined} />)}
                </ul>
                {catalog.length > 0 && !found.length && <p id="no_examples" className="m-0 p-[10px] text-center text-text">No example matches that.</p>}
            </div>
        </div>}
    </Popup>;
}
