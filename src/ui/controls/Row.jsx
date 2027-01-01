const borders = {
    number: 'border-l-3 border-l-number',
    string: 'border-l-3 border-l-string',
    choice: 'border-l-3 border-l-string',
    graph: 'border-l-3 border-l-string',
    color: 'border-l-3 border-l-string',
    boolean: 'border-l-3 border-l-boolean cursor-pointer',
};

// A name and its control
export function Row({ type, name, color, onClick, children }) {
    return <li className={`cr h-[27px] transition-[height] duration-100 ease-out overflow-hidden bg-panel leading-[27px] ${borders[type]}`} style={color && { borderLeftColor: color }} onClick={onClick}>
        <div className="flex">
            <span className={`w-2/5 shrink-0 overflow-hidden pl-[12px] text-ellipsis ${onClick ? 'cursor-pointer' : 'cursor-default'}`}>{name}</span>
            <div className="group w-3/5">{children}</div>
        </div>
    </li>;
}

// A row that is a button, or something to drag
export function ActionRow({ name, onClick, hidden, ...span }) {
    return <li className={`cr h-[27px] transition-[height] duration-100 ease-out cursor-pointer overflow-hidden border-y border-t-title border-b-button bg-button leading-[27px]
        hover:border-b-accent hover:bg-[#3a3a3a] ${hidden ? 'hidden' : ''}`} onClick={onClick}>
        <span className="block w-full overflow-hidden pl-[12px] text-ellipsis" {...span}>{name}</span>
    </li>;
}
