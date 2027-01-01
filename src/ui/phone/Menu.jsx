import { useEffect, useRef, useState } from 'react';

// A button that shows and hides what it has inside. With `closes_on_use` it also closes after a click on any of its buttons
export function Menu({ id, icon, title, className = '', closes_on_use, children }) {
    const [is_open, setOpen] = useState(false);
    const menu = useRef(null);
    useEffect(() => {
        if (!is_open) return;
        const press = ({ target }) => { if (!menu.current.contains(target)) setOpen(false); };
        window.addEventListener('pointerdown', press, true);
        return () => window.removeEventListener('pointerdown', press, true);
    }, [is_open]);

    return <div ref={menu} className={className}>
        <button type="button" id={id} className="phone-button" title={title} aria-label={title} aria-expanded={is_open} onClick={() => setOpen(!is_open)}><i className={`fa ${icon}`} /></button>
        {is_open && <div className="phone-menu" onClick={({ target }) => { if (closes_on_use && target.closest('a')) setOpen(false); }}
            onChange={() => { if (closes_on_use) setOpen(false); }}>{children}</div>}
    </div>;
}
