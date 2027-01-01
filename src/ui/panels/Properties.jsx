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

const icon = 'cursor-pointer border-0! bg-transparent! p-0! px-[5px]! text-[12px] text-text hover:text-bright disabled:cursor-default disabled:opacity-30';

// One of the post-processes over the material
function Effect({ effect, index, count, onUpdate }) {
    const editor = useEditor();
    const { name, is_on } = effect;
    return <li className="effect flex h-[27px] items-center overflow-hidden border-l-3 border-l-boolean bg-panel leading-[27px]">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-[6px] pl-[9px]">
            <input type="checkbox" checked={is_on} onChange={() => editor.toggleEffect(effect)} />
            <span className="overflow-hidden text-ellipsis whitespace-nowrap">{name}</span>
        </label>
        <button type="button" className={icon} title="Draw it before" aria-label={`Draw ${name} before`} disabled={index === 0} onClick={() => editor.moveEffect(effect, -1)}><i className="fa fa-arrow-up" /></button>
        <button type="button" className={icon} title="Draw it after" aria-label={`Draw ${name} after`} disabled={index === count - 1} onClick={() => editor.moveEffect(effect, 1)}><i className="fa fa-arrow-down" /></button>
        <button type="button" className={icon} title="Read the original again" aria-label={`Update ${name}`} onClick={() => onUpdate(effect)}><i className="fa fa-refresh" /></button>
        <button type="button" className={icon} title="Remove" aria-label={`Remove ${name}`} onClick={() => editor.removeEffect(effect)}><i className="fa fa-times" /></button>
    </li>;
}

// What the preview has over the material. It is not in the material that is exported
function Effects({ onAdd, onUpdate }) {
    const editor = useEditor();
    const { postprocess } = editor;
    if (!editor.has_postprocess) return null;
    return <Folder title="Post-process">
        {postprocess.map((effect, i) => <Effect key={i} effect={effect} index={i} count={postprocess.length} onUpdate={onUpdate} />)}
        <ActionRow id="add_postprocess" name="add post-process" title="Only for the preview: it is not in the material that is exported" onClick={onAdd} />
    </Folder>;
}

export function Properties({ hidden, onEnvironment, onEffect, onUpdateEffect, onSubject }) {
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
        {editor.kind === 'material' ? <Effects onAdd={onEffect} onUpdate={onUpdateEffect} /> : <Folder title="Preview">
            <ActionRow id="choose_subject" name={`material: ${editor.subject?.name || 'none'}`} title="The material that is seen under the post-process" onClick={onSubject} />
        </Folder>}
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
