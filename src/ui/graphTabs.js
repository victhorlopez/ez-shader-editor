// The two graphs, for who chooses which one is seen. It is the editor who knows it, because Undo or an example can also change it
import { useContext, useSyncExternalStore } from 'react';
import { EditorContext } from './useEditor.js';

const names = { material: 'Graph', postprocess: 'Post-FX Graph' };

/**
 * [{id, title, is_active, error, show()}], with the names of `kinds` in editor/postprocess.js. What uses it is only drawn again when this
 * changes, and not each time that the editor does
 */
export function useGraphTabs() {
    const editor = useContext(EditorContext);
    useSyncExternalStore(editor.subscribe, () => JSON.stringify([editor.graphs.active_name, editor.compiler.errors]));
    return Object.entries(names).map(([id, title]) => ({
        id, title, is_active: editor.graphs.active_name === id, error: editor.compiler.errors[id], show: () => editor.showGraph(id),
    }));
}
