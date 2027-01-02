import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon.jsx';

const MARGIN = 6; // pixels to the button, and to the borders of the window

// Under the button, from its left side or to its right one, and always inside of the window. With `beside`, a selector, it goes at the
// left of the panel where the button is, to see what changes there, if there is place for it
function place(button, align, beside, width) {
    const { left, right, top, bottom } = button.getBoundingClientRect();
    const panel = beside && button.closest(beside).getBoundingClientRect();
    if (panel && panel.left > width + 2 * MARGIN) return { left: panel.left - MARGIN - width, top, maxHeight: window.innerHeight - top - MARGIN };
    const start = align === 'right' ? right - width : left;
    return { left: Math.max(MARGIN, Math.min(start, window.innerWidth - MARGIN - width)), top: bottom + MARGIN, maxHeight: window.innerHeight - bottom - 2 * MARGIN };
}

/**
 * A button that shows and hides what it has inside. It goes over the panels, that cut what is bigger than them. It closes with
 * Escape or a click outside. `children` can be a function, that gets the one that closes it.
 */
export function Flyout({ id, icon, title, align = 'left', beside, className, children }) {
    const [is_open, setOpen] = useState(false);
    const [style, setStyle] = useState(null); // it is known after its size
    const button = useRef(null);
    const content = useRef(null);
    const close = () => setOpen(false);

    useLayoutEffect(() => { if (is_open) setStyle(place(button.current, align, beside, content.current.offsetWidth)); }, [is_open]);

    useEffect(() => {
        if (!is_open) return;
        const controller = new AbortController();
        const options = { capture: true, signal: controller.signal };
        window.addEventListener('pointerdown', ({ target }) => {
            if (!button.current.contains(target) && !content.current.contains(target)) close();
        }, options);
        window.addEventListener('keydown', ({ key }) => {
            if (key !== 'Escape') return;
            close();
            button.current.focus();
        }, options);
        window.addEventListener('resize', close, options);
        return () => controller.abort();
    }, [is_open]);

    return <>
        <button ref={button} type="button" id={id} className={className} title={title} aria-label={title} aria-expanded={is_open}
            onClick={() => setOpen(!is_open)}><Icon name={icon} /></button>
        {is_open && createPortal(<div ref={content} id={`${id}_content`} style={style}
            className="scroll-thin fixed max-w-[calc(100vw-12px)] z-130 overflow-auto rounded-panel border border-line bg-panel text-light shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
            {typeof children === 'function' ? children(close) : children}
        </div>, document.getElementById('layout'))}
    </>;
}
