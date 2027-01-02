import { useState } from 'react';
import { describe } from '../../editor/properties.js';
import { settings } from '../../editor/scene.js';
import { useEditor } from '../useEditor.js';
import { PropertyRow } from './PropertyRow.jsx';

// The rows for the settings of a group, see src/editor/scene.js
export function Settings({ group }) {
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
