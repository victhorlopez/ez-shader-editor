import { Icon } from '../controls/Icon.jsx';

export const tabs = [
    { id: 'Palette', icon: 'add', title: 'Nodes', help: 'The nodes that can be added' },
    { id: 'Properties', icon: 'material', title: 'Material', help: 'The properties of the whole material' },
    { id: 'Agent', icon: 'agent', title: 'Agent', help: 'Make a material with ChatGPT, Claude or another agent' },
];

// The icons that open and close the drawer
export function Rail({ area, active, onToggle }) {
    return <div id="rail" role="group" aria-label="Panels" className="absolute z-120 flex flex-col items-center gap-[4px] border-r border-line bg-panel pt-[8px]"
        style={{ left: area.x, top: area.y, width: area.width, height: area.height }}>
        {tabs.map(({ id, icon, title, help }) => <button key={id} type="button" id={`rail_${id}`} title={help} aria-pressed={id === active} onClick={() => onToggle(id)}
            className={`flex h-[48px] w-[50px] flex-col items-center justify-center gap-[3px] rounded-control p-0 text-tiny transition-colors duration-100 ${id === active ? 'bg-raised text-bright' : 'text-text hover:text-bright'}`}>
            <Icon name={icon} size={18} className={id === active ? 'text-accent' : ''} /><span>{title}</span>
        </button>)}
    </div>;
}
