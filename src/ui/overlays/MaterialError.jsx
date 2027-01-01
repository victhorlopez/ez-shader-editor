import { kinds } from '../../editor/postprocess.js';
import { useEditor } from '../useEditor.js';

// Over the preview, that shows a plain material when the shader does not compile
export function MaterialError() {
    const { compiler: { material_error }, document: { kind } } = useEditor();
    if (!material_error) return null;
    return <div id="material_error" role="alert" className="absolute inset-x-[12px] top-[44px] max-h-[40%] overflow-auto rounded-[3px] border border-[#a33] bg-[#3a1c1c]/95 px-[8px] py-[6px]
        font-row text-[11px] leading-[150%] text-[#f0b0b0] wrap-anywhere">
        <div className="font-bold">The {kinds[kind]} does not compile</div>
        <div className="whitespace-pre-wrap">{String(material_error)}</div>
    </div>;
}
