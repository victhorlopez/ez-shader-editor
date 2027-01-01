import { RowList } from '../controls/Folder.jsx';
import { PropertyRow } from '../controls/PropertyRow.jsx';
import { useEditor } from '../useEditor.js';
import { NodeHelp } from './NodeHelp.jsx';

// The properties of the node that was selected last, and what it is for
export function Details() {
    const editor = useEditor();
    const { id, node, rows } = editor.details;
    return <div className="scroll-thin h-full overflow-auto"><RowList id="Details">
        {rows.map((row) => <PropertyRow key={`${id} ${row.name}`} object={node.properties} row={row}
            onChange={(value) => editor.setNodeProperty(node, row, value)}
            onPickGraph={() => editor.pickGraph(node)}
            onFinish={() => { if (row.reload) editor.select(node); }} />)}
    </RowList>
        {node && <NodeHelp node={node} />}
    </div>;
}
