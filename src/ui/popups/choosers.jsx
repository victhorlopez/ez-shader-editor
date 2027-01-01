// The picker of graphs, for each thing that a graph can be used for
import { useEditor } from '../useEditor.js';
import { GraphPicker } from './pickers.jsx';
import { usePopup } from './PopupProvider.jsx';

// To open it
export function GraphChooser({ onClosed }) {
    const editor = useEditor();
    const { pickFile } = usePopup();
    return <GraphPicker title="Load Graph" onPick={(name) => editor.files.openGraph(`${name.toLowerCase()}.json`)}
        onLink={(text) => editor.files.openLink(text)} onFile={() => pickFile((file) => editor.files.openFile(file))} onClosed={onClosed} />;
}

// For a Material node
export function MaterialChooser({ node, onClosed }) {
    const editor = useEditor();
    const { pickFile } = usePopup();
    return <GraphPicker title="Choose Material" kind="material" only_materials onPick={(name) => editor.materials.set(node, name)}
        onFile={() => pickFile((file) => editor.materials.setFromFile(node, file))} onClosed={onClosed} />;
}
