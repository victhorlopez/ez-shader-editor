// The picker of graphs, for each thing that a graph can be used for
import { useEditor } from '../useEditor.js';
import { GraphPicker } from './pickers.jsx';
import { usePopup } from './PopupProvider.jsx';

// To open it
export function GraphChooser({ onClosed }) {
    const editor = useEditor();
    const { pickFile } = usePopup();
    return <GraphPicker title="Load Graph" onPick={(name) => editor.openGraph(`${name.toLowerCase()}.json`)}
        onLink={(text) => editor.openLink(text)} onFile={() => pickFile((file) => editor.openFile(file))} onClosed={onClosed} />;
}

// For a Material node
export function MaterialChooser({ node, onClosed }) {
    const editor = useEditor();
    const { pickFile } = usePopup();
    return <GraphPicker title="Choose Material" kind="material" only_materials onPick={(name) => editor.setMaterial(node, name)}
        onFile={() => pickFile((file) => editor.setMaterialFromFile(node, file))} onClosed={onClosed} />;
}

// To put it over the material
export function EffectChooser({ onClosed }) {
    const editor = useEditor();
    const { pickFile } = usePopup();
    return <GraphPicker title="Add Post-process" kind="postprocess" onPick={(name) => editor.addEffect(name)}
        onFile={() => pickFile((file) => editor.addEffectFromFile(file))} onClosed={onClosed} />;
}

// To see it under the post-process
export function SubjectChooser({ onClosed }) {
    const editor = useEditor();
    const { pickFile } = usePopup();
    return <GraphPicker title="Material of the Preview" kind="material" only_materials onPick={(name) => editor.chooseSubject(name)}
        onFile={() => pickFile((file) => editor.chooseSubjectFromFile(file))} onClosed={onClosed} />;
}
