import { useState } from 'react';
import { describe } from '../../editor/properties.js';
import { settings } from '../../editor/scene.js';
import { Folder, RowList } from '../controls/Folder.jsx';
import { PropertyRow } from '../controls/PropertyRow.jsx';
import { ActionRow } from '../controls/Row.jsx';
import { useEditor } from '../useEditor.js';
import { usePopup } from '../popups/PopupProvider.jsx';

// The rows for the settings of a folder, see src/editor/scene.js
function Settings({ group }) {
    const editor = useEditor();
    const { document: { scene_properties }, preview: { view } } = editor;
    return settings.filter((setting) => setting.group === group && (!setting.needs_lighting || editor.preview.has_lighting)).map((setting) => {
        const object = setting.is_flag ? view.flags : scene_properties;
        return <Setting key={`${editor.inspector.settings_id} ${setting.name}`} object={object} name={setting.name} options={setting}
            onChange={(value) => editor.inspector.setSetting(object, setting.name, value)} />;
    });
}

function Setting({ object, name, options, onChange }) {
    const [row] = useState(() => describe(object, name, options));
    return <PropertyRow object={object} row={row} onChange={onChange} />;
}

export function Properties({ hidden }) {
    const editor = useEditor();
    const popups = usePopup();
    const chooseEnvironment = () => popups.open('image', { kind: 'cubemap', onPick: (file) => editor.setEnvironment(file) });
    return <RowList id="Properties" className={hidden ? 'hidden' : ''}>
        <Folder title="Properties">
            {editor.inspector.globals.map(({ node, title, rows }) => <Folder key={`${editor.graphs.getName(node.graph)} ${node.id}`} title={title} nested>
                {rows.map((row) => <PropertyRow key={row.name} object={node.properties} row={row}
                    onChange={(value) => editor.inspector.setNodeProperty(node, row, value)}
                    onFinish={() => { if (row.reload) editor.inspector.reloadSettings(); }} />)}
            </Folder>)}
        </Folder>
        <Folder title="Lighting"><Settings group="Lighting" /></Folder>
        <Folder title="Material"><Settings group="Material" /></Folder>
        <Folder title="Environment">
            <ActionRow name="environment" onClick={chooseEnvironment} />
            <Settings group="Environment" />
        </Folder>
    </RowList>;
}
