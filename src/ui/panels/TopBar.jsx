import { Fragment } from 'react';
import { top_bar } from '../commands.js';
import { useCommands } from '../useCommands.js';
import { useEditor } from '../useEditor.js';

const box = `float-left box-border cursor-pointer border border-t-0 border-[#111] border-l-button bg-linear-to-b text-center font-bar text-[16px] font-bold leading-[normal]`;
// All of them fit in 1040 pixels, also with Publish, that is only there if there is a gallery
const items = {
    14: 'w-[96px] max-[1400px]:w-[84px] max-[1400px]:text-[14px] max-[1220px]:w-[77px] max-[1220px]:text-[13px] max-[1120px]:w-[71px] max-[1120px]:text-[12px]',
    15: 'w-[96px] max-[1490px]:w-[84px] max-[1490px]:text-[14px] max-[1310px]:w-[77px] max-[1310px]:text-[13px] max-[1200px]:w-[71px] max-[1200px]:text-[12px] max-[1110px]:w-[66px] max-[1110px]:text-[11px]',
};
const idle = 'from-back to-panel text-text hover:from-[#3a3a3a] hover:to-[#4f4f4f] hover:text-bright';
const pressed = 'from-[#3a3a3a] to-[#4f4f4f] text-bright';

function Button({ size, icon, active, children, ...anchor }) {
    return <div className={`${box} ${size} ${active ? pressed : idle}`}>
        <a className="block px-0 py-[4px] whitespace-nowrap text-inherit no-underline" {...anchor}><i className={`fa ${icon} block! text-center`} />{children}</a>
    </div>;
}

// The arrow at the right of a button, with its options. The menu is the one of the browser, over the arrow and transparent
function Options({ id, title, value, options, onChange }) {
    const label = options.find((option) => option.id === value)?.label;
    return <div className={`${box} ${idle} relative flex h-[44px] w-[22px] items-center justify-center focus-within:text-bright focus-within:outline focus-within:-outline-offset-2 focus-within:outline-accent`}>
        <i className="fa fa-caret-down" />
        <select id={id} title={label ? `${title}: ${label}` : title} aria-label={title} value={value ?? ''} onChange={(event) => onChange(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer bg-button text-[14px] text-light opacity-0">
            {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select>
    </div>;
}

// All the commands of the whole editor, and next to Export what it is for
export function TopBar() {
    const editor = useEditor();
    const commands = useCommands(top_bar);
    return <div className="absolute inset-x-0 top-0 h-[44px] overflow-hidden rounded-[4px] bg-panel text-light">
        <div id="top-buttons" className="ml-[10px]">
            {commands.map(({ id, label, title, icon, href, target, is_on, run }) => <Fragment key={id}>
                <Button size={items[commands.length] || items[15]} id={id} icon={icon} active={is_on} title={title} href={href} target={target} onClick={run}>{label}</Button>
                {id === 'export_code' && <Options id="renderer_select" title="Export as" value={editor.preview.renderer_id} options={editor.preview.getRenderers()} onChange={(id) => editor.preview.chooseRenderer(id)} />}
            </Fragment>)}
        </div>
    </div>;
}
