import { useEffect, useRef, useState } from 'react';
import { followMouse, onPress } from '../followMouse.js';

const SPEED = 300; // milliseconds
const buttons = 'url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAQCAMAAABncAyDAAAABGdBTUEAAK/INwWK6QAAABl0RVh0U29mdHdhcmUAQWRvYmUgSW1hZ2VSZWFkeXHJZTwAAAAGUExURf///xAQEB6RcjsAAAABdFJOUwBA5thmAAAASUlEQVR42mJgGADAiATI0wDTh0s/QhyugRGJIkIDRCluB2JqYMDvISwaGPAGADU0oDkJRyji9jQhDRjBiqGB5IgjMWlQGQAEGADlpwCj7hljygAAAABJRU5ErkJggg==)';

// In the middle of the window, a bit up, with a margin
function place(width, height) {
    width = Math.min(width, window.innerWidth - 10);
    height = Math.min(height, window.innerHeight - 10);
    return { left: (window.innerWidth - width) / 2, top: (window.innerHeight - height) / 2 * 0.6, width, height };
}

function TitleButton({ title, position, onClick }) {
    return <div className="title-button relative float-right mr-[3px] h-[18px] w-[18px] cursor-pointer rounded-[3px] border border-transparent bg-no-repeat indent-[100px] text-transparent
        hover:border-[#6677a2] hover:bg-[#6677a2]" style={{ backgroundImage: buttons, backgroundPosition: position }}
        title={title} {...onPress((event) => event.stopPropagation())} onClick={onClick}>{title}</div>;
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
        <div className="fixed inset-0 z-1199 bg-black transition-opacity" style={{ opacity: phase === 'open' ? 0.4 : 0, transitionDuration: `${SPEED}ms` }}
            onMouseDown={modal ? undefined : close} />
        <div id="w2ui-popup" ref={popup} role="dialog" aria-label={title} data-big={height >= 500 || undefined} className="fixed z-1600 overflow-hidden rounded-[6px] border border-[#252c39] bg-panel font-tab shadow-[0px_0px_25px_#000]"
            style={{ ...area, opacity: phase === 'open' ? 1 : 0, transform: { opening: 'scale(0.8)', closing: 'scale(0.9)' }[phase],
                transitionProperty: transition, transitionDuration: `${SPEED}ms`, transitionTimingFunction: 'ease' }}>
            <div className="absolute inset-x-0 top-0 z-300 h-[32px] cursor-move overflow-hidden rounded-t-[6px] border-b border-[#252c39] bg-linear-to-b from-button to-panel p-[6px]
                touch-none text-center text-[15px] text-ellipsis text-text select-none" {...onPress(move)}>
                {!modal && <TitleButton title="Close" position="-32px 0px" onClick={close} />}
                {can_maximize && <TitleButton title="Max" position="-16px 0px" onClick={toggleMaximized} />}
                {title}
            </div>
            <div className="absolute h-full w-full overflow-auto rounded-b-[6px] bg-panel px-[7px] pb-[7px] text-[13px] leading-[130%] text-light">
                {typeof children === 'function' ? children(close) : children}
            </div>
            {footer && <div className="popup-footer absolute inset-x-0 bottom-0 z-200 h-[42px] overflow-hidden rounded-b-[6px] border-t border-[#38425a] bg-button p-[8px] text-center text-text">{footer(close)}</div>}
        </div>
    </>;
}
