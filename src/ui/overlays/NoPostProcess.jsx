import { useEditor } from '../useEditor.js';

// Over the graph of the post-process, when what draws the preview can not have one
export function NoPostProcess() {
    const editor = useEditor();
    if (editor.document.kind !== 'postprocess' || !editor.preview.renderer || editor.has_postprocess) return null;
    return <div id="no_postprocess" role="status" className="pointer-events-none absolute inset-x-[12px] top-[48px] flex justify-center">
        <div className="pointer-events-auto flex items-center gap-[10px] rounded-[3px] border border-line bg-back/95 px-[10px] py-[6px] font-row text-[12px] text-light">
            Post-FX only works with node materials, and the preview shows a raw shader
            <button type="button" className="shrink-0 cursor-pointer rounded-[3px] px-[8px] py-[3px]" onClick={() => editor.preview.chooseRenderer('three-nodes')}>Use node materials</button>
        </div>
    </div>;
}
