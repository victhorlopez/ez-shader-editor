/**
 * Fingers on the graph. litegraph only knows the mouse, so this waits to know what a finger is doing, and then sends to litegraph
 * the events of a mouse that does the same. The view is moved here, without litegraph.
 *
 *   tap                     a click. Two taps are a double click
 *   tap on a slot           starts a link, and the next tap ends it
 *   hold                    a right click
 *   drag on the background  moves the view
 *   drag on something       drags it: a node, a link from a slot, the corner of a node, or a group
 *   two fingers             move and scale the view
 *
 * What is small is also found from a bit farther, because a finger covers it.
 */
import { LiteGraph } from './libraries.js';

const SLOP = 8; // pixels that a finger can move and still be a tap
const REACH = 20; // pixels from the finger to what is small
const HOLD = 500; // milliseconds
const DOUBLE = 400; // milliseconds between two taps
const SLOT = 18; // from the center of a slot to the farthest place where litegraph finds it, in the graph

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Touch {
    is_selecting = false; // fingers select several nodes, instead of moving them
    #graph_canvas;
    #element;
    #onUse;
    #fingers = new Map(); // id of the pointer: {x, y} in the page
    #gesture = null; // wait, view, drag, or done: nothing else until all the fingers are up
    #start = null; // where the first finger was pressed
    #view = null; // how the view was when the fingers that move it changed
    #keys = {}; // the ones that are pressed while something is dragged
    #last_tap = null; // {x, y, time}
    #timer = null;
    #is_linking = false; // a tap started a link

    constructor(graph_canvas, { onUse, signal }) {
        this.#graph_canvas = graph_canvas;
        this.#element = graph_canvas.canvas;
        this.#onUse = onUse;
        const element = this.#element;
        element.style.touchAction = 'none';
        // without it the browser also sends its own mouse events after a tap
        element.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
        const listen = (name, handler) => element.addEventListener(name, (event) => {
            if (event.pointerType !== 'mouse') handler(event);
        });
        listen('pointerdown', (event) => this.#press(event));
        listen('pointermove', (event) => this.#move(event));
        listen('pointerup', (event) => this.#release(event));
        listen('pointercancel', (event) => this.#release(event, true));
        // the windows of litegraph close when the mouse leaves them, and a finger is never over them
        const closing = ['search_hide_on_mouse_leave', 'dialog_close_on_mouse_leave'];
        const before = closing.map((name) => LiteGraph[name]);
        window.addEventListener('pointerdown', ({ pointerType }) => closing.forEach((name, i) => {
            LiteGraph[name] = pointerType === 'mouse' ? before[i] : false;
        }), { capture: true, signal });
        signal.addEventListener('abort', () => closing.forEach((name, i) => { LiteGraph[name] = before[i]; }));
    }

    // ---- Fingers

    #press(event) {
        event.preventDefault();
        this.#onUse();
        const point = { x: event.clientX, y: event.clientY };
        this.#fingers.set(event.pointerId, point);
        if (this.#fingers.size === 1) {
            this.#gesture = 'wait';
            this.#start = point;
            this.#closeWindows();
            this.#timer = setTimeout(() => this.#hold(), HOLD);
        } else if (this.#gesture === 'wait' || this.#gesture === 'view') {
            this.#startView();
        }
    }

    #move(event) {
        if (!this.#fingers.has(event.pointerId)) return;
        const point = { x: event.clientX, y: event.clientY };
        if (this.#gesture === 'wait') {
            if (distance(point, this.#start) < SLOP) return;
            clearTimeout(this.#timer);
            this.#startDrag();
        }
        this.#fingers.set(event.pointerId, point);
        if (this.#gesture === 'view') this.#moveView();
        else if (this.#gesture === 'drag' && event.isPrimary) this.#send('mousemove', this.#findEnd(point), this.#keys);
    }

    #release(event, is_cancelled) {
        if (!this.#fingers.delete(event.pointerId)) return;
        clearTimeout(this.#timer);
        const point = { x: event.clientX, y: event.clientY };
        if (this.#gesture === 'wait' && !is_cancelled) {
            this.#tap(this.#start);
        } else if (this.#gesture === 'drag' && event.isPrimary) {
            this.#graph_canvas.last_mouseclick = 0; // a fast drag is not a click
            // the place of a finger that was cancelled is not known
            this.#send('mouseup', is_cancelled ? this.#toPage(this.#graph_canvas.graph_mouse) : this.#findEnd(point), this.#keys);
            this.#forgetDeselected();
            this.#gesture = 'done';
        }
        if (!this.#fingers.size) this.#gesture = null;
        else if (this.#gesture === 'view') this.#startView(); // with the ones that are left
    }

    // ---- Gestures

    #tap(point) {
        if (this.#isLinking()) return this.#endLink(point);
        const canvas = this.#graph_canvas;
        const node = this.#getNode(point);
        if (this.is_selecting) {
            if (node) canvas.selectNodes([node], true); // it is removed if it was selected
            return this.#forgetDeselected();
        }

        const time = performance.now();
        const is_double = !!this.#last_tap && time - this.#last_tap.time < DOUBLE && distance(point, this.#last_tap) < 2 * REACH;
        this.#last_tap = is_double ? null : { ...point, time };

        const slot = this.#findSlot(point);
        if (slot?.is_input && slot.node.inputs[slot.index].link != null) return canvas.processNodeSelected(slot.node); // litegraph would remove the link
        const place = slot || (!node && this.#findLink(point)) || point;
        canvas.last_mouseclick = is_double ? LiteGraph.getTime() : 0;
        this.#send('mousedown', place);
        if (slot && canvas.connecting_node) {
            this.#is_linking = true;
            this.#send('mousemove', { x: place.x + (slot.is_input ? -2 : 2) * REACH, y: place.y }); // to see that there is a link
            return;
        }
        this.#send('mouseup', place);
        this.#send('mousemove', place, { buttons: 0 }); // what is seen when the mouse is over it
    }

    #isLinking() {
        const { connecting_node: node, graph } = this.#graph_canvas;
        if (!this.#is_linking) return false;
        if (node && graph.getNodeById(node.id) === node) return true;
        this.forgetLink(); // the node was removed
        return false;
    }

    // Before the graph changes to another one
    forgetLink() {
        if (!this.#is_linking) return;
        this.#is_linking = false;
        Object.assign(this.#graph_canvas, { connecting_node: null, connecting_output: null, connecting_input: null, connecting_pos: null, connecting_slot: -1 });
        this.#send('mouseup', { x: -1e4, y: -1e4 });
    }

    #endLink(point) {
        this.#is_linking = false;
        const place = this.#findEnd(point);
        this.#send('mousemove', place);
        this.#send('mouseup', place);
    }

    #hold() {
        if (this.#isLinking()) return;
        this.#gesture = 'done';
        this.#graph_canvas.last_mouseclick = 0;
        this.#send('mousedown', this.#start, { button: 2 });
        this.#send('mouseup', this.#start, { button: 2 });
    }

    #startDrag() {
        const canvas = this.#graph_canvas;
        const { x, y } = this.#toGraph(this.#start);
        const node = this.#getNode(this.#start);
        let place = this.#start;
        this.#keys = {};
        if (this.#isLinking()) return this.#startView();
        if (this.is_selecting) {
            this.#keys = { ctrlKey: true, shiftKey: true }; // a rectangle, that adds
        } else {
            const small = [this.#findSlot(this.#start), this.#findCorner(this.#start)].filter(Boolean).sort((a, b) => a.distance - b.distance)[0];
            if (small) place = small;
            else if (!node && !canvas.graph.getGroupOnPos(x, y)) return this.#startView();
            // litegraph only moves all the ones that are selected with this key
            else if (node?.is_selected && Object.keys(canvas.selected_nodes).length > 1) this.#keys = { shiftKey: true };
        }
        this.#gesture = 'drag';
        canvas.last_mouseclick = 0;
        this.#send('mousedown', place, this.#keys);
    }

    #startView() {
        clearTimeout(this.#timer);
        this.#gesture = 'view';
        const fingers = this.#measureFingers();
        this.#view = { scale: this.#graph_canvas.ds.scale, spread: fingers.spread, point: this.#toGraph(fingers.center) };
        this.#element.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true })); // nothing is under the mouse now
    }

    // What was under the fingers stays under them
    #moveView() {
        const { ds } = this.#graph_canvas;
        const { center, spread } = this.#measureFingers();
        const { left, top } = this.#element.getBoundingClientRect();
        const { scale, spread: before, point } = this.#view;
        ds.scale = Math.min(Math.max(before ? scale * spread / before : scale, ds.min_scale), ds.max_scale);
        ds.offset[0] = (center.x - left) / ds.scale - point.x;
        ds.offset[1] = (center.y - top) / ds.scale - point.y;
        this.#graph_canvas.setDirty(true, true);
    }

    #measureFingers() {
        const [a, b = a] = this.#fingers.values();
        return { center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, spread: distance(a, b) };
    }

    // ---- What is near

    #getNode(point) {
        const { x, y } = this.#toGraph(point);
        return this.#graph_canvas.graph.getNodeOnPos(x, y, this.#graph_canvas.visible_nodes, 5);
    }

    /**
     * The closest slot, or null. In a node only its own slots count, and there is always a part of it that is not near to any of
     * them, to drag it. `only` chooses them: ({node, is_input}) => boolean
     */
    #findSlot(point, only = () => true) {
        const over = this.#getNode(point);
        if (over && this.#toGraph(point).y < over.pos[1]) return null; // its title
        const { scale } = this.#graph_canvas.ds;
        const reach = over ? Math.max(SLOT * scale, Math.min(REACH, over.size[0] * scale / 4)) : REACH;
        let closest = null;
        for (const node of over ? [over] : this.#graph_canvas.visible_nodes || []) {
            if (node.flags.collapsed) continue;
            for (const is_input of [true, false]) {
                if (!only({ node, is_input })) continue;
                (is_input ? node.inputs : node.outputs)?.forEach((_, index) => {
                    if (is_input && node.isInputVisible && !node.isInputVisible(index)) return;
                    const place = this.#toPage(node.getConnectionPos(is_input, index));
                    const far = distance(place, point);
                    if (far <= (closest?.distance ?? reach)) closest = { ...place, node, is_input, index, distance: far };
                });
            }
        }
        return closest;
    }

    // Where a link would end, if there is one
    #findEnd(point) {
        const { connecting_node, connecting_output } = this.#graph_canvas;
        if (!connecting_node) return point;
        return this.#findSlot(point, ({ node, is_input }) => node !== connecting_node && is_input === !!connecting_output) || point;
    }

    // The point in the middle of a link, that has a menu
    #findLink(point) {
        const places = (this.#graph_canvas.visible_links || []).filter(({ _pos }) => _pos).map(({ _pos }) => this.#toPage(_pos));
        return places.filter((place) => distance(place, point) <= REACH).sort((a, b) => distance(a, point) - distance(b, point))[0];
    }

    // The corner of a node or a group, that changes its size
    #findCorner(point) {
        const { x, y } = this.#toGraph(point);
        const { graph, ds } = this.#graph_canvas;
        const over = this.#getNode(point);
        const near = (item, inset) => {
            const place = this.#toPage([item.pos[0] + item.size[0] - inset, item.pos[1] + item.size[1] - inset]);
            return { ...place, distance: distance(place, point) };
        };
        if (over) {
            if (over.resizable === false || over.flags.collapsed) return null;
            const corner = near(over, 1);
            return corner.distance <= Math.min(REACH, Math.min(...over.size) * ds.scale / 3) ? corner : null;
        }
        const group = graph.getGroupOnPos(x, y);
        const corner = group && near(group, 1);
        return corner && corner.distance <= REACH ? corner : null;
    }

    // ---- litegraph

    #toGraph({ x, y }) {
        const { ds } = this.#graph_canvas;
        const { left, top } = this.#element.getBoundingClientRect();
        return { x: (x - left) / ds.scale - ds.offset[0], y: (y - top) / ds.scale - ds.offset[1] };
    }

    #toPage([x, y]) {
        const { ds } = this.#graph_canvas;
        const { left, top } = this.#element.getBoundingClientRect();
        return { x: (x + ds.offset[0]) * ds.scale + left, y: (y + ds.offset[1]) * ds.scale + top };
    }

    #send(type, { x, y }, { button = 0, buttons = 1, ...keys } = {}) {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, view: window, button, buttons: type === 'mouseup' ? 0 : buttons, ...keys });
        // the constructor removes the decimals, and with a small scale they are important
        Object.defineProperties(event, { clientX: { value: x }, clientY: { value: y } });
        this.#element.dispatchEvent(event);
    }

    #closeWindows() {
        LiteGraph.closeAllContextMenus(window);
        this.#graph_canvas.search_box?.close();
        this.#graph_canvas.prompt_box?.close();
    }

    // litegraph leaves in the list the ones that are not selected any more
    #forgetDeselected() {
        const { selected_nodes } = this.#graph_canvas;
        const gone = Object.keys(selected_nodes).filter((id) => !selected_nodes[id].is_selected);
        if (!gone.length) return;
        for (const id of gone) delete selected_nodes[id];
        this.#graph_canvas.onSelectionChange?.(selected_nodes);
    }
}
