import { Folder, RowList } from '../controls/Folder.jsx';
import { PropertyRow } from '../controls/PropertyRow.jsx';
import { Settings } from '../controls/Settings.jsx';
import { useEditor } from '../useEditor.js';

// What belongs to the material. The light and the environment are in the settings of the preview
export function Properties({ hidden }) {
    const editor = useEditor();
    return <RowList id="Properties" className={`scroll-thin h-full overflow-auto ${hidden ? 'hidden' : ''}`}>
        {editor.inspector.globals.length > 0 && <Folder title="Global properties">
            {editor.inspector.globals.map(({ node, title, rows }) => <Folder key={`${editor.graphs.getName(node.graph)} ${node.id}`} title={title} nested>
                {rows.map((row) => <PropertyRow key={row.name} object={node.properties} row={row}
                    onChange={(value) => editor.inspector.setNodeProperty(node, row, value)}
                    onFinish={() => { if (row.reload) editor.inspector.reloadSettings(); }} />)}
            </Folder>)}
        </Folder>}
        <Folder title="Material"><Settings group="Material" /></Folder>
    </RowList>;
}
