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

const icon = 'cursor-pointer border-0! bg-transparent! p-0! px-[5px]! text-[12px] text-text hover:text-bright disabled:cursor-default disabled:opacity-30';

// One of the post-processes over the material
function Effect({ effect, index, count, onUpdate }) {
    const editor = useEditor();
    const { name, is_on } = effect;
    return <li className="effect flex h-[27px] items-center overflow-hidden border-l-3 border-l-boolean bg-panel leading-[27px]">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-[6px] pl-[9px]">
            <input type="checkbox" checked={is_on} onChange={() => editor.effects.toggle(effect)} />
            <span className="overflow-hidden text-ellipsis whitespace-nowrap">{name}</span>
        </label>
        <button type="button" className={icon} title="Draw it before" aria-label={`Draw ${name} before`} disabled={index === 0} onClick={() => editor.effects.move(effect, -1)}><i className="fa fa-arrow-up" /></button>
        <button type="button" className={icon} title="Draw it after" aria-label={`Draw ${name} after`} disabled={index === count - 1} onClick={() => editor.effects.move(effect, 1)}><i className="fa fa-arrow-down" /></button>
        <button type="button" className={icon} title="Read the original again" aria-label={`Update ${name}`} onClick={() => onUpdate(effect)}><i className="fa fa-refresh" /></button>
        <button type="button" className={icon} title="Remove" aria-label={`Remove ${name}`} onClick={() => editor.effects.remove(effect)}><i className="fa fa-times" /></button>
    </li>;
}

// What the preview has over the material. It is not in the material that is exported
function Effects() {
    const editor = useEditor();
    const popups = usePopup();
    // the ones of a file have to be given again
    const onUpdate = (effect) => (effect.source ? editor.effects.update(effect) : popups.pickFile((file) => editor.effects.update(effect, file)));
    const { list } = editor.effects;
    if (!editor.has_postprocess) return null;
    return <Folder title="Post-process">
        {list.map((effect, i) => <Effect key={i} effect={effect} index={i} count={list.length} onUpdate={onUpdate} />)}
        <ActionRow id="add_postprocess" name="add post-process" title="Only for the preview: it is not in the material that is exported" onClick={() => popups.open('effect')} />
    </Folder>;
}

export function Properties({ hidden }) {
    const editor = useEditor();
    const popups = usePopup();
    const chooseEnvironment = () => popups.open('image', { kind: 'cubemap', onPick: (file) => editor.setEnvironment(file) });
    return <RowList id="Properties" className={hidden ? 'hidden' : ''}>
        <Folder title="Properties">
            {editor.inspector.globals.map(({ node, title, rows }) => <Folder key={node.id} title={title} nested>
                {rows.map((row) => <PropertyRow key={row.name} object={node.properties} row={row}
                    onChange={(value) => editor.inspector.setNodeProperty(node, row, value)}
                    onFinish={() => { if (row.reload) editor.inspector.reloadSettings(); }} />)}
            </Folder>)}
        </Folder>
        {editor.document.kind === 'material' ? <Effects /> : <Folder title="Preview">
            <ActionRow id="choose_subject" name={`material: ${editor.effects.subject?.name || 'none'}`} title="The material that is seen under the post-process" onClick={() => popups.open('subject')} />
        </Folder>}
        <Folder title="Lighting"><Settings group="Lighting" /></Folder>
        <Folder title="Material"><Settings group="Material" /></Folder>
        <Folder title="Environment">
            <ActionRow name="environment" onClick={chooseEnvironment} />
            <Settings group="Environment" />
        </Folder>
    </RowList>;
}
