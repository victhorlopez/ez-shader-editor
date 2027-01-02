import { useState } from 'react';
import { Icon } from './Icon.jsx';

/**
 * A list that opens and closes with its title
 *
 *   color      of a dot next to the title
 *   is_closed  only at first
 *   is_forced  it is open, also if the person closed it
 */
export function Folder({ title, color, nested, hidden, is_closed = false, is_forced, children }) {
    const [closed, setClosed] = useState(is_closed);
    const is_open = is_forced || !closed;
    return <li className={`folder ${nested ? 'pl-[10px]' : ''} ${hidden ? 'hidden' : ''}`}>
        <div>
            <ul data-closed={!is_open || undefined} className={`m-0 w-full list-none p-0 ${is_open ? 'pb-[6px]' : '[&>li:not(.title)]:hidden!'}`}>
                <li className="title flex h-row cursor-pointer items-center gap-[8px] px-[14px] font-medium text-light select-none hover:text-bright" onClick={() => setClosed(!closed)}>
                    <Icon name="folder" size={14} className={`text-text transition-transform duration-100 ${is_open ? 'rotate-90' : ''}`} />
                    {color && <span className="h-[8px] w-[8px] rounded-full" style={{ background: color }} />}
                    {title}
                </li>
                {children}
            </ul>
        </div>
    </li>;
}

// The lists of rows of the panels
export function RowList({ id, className = '', children }) {
    return <div id={id} className={`py-[6px] ${className}`}>
        <ul className="m-0 w-full list-none p-0">{children}</ul>
    </div>;
}
