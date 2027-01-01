// A panel with tabs. Without an area it is hidden, but what it has inside is not lost.
//
//   area  {x, y, width, height}, and z if it goes over other ones
//   tabs  [{id, title, error, onClose}], the ones with an error have a mark, and the ones with onClose an x. Without them there is no place for the tabs
export function Panel({ area, tabs, active, onSelect, className = '', onDrop, children }) {
    const style = area ? { left: area.x, top: area.y, width: area.width, height: area.height, zIndex: area.z } : { display: 'none' };
    return <div className="absolute z-120 flex flex-col" style={style} onDragOver={onDrop && ((event) => event.preventDefault())} onDrop={onDrop}>
        {tabs && <div className="shrink-0 cursor-default overflow-hidden pt-[4px] pr-[5px] font-tab text-[11px] leading-none">
            <div className="flex border-b border-line px-[7px]">
                {tabs.map((tab) => <Tab key={tab.id} {...tab} active={tab.id === active} is_narrow={tabs.length > 2} onSelect={() => onSelect?.(tab.id)} />)}
            </div>
        </div>}
        <div className={`relative min-h-0 flex-1 overflow-hidden rounded-[4px] bg-panel text-light ${className}`}>{children}</div>
    </div>;
}

function Tab({ title, error, active, is_narrow, onSelect, onClose }) {
    return <div className="relative -mb-px shrink-0 pt-px pr-px">
        <div className={`rounded-t-[4px] border whitespace-nowrap text-center ${!onClose ? `pt-[3px] pb-[5px] ${is_narrow ? 'pr-[26px] pl-[14px]' : 'pr-[56px] pl-[21px]'}` : is_narrow ? 'py-[6px] pr-[26px] pl-[11px]' : 'py-[6px] pr-[50px] pl-[20px]'}
            ${active ? 'border-line border-b-transparent bg-panel text-text' : 'border-[#999] border-b-line bg-button text-light'}`} onClick={onSelect}>{title}{error && <i className="fa fa-exclamation-circle ml-[6px] text-[#e66]" role="img" aria-label="It has an error" title={String(error)} />}</div>
        {onClose && <div className="absolute top-[6px] right-[4px] h-[16px] w-[16px] rounded-[9px] border-t-3 border-transparent pl-[5px] text-line opacity-90
            text-shadow-[1px_1px_1px_#bbb] hover:bg-button hover:text-white" title={`Minimize ${title}`} onClick={onClose}>
            <span className="relative -top-[2px] opacity-60">x</span>
        </div>}
    </div>;
}

// Where the minimized tabs are: [{id, title, onRestore}]
export function Strip({ area, side, tabs }) {
    const turned = side === 'left' ? 'mt-[50px] mb-[105px] -ml-[8px] w-[106px] rotate-90' : 'mt-[90px] mb-[110px] -ml-[26px] w-[110px] -rotate-90';
    return <div className="absolute z-120 overflow-hidden" style={{ left: area.x, top: area.y, width: area.width, height: area.height }}>
        <div className={`absolute h-full overflow-hidden rounded-[4px] bg-back ${side === 'left' ? 'left-0 p-[6px]' : 'right-0'}`} style={{ width: area.inner_width }}>
            {tabs.map(({ id, title, onRestore }) => <div key={id} className={`relative z-125 origin-[25%_0%] cursor-default overflow-hidden bg-back font-tab text-[11px] leading-none ${turned}`}>
                <div className="mt-px mr-px -mb-px rounded-t-[4px] border border-line border-b-transparent bg-panel py-[6px] pr-[50px] pl-[20px] text-center whitespace-nowrap text-text"
                    onClick={onRestore}>{title}</div>
            </div>)}
        </div>
    </div>;
}
