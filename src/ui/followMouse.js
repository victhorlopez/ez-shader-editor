const isFinger = ({ pointerType }) => pointerType === 'touch' || pointerType === 'pen';

/**
 * Follows the mouse, or a finger, from a press until it is released, also outside of the element. If the browser takes the finger
 * to scroll it ends there.
 */
export function followMouse(onMove, onEnd) {
    const controller = new AbortController();
    const listen = (name, handler, only = () => true) => window.addEventListener(name, (event) => { if (only(event)) handler(event); }, { signal: controller.signal, capture: true }); // the graph stops what happens over it
    const move = (event) => {
        event.preventDefault();
        onMove(event);
    };
    const end = (event) => {
        controller.abort();
        onEnd?.(event);
    };
    listen('mousemove', move);
    listen('mouseup', end);
    // the browser does not send the movement of a finger as a mouse
    listen('pointermove', move, isFinger);
    listen('pointerup', end, isFinger);
    listen('pointercancel', end, isFinger);
}

// The props of an element that is pressed with the mouse or with a finger. What can't scroll also needs the class touch-none
export const onPress = (start) => ({
    onMouseDown: start,
    onPointerDown: (event) => { if (isFinger(event)) start(event); },
});

export const isTouch = (event) => event.type === 'pointerdown';

const SLOP = 8; // pixels that a finger can move and still be a tap

/**
 * The same, for what is in a list that scrolls up and down: a finger only counts when it goes to the sides. The element needs the
 * class touch-pan-y. A tap does nothing here, because the browser also sends it as a mouse.
 */
export function followSideways(start, onMove, onEnd) {
    let is_moving = false;
    followMouse((event) => {
        const [x, y] = [event.clientX - start.clientX, event.clientY - start.clientY].map(Math.abs);
        is_moving ||= x >= SLOP && x > y;
        if (is_moving) onMove(event);
    }, (event) => { if (is_moving) onEnd?.(event); });
}
