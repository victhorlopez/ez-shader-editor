import { createContext, useContext, useSyncExternalStore } from 'react';

export const EditorContext = createContext(null);

// The editor, drawing the component again each time that it changes
export function useEditor() {
    const editor = useContext(EditorContext);
    useSyncExternalStore(editor.subscribe, editor.getVersion);
    return editor;
}
