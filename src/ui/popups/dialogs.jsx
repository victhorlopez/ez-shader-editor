import { useEditor } from '../useEditor.js';
import { Popup } from './Popup.jsx';

function Message({ children }) {
    return <div className="absolute inset-x-0 top-[46%] max-h-full -translate-y-1/2 px-[10px] text-center">{children}</div>;
}

export function Alert({ message, onClosed }) {
    return <Popup title="Notification" width={450} height={220} modal onClosed={onClosed} footer={(close) => <button autoFocus onClick={close}>Ok</button>}>
        <Message>{message}</Message>
    </Popup>;
}

// What the new graph makes
export function New({ onClosed }) {
    const editor = useEditor();
    const choice = 'flex w-[190px] cursor-pointer flex-col gap-[4px] rounded-[3px] px-[10px]! py-[10px]! text-center whitespace-normal!';
    return <Popup title="New Graph" width={450} height={220} modal onClosed={onClosed} footer={(close) => <button onClick={close}>Cancel</button>}>
        {(close) => <Message>
            <div className="mb-[12px]">It replaces the graph that is open. Undo brings it back.</div>
            <div className="flex justify-center gap-[10px]">
                <button id="new_material" autoFocus className={choice} onClick={() => { close(); editor.files.clear('material'); }}><b>Material</b><span>The surface of a mesh</span></button>
                <button id="new_postprocess" className={choice} onClick={() => { close(); editor.files.clear('postprocess'); }}><b>Post-process</b><span>Changes the image of the whole scene</span></button>
            </div>
        </Message>}
    </Popup>;
}
