import { useState } from 'react';
import { followMouse, onPress } from '../followMouse.js';

// The border between two panels. It moves with the mouse or a finger, and the panels change when it is released.
export function Splitter({ area, horizontal, limits, onMove }) {
    const [distance, setDistance] = useState(null);

    function start(event) {
        event.preventDefault();
        const from = horizontal ? event.screenY : event.screenX;
        const [min, max] = limits;
        const measure = (event) => Math.max(min, Math.min(max, (horizontal ? event.screenY : event.screenX) - from));
        setDistance(0);
        followMouse((event) => setDistance(measure(event)), (event) => {
            setDistance(null);
            onMove(measure(event));
        });
    }

    const style = { left: area.x, top: area.y, width: area.width, height: area.height };
    if (distance) style[horizontal ? 'top' : 'left'] += distance;
    return <>
        <div className={`splitter absolute z-121 touch-none bg-back ${horizontal ? 'cursor-ns-resize' : 'cursor-ew-resize'}`} style={style} {...onPress(start)} />
        {/* nothing under the mouse has to notice it */}
        {distance !== null && <div className={`fixed inset-0 z-122 ${horizontal ? 'cursor-ns-resize' : 'cursor-ew-resize'}`} />}
    </>;
}
