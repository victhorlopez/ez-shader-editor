import { useState } from 'react';
import { saveFile } from '../saveFile.js';
import { useEditor } from '../useEditor.js';
import { Popup } from './Popup.jsx';

// Before saving a graph that is seen in the mesh of the person, that can be big
export function Download({ onClosed }) {
    const editor = useEditor();
    const [has_model, setModel] = useState(true);

    async function save() {
        saveFile(await editor.files.saveGraphFile(has_model));
    }

    return <Popup title="Download" width={450} height={220} onClosed={onClosed} footer={(close) => <>
        <button className="btn btn-quiet" onClick={close}>Cancel</button>
        <button autoFocus className="btn btn-main" onClick={() => { close(); save(); }}>Download</button>
    </>}>
        <div id="download" className="flex flex-col gap-[12px] px-[18px] pt-[2px] pb-[18px]">
            <label className="cursor-pointer"><input id="download_model" type="checkbox" checked={has_model} onChange={({ target }) => setModel(target.checked)} /> Put
                your model inside of the file ({(editor.preview.model_size / 1e6).toFixed(1)} MB)</label>
            <div>Without it, the graph opens with a sphere.</div>
        </div>
    </Popup>;
}
