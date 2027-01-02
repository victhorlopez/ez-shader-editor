import { Icon } from '../controls/Icon.jsx';

// A message over the graph that does not stop the person. `action` is {label, onClick}
export function Notice({ id, children, action, onClose }) {
    return <div id={id} role="status" className="floating pointer-events-auto flex items-center gap-[10px] px-[12px] py-[7px] shadow-[0_6px_18px_rgba(0,0,0,0.35)]">
        <span className="min-w-0 wrap-anywhere">{children}</span>
        {action && <button type="button" className="btn btn-small shrink-0" onClick={action.onClick}>{action.label}</button>}
        <button type="button" title="Close" aria-label="Close" className="flex shrink-0 p-[3px] text-text hover:text-bright" onClick={onClose}><Icon name="close" size={14} /></button>
    </div>;
}
