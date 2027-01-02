import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { choices, destinations, formats as all_formats, isUsed } from '../../editor/export/index.js';
import { hljs } from '../../editor/libraries.js';
import { kinds } from '../../editor/postprocess.js';
import { readChoice, saveChoice } from '../../editor/preferences.js';
import { useEditor } from '../useEditor.js';
import { Popup } from './Popup.jsx';

const MAX_SHOWN = 60000; // characters, a mesh has much more
const languages = { js: 'javascript', jsx: 'javascript', json: 'json', html: 'xml' };

const has_on = { on: 1, off: 1 };

function readOptions() {
    const options = { format: readChoice('export_format', all_formats) || 'material' };
    for (const [id, { initial, values }] of Object.entries(choices)) {
        const saved = readChoice(`export_${id}`, values ? Object.fromEntries(values.map((value) => [value, 1])) : has_on);
        options[id] = saved === null ? initial : values ? saved : saved === 'on';
    }
    return options;
}

function formatSize(bytes) {
    return bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1e6).toFixed(1)} MB`;
}

function getSize({ text, blob }) {
    return blob ? blob.size : new Blob([text]).size;
}

// The code without what nobody can read
function shorten(text) {
    text = text.replace(/(data:[\w/+.-]+;base64,)[\w+/=]{100,}/g, (_, start) => `${start}...`);
    return text.length > MAX_SHOWN ? `${text.slice(0, MAX_SHOWN)}\n\n... and ${formatSize(text.length - MAX_SHOWN)} more` : text;
}

function CodeView({ path, text }) {
    const code = useRef(null);
    useLayoutEffect(() => {
        code.current.className = languages[path.split('.').pop()] || 'nohighlight';
        code.current.textContent = shorten(text);
        hljs.highlightBlock(code.current);
        code.current.parentElement.parentElement.scrollTop = 0;
    }, [path, text]);
    return <pre className="m-0"><code id="export_text" ref={code} /></pre>;
}

function Picture({ name, blob, className }) {
    const image = useRef(null);
    useEffect(() => {
        const url = URL.createObjectURL(blob);
        image.current.src = url;
        return () => URL.revokeObjectURL(url);
    }, [blob]);
    return <img ref={image} alt={name} className={className} />;
}

function ImageView({ path, blob }) {
    return <div className="flex h-full items-center justify-center p-[10px]"><Picture name={path} blob={blob} className="max-h-full max-w-full" /></div>;
}

// A file that can't be read, with the images that it has inside
function ImagesView({ images }) {
    return <div id="export_images" className="flex flex-wrap gap-[10px] p-[10px]">
        {images.length ? images.map(({ name, blob }) => <figure key={name} className="m-0 w-[160px]">
            <Picture name={name} blob={blob} className="w-full border border-line" /><figcaption className="pt-[3px] text-center">{name}</figcaption>
        </figure>) : 'The material has only numbers, without images'}
    </div>;
}

// A file of text that is not code of the editor, like the mesh
function BlobView({ path, blob }) {
    const [text, setText] = useState('');
    useEffect(() => {
        let is_current = true;
        blob.slice(0, 3000).text().then((text) => is_current && setText(`${text}\n...`));
        return () => { is_current = false; };
    }, [blob]);
    return <CodeView path={path} text={text} />;
}

function FileView({ file }) {
    if (!file.blob) return <CodeView {...file} />;
    if (file.images) return <ImagesView {...file} />;
    return file.blob.type.startsWith('image/') ? <ImageView {...file} /> : <BlobView {...file} />;
}

function Option({ type, name, id, label, help, checked, disabled, onChange }) {
    return <label className={`flex gap-[6px] py-[4px] ${disabled ? 'opacity-40' : 'cursor-pointer'}`}>
        <input id={id} type={type} name={name} className="mt-[2px] shrink-0" checked={checked} disabled={disabled} onChange={onChange} />
        <span>{label}<span className="block text-[11px] leading-[130%] text-text">{help}</span></span>
    </label>;
}

/**
 * The files of a format, to look at them, copy them or send them somewhere. onSaveGraph and onShare are for the graph, not for its code:
 * they are called when this is closed, because they can open another window
 */
export function Export({ onSaveGraph, onShare, onClosed }) {
    const editor = useEditor();
    const formats = editor.getExportFormats();
    const [options, setOptions] = useState(readOptions);
    const [result, setResult] = useState(null); // {files, notes}, or {error}
    const [selected, setSelected] = useState(null); // path of the file that is shown
    const [is_writing, setWriting] = useState(true);
    const [is_copied, setCopied] = useState(false);
    const { compiler: { version, errors }, preview: { renderer_id } } = editor;
    // the one that was chosen can be missing in this renderer, and it comes back with the other one
    const format = formats.find(({ id, is_available }) => is_available && id === options.format) || formats.find(({ is_available }) => is_available);

    async function create(others) {
        if (!format) throw new Error('the preview is not ready');
        const result = await editor.createExport({ ...options, format: format.id, ...others });
        if (!result) throw new Error('there is no material');
        return result;
    }

    function getError(error) {
        console.warn(error);
        return { error: `It could not be exported: ${error.message || error}` };
    }

    // `version` is another one each time that a graph is compiled, also if the kind of material changes
    useEffect(() => {
        let is_current = true;
        setWriting(true);
        create().catch(getError).then((result) => {
            if (!is_current) return;
            setResult(result);
            setWriting(false);
        });
        return () => { is_current = false; };
    }, [options, format?.id, version, renderer_id]);

    const files = result?.files || [];
    const file = files.find(({ path }) => path === selected) || files[0];
    useEffect(() => setCopied(false), [file]);

    function choose(id, value) {
        saveChoice(`export_${id}`, typeof value === 'boolean' ? value ? 'on' : 'off' : value);
        setOptions({ ...options, [id]: value });
    }

    async function send({ send, options }) {
        try {
            // the files that are shown, if it does not need other ones
            await send(() => options ? create(options) : result, format.id);
        } catch (error) {
            setResult({ ...result, ...getError(error) });
        }
    }

    async function copy() {
        try {
            await navigator.clipboard.writeText(file.text);
            setCopied(true);
        } catch { // the browser does not allow it, so it can be copied by hand
            getSelection().selectAllChildren(document.querySelector('#export_text'));
        }
    }

    const total = formatSize(files.reduce((sum, file) => sum + getSize(file), 0));
    const details = files.length > 1 ? ` .zip (${files.length} files, ${total})` : files.length ? ` ${files[0].path} (${total})` : '';
    const places = format ? Object.entries(destinations).filter(([, { accepts }]) => accepts(format)) : [];

    return <Popup title="Export" width={960} height={640} can_maximize onClosed={onClosed} footer={(close) => <>
        {places.map(([id, place]) => <span key={id}><button id={`export_${id}`} title={place.help} disabled={is_writing || !files.length} onClick={() => send(place)}>
            {place.label}{id === 'download' && details}</button>{' '}</span>)}
        <button id="export_copy" disabled={is_writing || !file || !!file.blob} onClick={copy}>{is_copied ? 'Copied' : 'Copy Code'}</button>
        {' '}<button onClick={close}>Close</button>
    </>}>
        {(close) => <div id="export" className="absolute inset-x-0 top-[32px] bottom-[42px] flex">
            <div className="flex w-[220px] shrink-0 flex-col border-r border-[#252c39]">
                <div className="scroll-thin min-h-0 grow overflow-auto p-[10px]">
                <label className="mb-[8px] block border-b border-line pb-[10px]">Kind
                    <select id="export_kind" className="mt-[4px] w-full bg-button" value={renderer_id ?? ''} onChange={(event) => editor.preview.chooseRenderer(event.target.value)}>
                        {editor.preview.getRenderers().map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                    </select>
                </label>
                <div role="radiogroup" aria-label="What to export" className="mb-[8px] border-b border-line pb-[8px]">
                    {formats.map(({ id, label, help, is_available }) => <Option key={id} type="radio" name="export_format" id={`export_format_${id}`} label={label}
                        help={is_available ? help : 'Not with this kind'} checked={id === format?.id} disabled={!is_available} onChange={() => choose('format', id)} />)}
                </div>
                {format?.choices.map(({ id, label, help, values }) => {
                    const is_used = isUsed(format, id, options);
                    if (!values) return <Option key={id} type="checkbox" id={`export_${id}`} label={label} help={help}
                        checked={options[id] && is_used} disabled={!is_used} onChange={() => choose(id, !options[id])} />;
                    return <label key={id} className="block py-[4px]">{label}
                        <select id={`export_${id}`} className="mt-[4px] w-full bg-button" value={options[id]} onChange={(event) => choose(id, event.target.value)}>
                            {values.map((value) => <option key={value}>{value}</option>)}
                        </select>
                    </label>;
                })}
                {places.filter(([, { help }]) => help).map(([id, { help }]) => <div key={id} className="mt-[8px] border-t border-line pt-[8px] text-[11px] leading-[130%] text-text">{help}</div>)}
                </div>
                <div className="flex shrink-0 flex-wrap gap-[6px] border-t border-line p-[10px] text-[11px]"><span className="w-full">The graph, to open it again in the editor</span>
                    <button type="button" id="save_file" title="A .json file" className="grow cursor-pointer rounded-[3px] p-[5px]" onClick={() => { close(); onSaveGraph(); }}><i className="fa fa-download" /> Graph file</button>
                    <button type="button" id="share" className="grow cursor-pointer rounded-[3px] p-[5px]" onClick={() => { close(); onShare(); }}><i className="fa fa-link" /> Copy link</button>
                </div>
            </div>
            <div className="flex min-w-0 grow flex-col">
                {Object.keys(kinds).filter((kind) => errors[kind]).map((kind) => <div key={kind} role="alert" className="bg-[#3a1c1c] px-[8px] py-[5px] text-[11px] text-[#f0b0b0]">The {kinds[kind]} does not compile, so what is exported will not work</div>)}
                {result?.error && <div id="export_error" role="alert" className="p-[10px]">{result.error}</div>}
                {result?.notes?.length > 0 && <ul id="export_notes" className="m-0 bg-title py-[5px] pr-[8px] pl-[22px] text-[11px] wrap-anywhere">{result.notes.map((note) => <li key={note}>{note}</li>)}</ul>}
                <div id="export_files" role="tablist" className="scroll-thin flex max-h-[84px] shrink-0 flex-wrap overflow-auto border-b border-[#252c39] bg-button">
                    {files.map(({ path }) => <div key={path} role="tab" tabIndex={0} aria-selected={path === file.path} onClick={() => setSelected(path)}
                        onKeyDown={(event) => { if (event.key === 'Enter') setSelected(path); }}
                        className={`cursor-pointer px-[9px] py-[6px] text-[11px] ${path === file.path ? 'bg-panel text-bright' : 'text-text hover:text-bright'}`}>{path}</div>)}
                </div>
                <div className={`scroll-thin min-h-0 grow overflow-auto text-[11px] transition-opacity ${is_writing ? 'opacity-50' : ''}`}>{file && <FileView file={file} />}</div>
            </div>
        </div>}
    </Popup>;
}
