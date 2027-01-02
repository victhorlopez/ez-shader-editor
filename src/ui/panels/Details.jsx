import { getHelp } from '../../editor/catalog.js';
import { Folder, RowList } from '../controls/Folder.jsx';
import { PropertyRow } from '../controls/PropertyRow.jsx';
import { Row } from '../controls/Row.jsx';
import { ChoiceField } from '../controls/fields.jsx';
import { useEditor } from '../useEditor.js';
import { NodeHelp } from './NodeHelp.jsx';

const credits = ['based_on', 'author', 'license']; // of an output

// It is of the graph and not of the node, but it says which inputs Output has. The raw shaders do not have it
function MaterialRow() {
    const editor = useEditor();
    if (!editor.compiler.material_types) return null;
    return <Row name="material">
        <ChoiceField id="material_select" value={editor.graphs.material.material} choices={editor.compiler.material_types} onChange={(id) => editor.compiler.chooseMaterial(id)} />
    </Row>;
}

// What the node that was selected last is, or Output if there is none, and its properties
export function Details() {
    const editor = useEditor();
    const { id, node, rows } = editor.inspector.details;
    if (!node) return null;
    const is_output = editor.graphs.all.some((graph) => graph.getOutputNode() === node);
    const is_credit = ({ name }) => is_output && credits.includes(name);
    const about = getHelp(node.type).properties;
    const draw = (row) => <PropertyRow key={`${id} ${row.name}`} object={node.properties} row={row} help={about[row.name]}
        onChange={(value) => editor.inspector.setNodeProperty(node, row, value)}
        onPickGraph={() => editor.pickGraph(node)}
        onFinish={() => { if (row.reload) editor.inspector.select(node); }} />;
    return <div className="scroll-thin h-full overflow-auto">
        <NodeHelp node={node} />
        <RowList id="Details">
            {node === editor.graphs.material.getOutputNode() && <MaterialRow />}
            {rows.filter((row) => !is_credit(row)).map(draw)}
            {rows.some(is_credit) && <Folder title="Credits" is_closed>{rows.filter(is_credit).map(draw)}</Folder>}
        </RowList>
    </div>;
}
