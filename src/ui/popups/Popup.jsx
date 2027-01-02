import { useEffect, useRef, useState } from 'react';
import { Icon } from '../controls/Icon.jsx';
import { followMouse, onPress } from '../followMouse.js';

const SPEED = 180; // milliseconds
// In the middle of the window, a bit up, with a margin
function place(width, height) {
    width = Math.min(width, window.innerWidth - 10);
    height = Math.min(height, window.innerHeight - 10);
    return { left: (window.innerWidth - width) / 2, top: (window.innerHeight - height) / 2 * 0.6, width, height };
}

function TitleButton({ title, icon, onClick }) {
    return <button type="button" className="title-button btn btn-icon btn-quiet shrink-0" title={title} aria-label={title} {...onPress((event) => event.stopPropagation())} onClick={onClick}><Icon name={icon} /></button>;
}

/**
 * A window over the page, that can be moved by its title. `children` gets the function that closes it.
 *
 *   modal     it has to be answered: it does not close with a click outside, or an x
 *   footer    what goes at the bottom, it also gets the function that closes it
 *   onClosed  called when it is not seen anymore
 */
export function Popup({ title, width, height, modal, can_maximize, footer, onClosed, children }) {
    const [area, setArea] = useState(() => place(width, height));
    const [phase, setPhase] = useState('opening'); // open, closing
    const [is_resizing, setResizing] = useState(false);
    const [before, setBefore] = useState(null); // its size, if it is maximized
    const popup = useRef(null);

    useEffect(() => {
        popup.current.getBoundingClientRect(); // the transition needs to know where it starts
        setPhase('open');
    }, []);

    useEffect(() => {
        if (phase !== 'closing') return;
        const timer = setTimeout(onClosed, SPEED);
        return () => clearTimeout(timer);
    }, [phase]);

    const close = () => setPhase('closing');

    function toggleMaximized() {
        setResizing(true);
        setTimeout(() => setResizing(false), SPEED + 50);
        setBefore(before ? null : { width: area.width, height: area.height });
        setArea(before ? place(before.width, before.height) : place(Infinity, Infinity));
    }

    function move(event) {
        if (before) return;
        event.preventDefault();
        const { screenX, screenY } = event;
        followMouse((event) => setArea({ ...area, left: area.left + event.screenX - screenX, top: area.top + event.screenY - screenY }));
    }

    const transition = is_resizing ? 'width, height, left, top' : 'opacity, transform';
    return <>
        <div className="fixed inset-0 z-1199 bg-black transition-opacity" style={{ opacity: phase === 'open' ? 0.55 : 0, transitionDuration: `${SPEED}ms` }}
            onMouseDown={modal ? undefined : close} />
        <div id="w2ui-popup" ref={popup} role="dialog" aria-label={title} data-big={height >= 500 || undefined}
            className="fixed z-1600 flex flex-col overflow-hidden rounded-panel border border-line bg-panel shadow-[0_24px_64px_rgba(0,0,0,0.55)]"
            style={{ ...area, opacity: phase === 'open' ? 1 : 0, transform: { opening: 'scale(0.96)', closing: 'scale(0.98)' }[phase],
                transitionProperty: transition, transitionDuration: `${SPEED}ms`, transitionTimingFunction: 'ease' }}>
            <div className="flex h-[50px] shrink-0 cursor-move touch-none items-center gap-[4px] pr-[10px] pl-[18px] select-none" {...onPress(move)}>
                <h2 className="m-0 min-w-0 flex-1 truncate text-title font-semibold text-bright">{title}</h2>
                {can_maximize && <TitleButton title="Max" icon={before ? 'collapse' : 'expand'} onClick={toggleMaximized} />}
                {!modal && <TitleButton title="Close" icon="close" onClick={close} />}
            </div>
            <div className="popup-body scroll-thin relative min-h-0 flex-1 overflow-auto">{typeof children === 'function' ? children(close) : children}</div>
            {footer && <div className="popup-footer flex shrink-0 items-center justify-end gap-[8px] border-t border-line px-[18px] py-[11px]">{footer(close)}</div>}
        </div>
    </>;
}
