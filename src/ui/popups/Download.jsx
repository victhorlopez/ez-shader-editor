import { useState } from 'react';
import { useEditor } from '../useEditor.js';
import { Popup } from './Popup.jsx';

// Before saving a graph that is seen in the mesh of the person, that can be big
export function Download({ onClosed }) {
    const editor = useEditor();
    const [has_model, setModel] = useState(true);

    async function save() {
        const { name, url } = await editor.files.saveGraphFile(has_model);
        const link = document.createElement('a');
        link.download = name;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
    }

    return <Popup title="Download" width={450} height={220} onClosed={onClosed} footer={(close) => <>
        <button autoFocus onClick={() => { close(); save(); }}>Download</button>
        <button onClick={close}>Cancel</button>
    </>}>
        <div id="download" className="mt-[44px] mb-[48px] flex flex-col gap-[10px] px-[10px]">
            <label className="cursor-pointer"><input id="download_model" type="checkbox" checked={has_model} onChange={({ target }) => setModel(target.checked)} /> Put
                your model inside of the file ({(editor.preview.model_size / 1e6).toFixed(1)} MB)</label>
            <div>Without it, the graph opens with a sphere.</div>
        </div>
    </Popup>;
}
