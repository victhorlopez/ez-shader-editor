// The canvas, that shows one of the graphs: what is seen of it, what is selected, and what the keyboard, the mouse and the fingers do there.
import { categories, colors, fonts } from '../../theme.config.mjs';
import { LGraphCanvas, LiteGraph, setGraphTheme, ShaderGraph, ShaderGraphCanvas } from './libraries.js';
import { getHelp } from './catalog.js';
import { getSize } from './size.js';
import { Touch } from './touch.js';

setGraphTheme({
    font: fonts.sans, back: colors.back, dots: colors.line, node: colors.panel, image: colors.back, line: colors.hover, text: colors.light, title: colors.bright, selected: colors.accent, categories,
});
const graph_fonts = [`400 12px ${fonts.sans}`, `500 11px ${fonts.sans}`];

export class GraphView {
    uses_touch = matchMedia('(pointer: coarse)').matches; // or since the first finger
    canvas = null; // the one of litegraph, after start
    #graphs;
    #places = new WeakMap(); // by graph, what was seen of the ones that are not: {scale, offset, selected}
    shows_all_links = false; // without it, the ones of Time, UV... are only a label in the input
    #options;
    #touch = null; // the fingers
    #mouse = null; // {x, y} in the page, while it is over the graph

    /**
     *   getPreviewImage(node)   the image inside of a node, or null
     *   onSelect(node)          a node was selected by itself
     *   onSelection(nodes)      the ones that are selected now, also without a click on a node
     *   onChange()              there is something new to show
     *   onDropFile(name, text)  a .json was dropped
     *   signal                  says when to stop
     */
    constructor(graphs, options) {
        this.#graphs = graphs;
        this.#options = options;
    }

    get #graph() {
        return this.#graphs.active;
    }

    // Shows the graph that is active now. Each one keeps its place and what is selected
    showActive() {
        const { canvas } = this;
        const graph = this.#graph;
        if (!canvas || canvas.graph === graph) return;
        const { ds: { scale, offset }, selected_nodes } = canvas;
        this.#places.set(canvas.graph, { scale, offset: [...offset], selected: Object.keys(selected_nodes) });
        this.forgetLink();
        canvas.search_box?.close();
        canvas.prompt_box?.close();
        canvas.deselectAllNodes(); // the nodes also know it
        canvas.setGraph(graph);
        const place = this.#places.get(graph);
        if (place) this.#restorePlace(place);
        else canvas.showArea(graph.getArea());
        this.draw();
    }

    #restorePlace({ scale, offset, selected }) {
        const { ds } = this.canvas;
        ds.scale = scale;
        ds.offset[0] = offset[0];
        ds.offset[1] = offset[1];
        const nodes = selected.map((id) => this.#graph.getNodeById(id)).filter(Boolean);
        if (nodes.length) this.canvas.selectNodes(nodes);
        return nodes.at(-1) || null;
    }

    // The element is where the canvas goes
    start(element) {
        const { getPreviewImage, onSelect, onSelection, onChange, onDropFile, signal } = this.#options;
        const html_canvas = document.createElement('canvas');
        html_canvas.id = 'graph';
        html_canvas.className = 'graph';
        element.append(html_canvas);
        const canvas = this.canvas = new ShaderGraphCanvas(html_canvas, this.#graph);
        canvas.getPreviewImage = getPreviewImage;
        canvas.show_link_chips = !this.shows_all_links;
        this.#watchMouse(html_canvas, signal);
        this.resize(...getSize(element));
        // the texts that were drawn before had another font
        Promise.all(graph_fonts.map((font) => document.fonts.load(font))).then(() => this.draw(), console.error);

        // double click on the background to search a node, without the ones that are not in the palette
        canvas.onSearchBox = (helper, text) => Object.keys(LiteGraph.registered_node_types).filter((type) =>
            !LiteGraph.registered_node_types[type].skip_list && ShaderGraph.acceptsNode(this.#graph.kind, type) && type.toLowerCase().includes(text.toLowerCase()));

        canvas.onNodeSelected = (node) => onSelect(node);
        // also without a click on a node: with a rectangle, or when nothing is selected any more
        canvas.onSelectionChange = (selected) => onSelection(Object.values(selected));

        canvas.onDropFile = (data, filename) => {
            if (LGraphCanvas.getFileExtension(filename) === 'json') onDropFile(filename, data);
        };

        this.#touch = new Touch(canvas, {
            signal,
            onUse: () => {
                if (this.uses_touch) return;
                this.uses_touch = true;
                onChange();
            },
        });
    }

    dispose() {
        this.canvas?.search_box?.close(); // it is in the page and not in the canvas, and it does not let others have the focus
        this.canvas?.stopRendering();
        this.canvas?.unbindEvents();
    }

    draw() {
        this.canvas?.draw(true, true);
    }

    // To write the name of a node and add it, where the mouse is or in the middle
    openSearch() {
        const { canvas } = this;
        const { left, top, width, height } = canvas.canvas.getBoundingClientRect();
        const { x, y } = this.#mouse || { x: left + width / 2, y: top + height / 2 };
        const event = new MouseEvent('mousemove', { clientX: x, clientY: y });
        canvas.adjustMouseEvent(event);
        LGraphCanvas.active_canvas = canvas;
        canvas.showSearchBox(event);
    }

    // What the input or the output under the mouse is for, as the tooltip of the canvas
    #watchMouse(html_canvas, signal) {
        html_canvas.addEventListener('mousemove', ({ clientX, clientY, buttons }) => {
            this.#mouse = { x: clientX, y: clientY };
            const text = buttons ? '' : this.#describeSlot(clientX, clientY);
            if (html_canvas.title !== text) html_canvas.title = text;
        }, { capture: true, signal }); // litegraph stops it
        html_canvas.addEventListener('mouseleave', () => { this.#mouse = null; }, { signal });
    }

    #describeSlot(x, y) {
        const { canvas } = this;
        const { left, top } = canvas.canvas.getBoundingClientRect();
        const point = canvas.ds.convertCanvasToOffset([x - left, y - top]);
        for (const node of (canvas.visible_nodes || []).toReversed()) {
            if (node.flags.collapsed) continue;
            const help = getHelp(node.type);
            const input = canvas.isOverNodeInput(node, ...point);
            if (input !== -1) return help.inputs[input]?.[1] || '';
            const output = canvas.isOverNodeOutput(node, ...point);
            if (output !== -1) return help.outputs[output]?.[1] || '';
        }
        return '';
    }

    resize(width, height) {
        if (width > 0 && height > 0) this.canvas?.resize(width, height);
    }

    // ---- What the keyboard and the mouse do, for the buttons

    get is_selecting() {
        return !!this.#touch?.is_selecting;
    }

    // Fingers select several nodes instead of moving them
    setSelecting(is_selecting) {
        this.#touch.is_selecting = is_selecting;
        this.#options.onChange();
    }

    // The link that a finger is making is of a graph that is not there any more
    forgetLink() {
        this.#touch?.forgetLink();
    }

    get selected_count() {
        return Object.keys(this.canvas?.selected_nodes || {}).length;
    }

    copySelected() {
        this.canvas.copyToClipboard();
    }

    // In the middle of what is seen
    paste() {
        this.canvas.graph_mouse = this.#getCenter();
        this.canvas.pasteFromClipboard();
        this.#options.onChange();
    }

    cloneSelected() {
        const [node] = Object.values(this.canvas.selected_nodes);
        if (!node) return;
        LGraphCanvas.active_canvas = this.canvas;
        ShaderGraphCanvas.onMenuNodeClone(null, null, null, null, node);
        this.#options.onChange();
    }

    deleteSelected() {
        this.canvas.deleteSelectedNodes();
        this.#options.onChange();
    }

    // Like dragging it from the palette to the middle of what is seen
    addNode(type) {
        const node = LiteGraph.createNode(type);
        const [x, y] = this.#getCenter();
        node.pos = [Math.round(x - node.size[0] / 2), Math.round(y - node.size[1] / 2)];
        while (this.#graph._nodes.some(({ pos }) => pos[0] === node.pos[0] && pos[1] === node.pos[1])) {
            node.pos = [node.pos[0] + 20, node.pos[1] + 20];
        }
        this.#graph.add(node);
        this.canvas.processNodeSelected(node);
        this.#options.onChange();
    }

    #getCenter() {
        const { ds, canvas } = this.canvas;
        return [canvas.clientWidth / 2 / ds.scale - ds.offset[0], canvas.clientHeight / 2 / ds.scale - ds.offset[1]];
    }

    // ---- What is seen

    // All the nodes, or the ones that are selected
    zoomToFit() {
        this.canvas.zoomToFit();
    }

    // Places all the nodes again
    arrange(graph = this.#graph) {
        graph.arrange();
        this.#places.delete(graph);
        if (graph !== this.#graph) return; // all of it is seen the next time
        this.canvas.showArea(graph.getArea());
        this.draw();
    }

    setAllLinks(shows_all_links) {
        this.shows_all_links = shows_all_links;
        if (this.canvas) this.canvas.show_link_chips = !shows_all_links;
        this.draw();
    }

    // The nodes with a text in their title, their type or their global name, from left to right
    findNodes(text) {
        text = text.trim().toLowerCase();
        if (!text) return [];
        return this.#graph._nodes.filter(({ title, type, properties }) =>
            [title, type, properties.is_global && properties.global_name].some((value) => value && String(value).toLowerCase().includes(text)))
            .sort((a, b) => a.pos[0] - b.pos[0] || a.pos[1] - b.pos[1]);
    }

    showNode(node) {
        this.canvas.selectNodes([node]);
        this.canvas.centerOnNode(node);
    }

    // Changes the nodes with a function, and then the same place is seen and the same nodes are selected. Returns the last of them
    keepPlace(change) {
        const { scale, offset } = this.canvas.ds;
        const place = { scale, offset: [...offset], selected: Object.keys(this.canvas.selected_nodes) };
        change();
        return this.#restorePlace(place);
    }

    // The color of the preview of a node, as it is seen, in a place of the page. null if there is none there
    readPreview(x, y) {
        const { canvas } = this;
        if (!canvas) return null;
        const { left, top } = canvas.canvas.getBoundingClientRect();
        const point = canvas.ds.convertCanvasToOffset([x - left, y - top]);
        const node = this.#graph.getNodeOnPos(...point, canvas.visible_nodes);
        const image = node && node.preview_height && !node.flags.collapsed && this.#options.getPreviewImage(node);
        if (!image) return null;
        const [area_x, area_y, side] = node.getPreviewArea();
        const [column, row] = [point[0] - node.pos[0] - area_x, point[1] - node.pos[1] - area_y].map((value) => Math.floor(value / side * image.width));
        if (!(column >= 0 && row >= 0 && column < image.width && row < image.height)) return null;
        return [...image.getContext('2d').getImageData(column, row, 1, 1).data].slice(0, 3);
    }
}
