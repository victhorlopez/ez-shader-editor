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
    return <pre className="m-0 px-[8px] py-[6px]"><code id={id} ref={code} /></pre>;
}

export function Code({ hidden }) {
    const editor = useEditor();
    const { code } = editor.compiler; // of the last graph that was seen
    return <div id="code" className={`scroll-thin h-full overflow-auto bg-back ${hidden ? 'hidden' : ''}`}>
        {code && <div>
            {code.parts.map((part) => <div key={part.id}>
                <div className="sticky top-0 border-b border-line bg-panel px-[16px] py-[7px] font-medium">{part.title} ({code.label})</div>
                <Part {...part} />
            </div>)}
        </div>}
        {!code && editor.document.kind === 'postprocess' && <p className="m-0 p-[16px] text-text">Post-FX only works with node materials</p>}
    </div>;
}
