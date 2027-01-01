// A message over the graph that does not stop the person. `action` is {label, onClick}
export function Notice({ id, children, action, onClose }) {
    return <div id={id} role="status" className="flex items-center gap-[10px] rounded-[3px] border border-line bg-back/95 px-[10px] py-[6px] font-row text-[12px] text-light">
        <span className="min-w-0 wrap-anywhere">{children}</span>
        {action && <button type="button" className="shrink-0 cursor-pointer rounded-[3px] px-[8px] py-[3px]" onClick={action.onClick}>{action.label}</button>}
        <button type="button" title="Close" aria-label="Close" className="shrink-0 cursor-pointer border-0 bg-none! bg-transparent px-[4px] text-text hover:text-bright" onClick={onClose}>x</button>
    </div>;
}
