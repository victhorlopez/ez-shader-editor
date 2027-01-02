import { useEffect, useState } from 'react';
import { useEditor } from '../useEditor.js';

const UPDATE = 100; // milliseconds, for the previews that move

// The exact color of a preview of the graph, next to the mouse. `area` is the element of the graph
export function PixelValue({ area }) {
    const editor = useEditor();
    const [pixel, setPixel] = useState(null); // {x, y, color}
    useEffect(() => {
        const element = area.current;
        let mouse = null;
        const update = () => {
            const color = mouse && editor.graph_view.readPreview(mouse.x, mouse.y);
            setPixel((previous) => color ? { ...mouse, color } : previous && null);
        };
        const move = ({ clientX, clientY, buttons }) => {
            mouse = buttons ? null : { x: clientX, y: clientY }; // not while something is dragged
            update();
        };
        const leave = () => {
            mouse = null;
            update();
        };
        element.addEventListener('mousemove', move, true);
        element.addEventListener('mousedown', leave, true);
        element.addEventListener('mouseleave', leave);
        const timer = setInterval(() => { if (mouse) update(); }, UPDATE);
        return () => {
            clearInterval(timer);
            element.removeEventListener('mousemove', move, true);
            element.removeEventListener('mousedown', leave, true);
            element.removeEventListener('mouseleave', leave);
        };
    }, [editor]);
    if (!pixel) return null;
    const { x, y, color } = pixel;
    return <div id="pixel_value" className="pointer-events-none fixed z-1000 flex items-center gap-[6px] rounded-control border border-line bg-panel px-[8px] py-[3px] font-mono text-tiny whitespace-nowrap text-light"
        style={{ left: Math.min(x + 14, window.innerWidth - 130), top: y > 40 ? y - 30 : y + 20 }}>
        <span className="h-[10px] w-[10px] rounded-[3px]" style={{ background: `rgb(${color})` }} />
        {color.join(', ')}
    </div>;
}
