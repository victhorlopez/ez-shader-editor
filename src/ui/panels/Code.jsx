import { useLayoutEffect, useRef } from 'react';
import { hljs } from '../../editor/libraries.js';
import { useEditor } from '../useEditor.js';

function Part({ id, language, text }) {
    const code = useRef(null);
    useLayoutEffect(() => {
        code.current.className = language;
        code.current.textContent = text;
        hljs.highlightBlock(code.current);
    }, [language, text]);
    return <pre className="mt-0"><code id={id} ref={code} /></pre>;
}

export function Code({ hidden }) {
    const editor = useEditor();
    const { code } = editor.compiler; // of the last graph that was seen
    return <div id="code" className={`scroll-thin h-[calc(100%+6px)] overflow-auto ${hidden ? 'hidden' : ''}`}>
        {code && <div className="font-row text-[11px] text-text">
            {code.parts.map((part) => <div key={part.id}>
                <div className="h-[27px] overflow-hidden border-b border-line bg-title pl-[22px] leading-[27px]">{part.title} ({code.label})</div>
                <Part {...part} />
            </div>)}
        </div>}
        {!code && editor.document.kind === 'postprocess' && <p className="p-[10px] font-row text-[12px] text-text">Post-FX only works with node materials</p>}
    </div>;
}
