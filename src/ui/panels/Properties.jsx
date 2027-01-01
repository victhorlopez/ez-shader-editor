import { useState } from 'react';
import { tone_mappings } from '../../editor/environment.js';
import { describe } from '../../editor/properties.js';
import { Folder, RowList } from '../controls/Folder.jsx';
import { PropertyRow } from '../controls/PropertyRow.jsx';
import { ActionRow } from '../controls/Row.jsx';
import { useEditor } from '../useEditor.js';

const blending_modes = ['additive', 'substractive', 'multiplicative', 'alpha_blended', 'screen'];

// The rows for some properties of an object: [[name, options]]
function Settings({ object, rows }) {
    const editor = useEditor();
    return rows.map(([name, options]) => <Setting key={`${editor.settings_id} ${name}`} object={object} name={name} options={options}
        onChange={(value) => editor.setSetting(object, name, value)} />);
}

function Setting({ object, name, options, onChange }) {
    const [row] = useState(() => describe(object, name, options));
    return <PropertyRow object={object} row={row} onChange={onChange} />;
}

export function Properties({ hidden, onEnvironment }) {
    const editor = useEditor();
    const { scene_properties, view } = editor;
    const direction = { min: -1, max: 1 };
    return <RowList id="Properties" className={hidden ? 'hidden' : ''}>
        <Folder title="Properties">
            {editor.globals.map(({ node, title, rows }) => <Folder key={node.id} title={title} nested>
                {rows.map((row) => <PropertyRow key={row.name} object={node.properties} row={row}
                    onChange={(value) => editor.setNodeProperty(node, row, value)}
                    onFinish={() => { if (row.reload) editor.reloadSettings(); }} />)}
            </Folder>)}
        </Folder>
        <Folder title="Lighting">
            <Settings object={scene_properties} rows={[['color', { color: true }], ['light_dir_x', direction], ['light_dir_y', direction], ['light_dir_z', direction]]} />
        </Folder>
        <Folder title="Material">
            <Settings object={view.flags} rows={[['blending'], ['blending_mode', { choices: blending_modes }], ['flip_normals'], ['two_sided']]} />
            <Settings object={scene_properties} rows={[['alpha_threshold', { min: 0, max: 1 }]]} />
        </Folder>
        <Folder title="Environment">
            <ActionRow name="environment" onClick={onEnvironment} />
            <Settings object={scene_properties} rows={[['environment_name']]} />
            {editor.has_lighting && <Settings object={scene_properties} rows={[['environment_intensity', { min: 0, max: 3 }], ['environment_rotation', { min: 0, max: 360 }], ['tone_mapping', { choices: tone_mappings }]]} />}
        </Folder>
    </RowList>;
}
