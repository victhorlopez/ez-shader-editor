import { useEditor } from '../useEditor.js';
import { Popup } from './Popup.jsx';

function Message({ children }) {
    return <div className="px-[18px] pt-[2px] pb-[16px] wrap-anywhere">{children}</div>;
}

export function Alert({ message, onClosed }) {
    return <Popup title="Notification" width={450} height={220} modal onClosed={onClosed} footer={(close) => <button autoFocus className="btn btn-main" onClick={close}>Ok</button>}>
        <Message>{message}</Message>
    </Popup>;
}

// What starts again
export function New({ onClosed }) {
    const editor = useEditor();
    const choice = 'btn flex-1 flex-col! items-start! justify-start! gap-[3px]! px-[14px]! py-[12px]! text-left font-normal! whitespace-normal!';
    return <Popup title="New graph" width={460} height={250} modal onClosed={onClosed} footer={(close) => <button className="btn btn-quiet" onClick={close}>Cancel</button>}>
        {(close) => <Message>
            <div className="mb-[14px] text-text">It replaces what is open. Undo brings it back.</div>
            <div className="flex gap-[10px]">
                <button id="new_material" autoFocus className={choice} onClick={() => { close(); editor.files.clear('material'); }}><b>Material</b><span className="text-small text-text">Everything starts again</span></button>
                <button id="new_postprocess" className={choice} onClick={() => { close(); editor.files.clear('postprocess'); }}><b>Post-process</b><span className="text-small text-text">Only the Post-FX graph, the material stays</span></button>
            </div>
        </Message>}
    </Popup>;
}
