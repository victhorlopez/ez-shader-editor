// The picker of graphs, for each thing that a graph can be used for
import { listSaved, removeSaved } from '../../editor/saved.js';
import { useEditor } from '../useEditor.js';
import { GraphPicker } from './pickers.jsx';
import { usePopup } from './PopupProvider.jsx';

// To open it
export function GraphChooser({ onClosed }) {
    const editor = useEditor();
    const { pickFile } = usePopup();
    return <GraphPicker title="Load graph" has_parts saved={{ list: listSaved, onPick: (name, only) => editor.files.openSaved(name, only), onRemove: removeSaved }}
        onPick={(name, only) => editor.files.openGraph(`${name.toLowerCase()}.json`, only)}
        onLink={(text, only) => editor.files.openLink(text, only)} onFile={(only) => pickFile((file) => editor.files.openFile(file, only))} onClosed={onClosed} />;
}

// For a Material node
export function MaterialChooser({ node, onClosed }) {
    const editor = useEditor();
    const { pickFile } = usePopup();
    return <GraphPicker title="Choose a material" kind="material" only_materials onPick={(name) => editor.materials.set(node, name)}
        onFile={() => pickFile((file) => editor.materials.setFromFile(node, file))} onClosed={onClosed} />;
}
