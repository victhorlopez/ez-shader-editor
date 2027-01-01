import { RowList } from '../controls/Folder.jsx';
import { PropertyRow } from '../controls/PropertyRow.jsx';
import { useEditor } from '../useEditor.js';

// The properties of the node that was selected last
export function Details() {
    const editor = useEditor();
    const { id, node, rows } = editor.details;
    return <RowList id="Details">
        {rows.map((row) => <PropertyRow key={`${id} ${row.name}`} object={node.properties} row={row}
            onChange={(value) => editor.setNodeProperty(node, row, value)}
            onPickGraph={() => editor.pickGraph(node)}
            onFinish={() => { if (row.reload) editor.select(node); }} />)}
    </RowList>;
}
