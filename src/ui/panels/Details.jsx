import { RowList } from '../controls/Folder.jsx';
import { PropertyRow } from '../controls/PropertyRow.jsx';
import { Row } from '../controls/Row.jsx';
import { ChoiceField } from '../controls/fields.jsx';
import { useEditor } from '../useEditor.js';
import { NodeHelp } from './NodeHelp.jsx';

// It is of the graph and not of the node, but it says which inputs Output has. The raw shaders do not have it
function MaterialRow() {
    const editor = useEditor();
    if (!editor.compiler.material_types) return null;
    return <Row type="choice" name="material">
        <ChoiceField id="material_select" value={editor.graphs.material.material} choices={editor.compiler.material_types} onChange={(id) => editor.compiler.chooseMaterial(id)} />
    </Row>;
}

// The properties of the node that was selected last, or of Output if there is none, and what it is for
export function Details() {
    const editor = useEditor();
    const { id, node, rows } = editor.inspector.details;
    return <div className="scroll-thin h-full overflow-auto"><RowList id="Details">
        {node && node === editor.graphs.material.getOutputNode() && <MaterialRow />}
        {rows.map((row) => <PropertyRow key={`${id} ${row.name}`} object={node.properties} row={row}
            onChange={(value) => editor.inspector.setNodeProperty(node, row, value)}
            onPickGraph={() => editor.pickGraph(node)}
            onFinish={() => { if (row.reload) editor.inspector.select(node); }} />)}
    </RowList>
        {node && <NodeHelp node={node} />}
    </div>;
}
