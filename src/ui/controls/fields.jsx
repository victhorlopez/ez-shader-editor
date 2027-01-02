// The controls. Each one has a `value`, onChange(value), and onFinish() for when the person is done with it.
// While something is written it belongs to the field, so the inputs keep their own text.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useEditor } from '../useEditor.js';
import { followMouse, followSideways, isTouch, onPress } from '../followMouse.js';
import { hexToHsv, hsvToHex, parseColor } from './color.js';
import { clamp, getDecimals, getStep, round } from './number.js';

const field = 'h-[24px] text-small';
const text_field = `${field} px-[8px]! py-0!`;

export function TextField({ value, onChange, onFinish }) {
    const input = useRef(null);
    useLayoutEffect(() => {
        if (input.current !== document.activeElement) input.current.value = value;
    });
    return <input ref={input} type="text" className={`${text_field} w-full`} defaultValue={value}
        onInput={(event) => onChange(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter') event.target.blur(); }}
        onBlur={onFinish} />;
}

/**
 * A number that is typed, or changed moving the mouse up and down, or a finger to the sides. It is rounded to the decimals of its step, that depends
 * on `initial`, except when it is written with Enter.
 */
export function NumberField({ value, initial, min, max, onChange, onFinish, className = 'w-full' }) {
    const editor = useEditor();
    const input = useRef(null);
    const is_exact = useRef(false); // while the Enter key is handled
    const is_written = useRef(false);
    const exact_version = useRef(-1); // the last one that shows all the decimals
    const step = getStep(initial);
    const current = useRef(value);
    current.current = value;

    const show = (number) => {
        const exact = is_exact.current || exact_version.current === editor.getVersion();
        input.current.value = exact ? number : round(number, getDecimals(step));
    };
    useLayoutEffect(() => show(value));

    function set(number) {
        const result = clamp(number, min, max);
        current.current = result;
        onChange(result);
        show(result);
    }

    // What is shown is what is kept, so without Enter the number is rounded
    function read() {
        const number = parseFloat(input.current.value);
        if (!Number.isNaN(number)) set(number);
    }

    function finish() {
        if (is_written.current) read();
        read();
        is_written.current = false;
        onFinish?.();
        show(current.current);
        if (is_exact.current) exact_version.current = editor.getVersion();
    }

    function onKeyDown(event) {
        if (event.key !== 'Enter') return;
        is_exact.current = true;
        event.target.blur();
        is_exact.current = false;
    }

    function start(event) {
        const is_touch = isTouch(event);
        const measure = ({ clientX, clientY }) => is_touch ? clientX : -clientY;
        let last = measure(event);
        const move = (event) => {
            set(current.current + (measure(event) - last) * step);
            last = measure(event);
        };
        if (is_touch) followSideways(event, move);
        else followMouse(move);
    }

    return <input ref={input} type="text" className={`${text_field} touch-pan-y ${className}`} onInput={() => { is_written.current = true; }} onKeyDown={onKeyDown} onBlur={finish} {...onPress(start)} />;
}

export function SliderField(props) {
    const { value, min, max, onChange, onFinish } = props;
    const slider = useRef(null);

    function start(event) {
        const move = (event) => {
            const { left, width } = slider.current.getBoundingClientRect();
            onChange(clamp(min + (max - min) * (event.clientX - left) / width, min, max));
        };
        if (isTouch(event)) return followSideways(event, move, onFinish);
        event.preventDefault();
        move(event);
        followMouse(move, onFinish);
    }

    const part = `${clamp((value - min) / (max - min), 0, 1) * 100}%`;
    return <>
        <div ref={slider} className="slider relative flex h-[22px] min-w-0 flex-1 touch-pan-y cursor-ew-resize items-center" {...onPress(start)}>
            <div className="h-[4px] w-full overflow-hidden rounded-full bg-hover"><div className="h-full bg-accent" style={{ width: part }} /></div>
            <div className="absolute h-[12px] w-[12px] -translate-x-1/2 rounded-full bg-bright shadow-[0_1px_3px_rgba(0,0,0,0.5)]" style={{ left: part }} />
        </div>
        <NumberField {...props} className="w-[52px]" />
    </>;
}

export function CheckField({ id, value, onChange }) {
    return <input id={id} type="checkbox" className="switch" checked={value === true} onChange={() => onChange(!value)}
        onClick={(event) => event.stopPropagation() /* the row is also a button */} />;
}

// The choices are texts, or {id, label} if what is seen is not the value
export function ChoiceField({ id, value, choices, onChange }) {
    return <select id={id} className={`${field} w-full py-0! pl-[8px]!`} value={value} onChange={(event) => onChange(event.target.value)}>
        {choices.map((choice) => <option key={choice.id ?? choice} value={choice.id ?? choice}>{choice.label ?? choice}</option>)}
    </select>;
}

// The name of a graph, to choose another one
export function GraphField({ value, onClick }) {
    return <button type="button" className="btn btn-small w-full justify-start!"
        onClick={onClick}><span className="truncate">{value || 'Choose a graph...'}</span></button>;
}

const FIELD_SIZE = 100;

export function ColorField({ value, onChange }) {
    const input = useRef(null);
    const saturation = useRef(null);
    const hue = useRef(null);
    const [dragging, setDragging] = useState(false);
    const [is_open, setOpen] = useState(false); // with a finger, the mouse only has to be over it
    const root = useRef(null);
    const is_touched = useRef(false);
    // The color with its hue, that is lost in the text of the greys
    const [hsv, setHsv] = useState(() => hexToHsv(parseColor(value) || '#000000'));
    const color = parseColor(value) || hsvToHex(hsv);
    const shown = hsvToHex(hsv) === color ? hsv : hexToHsv(color, hsv.h);
    const is_dark = shown.v < 0.5 || shown.s > 0.5;

    useLayoutEffect(() => { input.current.value = color; });

    useEffect(() => {
        if (!is_open) return;
        const press = ({ target }) => { if (target !== input.current && !root.current.contains(target)) setOpen(false); };
        window.addEventListener('pointerdown', press, true);
        return () => window.removeEventListener('pointerdown', press, true);
    }, [is_open]);

    // The first tap opens the colors, and the next one writes: the keyboard of a phone would cover them
    function open(event) {
        if (!is_touched.current || is_open) return;
        event.preventDefault();
        setOpen(true);
    }

    function read() {
        const written = parseColor(input.current.value);
        if (written) onChange(written);
        input.current.value = written || color;
    }

    function pick(event, element, change) {
        event.preventDefault();
        let last = shown;
        const move = (event) => {
            const { left, top, width } = element.current.getBoundingClientRect();
            const size = (FIELD_SIZE + 2) * width / element.current.offsetWidth; // with its border, and bigger in a phone
            last = { ...last, ...change(clamp((event.clientX - left) / size, 0, 1), 1 - clamp((event.clientY - top) / size, 0, 1)) };
            setHsv(last);
            onChange(hsvToHex(last));
        };
        setDragging(true);
        move(event);
        followMouse(move, () => setDragging(false));
    }

    const pickSaturation = (event) => pick(event, saturation, (s, v) => ({ s, v }));

    return <>
        <input ref={input} type="text" className="h-[24px] w-full py-0! text-center text-small font-medium"
            style={{ backgroundColor: color, color: is_dark ? '#fff' : '#000', textShadow: `0 1px 1px rgba(${is_dark ? '0,0,0' : '255,255,255'},.7)` }}
            onKeyDown={(event) => { if (event.key === 'Enter') read(); }} onBlur={read}
            onPointerDown={({ pointerType }) => { is_touched.current = pointerType !== 'mouse'; }} onMouseDown={open} />
        <div ref={root} className={`selector touch-none absolute top-full left-0 z-10 box-content! h-[102px] w-[120px] rounded-control bg-hover p-[5px] leading-none shadow-[0_6px_18px_rgba(0,0,0,0.5)] group-hover:block ${dragging || is_open ? 'block' : 'hidden'}`}>
            <div className="absolute z-1 h-[12px] w-[12px] rounded-[12px] border-2 shadow-[0px_1px_3px_rgba(0,0,0,0.5)]" {...onPress(pickSaturation)}
                style={{ marginLeft: FIELD_SIZE * shown.s - 7, marginTop: FIELD_SIZE * (1 - shown.v) - 7, backgroundColor: color, borderColor: is_dark ? '#fff' : '#000' }} />
            <div ref={saturation} className="saturation-field mr-px inline-block h-[100px] w-[100px] cursor-pointer border border-line" {...onPress(pickSaturation)}
                style={{ background: `linear-gradient(to right, #fff, ${hsvToHex({ h: shown.h, s: 1, v: 1 })})` }}>
                <div className="h-full w-full bg-[linear-gradient(to_bottom,rgba(0,0,0,0),#000)]" />
            </div>
            <div ref={hue} className="hue-field inline-block h-[100px] w-[15px] cursor-ns-resize border border-line
                bg-[linear-gradient(to_bottom,#f00_0%,#f0f_17%,#00f_34%,#0ff_50%,#0f0_67%,#ff0_84%,#f00_100%)]" {...onPress((event) => pick(event, hue, (_, h) => ({ h: h * 360 })))}>
                <div className="absolute z-1 h-[2px] w-[15px] border-r-4 border-white" style={{ marginTop: (1 - shown.h / 360) * FIELD_SIZE }} />
            </div>
        </div>
    </>;
}
