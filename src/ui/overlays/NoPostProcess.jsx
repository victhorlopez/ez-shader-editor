import { useEditor } from '../useEditor.js';

// Over the graph of the post-process, when what draws the preview can not have one
export function NoPostProcess() {
    const editor = useEditor();
    if (editor.document.kind !== 'postprocess' || !editor.preview.renderer || editor.has_postprocess) return null;
    return <div id="no_postprocess" role="status" className="pointer-events-none absolute inset-x-[12px] top-[62px] flex justify-center">
        <div className="floating pointer-events-auto flex items-center gap-[10px] px-[12px] py-[7px] shadow-[0_6px_18px_rgba(0,0,0,0.35)]">
            Post-FX only works with node materials, and the preview shows a raw shader
            <button type="button" className="btn btn-small shrink-0" onClick={() => editor.preview.chooseRenderer('three-nodes')}>Use node materials</button>
        </div>
    </div>;
}
