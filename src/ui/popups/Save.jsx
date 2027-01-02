import { useState } from 'react';
import { cleanName, listSaved, MAX_NAME } from '../../editor/saved.js';
import { useEditor } from '../useEditor.js';
import { Popup } from './Popup.jsx';

// To keep the graph in the browser, with a name
export function Save({ onClosed }) {
    const { files, preview } = useEditor();
    const [names] = useState(() => listSaved().map(({ name }) => name));
    const [text, setText] = useState(files.saved_name || '');
    const [error, setError] = useState('');
    const name = cleanName(text);
    const is_replacing = names.includes(name);

    return <Popup title="Save in the browser" width={450} height={260} onClosed={onClosed} footer={(close) => <>
        <button type="button" className="btn btn-quiet" onClick={close}>Cancel</button>
        <button type="submit" form="save" className="btn btn-main" disabled={!name}>{is_replacing ? 'Replace' : 'Save'}</button>
    </>}>
        {(close) => <form id="save" className="flex flex-col gap-[12px] px-[18px] pt-[2px] pb-[18px]" onSubmit={(event) => {
            event.preventDefault();
            if (!name) return;
            try {
                files.saveInBrowser(name);
                close();
            } catch (error) {
                setError(error.message);
            }
        }}>
            <label>Name
                <input name="name" type="text" autoFocus autoComplete="off" spellCheck={false} maxLength={MAX_NAME} value={text}
                    onFocus={({ target }) => target.select()} onChange={({ target }) => { setText(target.value); setError(''); }}
                    className="mt-[6px] w-full" /></label>
            {error ? <div role="alert" className="text-danger">{error}</div>
                : is_replacing && <div id="save_replaces">There is already one with this name, and it will be replaced.</div>}
            <div className="text-text">It is only in this browser, and it is lost if you delete its data. Load has it. To keep it in a file, use Graph file in Export.</div>
            {preview.shows_model && <div>Your model is not saved with it, the graph opens with a sphere.</div>}
        </form>}
    </Popup>;
}
