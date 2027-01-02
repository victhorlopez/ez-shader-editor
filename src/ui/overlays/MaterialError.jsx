import { kinds } from '../../editor/postprocess.js';
import { useEditor } from '../useEditor.js';

// Over the preview, that shows a plain material when the shader does not compile
export function MaterialError() {
    const { errors } = useEditor().compiler;
    const wrong = Object.keys(kinds).filter((kind) => errors[kind]);
    if (!wrong.length) return null;
    return <div id="material_error" role="alert" className="absolute inset-x-[12px] top-[52px] max-h-[40%] overflow-auto rounded-control bg-danger-back px-[10px] py-[7px]
        text-small text-danger wrap-anywhere">
        {wrong.map((kind) => <div key={kind}>
            <div className="font-bold">The {kinds[kind]} does not compile</div>
            <div className="whitespace-pre-wrap">{String(errors[kind])}</div>
        </div>)}
    </div>;
}
