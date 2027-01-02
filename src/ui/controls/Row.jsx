import { getLabel } from './names.js';

// The name of a property and its control. `help` is said when the mouse is over the name
export function Row({ name, help, onClick, children }) {
    return <li className={`cr flex min-h-row items-center gap-[10px] px-[14px] ${onClick ? 'cursor-pointer' : ''}`} data-name={name} onClick={onClick}>
        <span className="w-[40%] shrink-0 truncate text-text" title={help}>{getLabel(name)}</span>
        <div className="group relative flex min-w-0 flex-1 items-center gap-[8px]">{children}</div>
    </li>;
}

// A row that is a button
export function ActionRow({ name, onClick }) {
    return <li className="cr flex min-h-row items-center px-[14px]" data-name={name}>
        <button type="button" className="btn btn-small w-full" onClick={onClick}><span className="truncate">{name}</span></button>
    </li>;
}
