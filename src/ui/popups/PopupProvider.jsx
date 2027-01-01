import { createContext, useContext, useMemo, useRef, useState } from 'react';
import { popups } from './index.js';

const PopupContext = createContext(null);

/**
 * What opens the windows:
 *
 *   open(type, props)         one of the list of index.js, instead of the one that is open
 *   pickFile(onPick, accept)  the window of the system to choose a file
 *   is_open
 */
export const usePopup = () => useContext(PopupContext);

export function PopupProvider({ children }) {
    const [popup, setPopup] = useState(null); // {id, type, props}
    const last_id = useRef(0);
    const file_input = useRef(null);
    const onFile = useRef(null); // what is waiting for the file

    const actions = useMemo(() => ({
        open: (type, props) => setPopup({ id: ++last_id.current, type, props }),
        pickFile(onPick, accept = '.json') {
            onFile.current = onPick;
            file_input.current.accept = accept;
            file_input.current.click();
        },
    }), []);
    const value = useMemo(() => ({ ...actions, is_open: !!popup }), [actions, !popup]);
    const Content = popup && popups[popup.type];

    return <PopupContext value={value}>
        {children}
        <input ref={file_input} id="material_file_input" type="file" className="hidden" onChange={({ target }) => {
            if (target.files[0]) onFile.current(target.files[0]);
            target.value = '';
        }} />
        {/* a popup ends a bit after it is closed, and there can be another one then */}
        {popup && <Content key={popup.id} {...popup.props} onClosed={() => setPopup((current) => current === popup ? null : current)} />}
    </PopupContext>;
}
