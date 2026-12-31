// Follows the mouse from a press until it is released, also outside of the element.
export function followMouse(onMove, onEnd) {
    const move = (event) => {
        event.preventDefault();
        onMove(event);
    };
    const end = (event) => {
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', end);
        onEnd?.(event);
    };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
}
