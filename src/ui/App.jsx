import { useEffect, useRef, useState } from 'react';
import { getShortcuts } from './commands.js';
import { DesktopFrame, useDesktop } from './layout/desktop.jsx';
import { Panel } from './layout/Panel.jsx';
import { GraphSwitch } from './overlays/GraphSwitch.jsx';
import { GraphTools } from './overlays/GraphTools.jsx';
import { MaterialError } from './overlays/MaterialError.jsx';
import { Notices } from './overlays/Notices.jsx';
import { NoPostProcess } from './overlays/NoPostProcess.jsx';
import { PixelValue } from './overlays/PixelValue.jsx';
import { Agent } from './panels/Agent.jsx';
import { Code } from './panels/Code.jsx';
import { Details } from './panels/Details.jsx';
import { Palette } from './panels/Palette.jsx';
import { Credits, PreviewButtons } from './panels/Preview.jsx';
import { Properties } from './panels/Properties.jsx';
import { Menu } from './phone/Menu.jsx';
import { PhoneFrame } from './phone/PhoneFrame.jsx';
import { usePhone } from './phone/usePhone.js';
import { PopupProvider, usePopup } from './popups/PopupProvider.jsx';
import { useShortcuts } from './shortcuts.js';
import { CommandContext } from './useCommands.js';
import { EditorContext } from './useEditor.js';
import { useShare } from './useShare.js';

function useWindowSize() {
    const [size, setSize] = useState(() => [window.innerWidth, window.innerHeight]);
    useEffect(() => {
        const update = () => setSize([window.innerWidth, window.innerHeight]);
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);
    return size;
}

// Calls onResize(width, height) with the space inside of an element, each time that it changes
function useSize(element, onResize) {
    useEffect(() => {
        const observer = new ResizeObserver(([{ contentRect }]) => onResize(contentRect.width, contentRect.height));
        observer.observe(element.current);
        return () => observer.disconnect();
    }, []);
}

// To find nodes of the graph
function useFind() {
    const [is_open, setOpen] = useState(false);
    return {
        is_open,
        setOpen,
        toggle: () => setOpen(!is_open),
        open: () => {
            setOpen(true);
            document.querySelector('#find input')?.select();
        },
    };
}

// The windows are over everything, see popups/. What the buttons do is in commands.js
export function App({ editor, agent }) {
    return <EditorContext value={editor}><PopupProvider><Layout editor={editor} agent={agent} /></PopupProvider></EditorContext>;
}

function Layout({ editor, agent }) {
    const [width, height] = useWindowSize();
    const desktop = useDesktop(width, height);
    const phone = usePhone(width, height);
    const layout = phone || desktop;
    const popups = usePopup();
    const share = useShare(editor);
    const find = useFind();
    const graph = useRef(null);
    const preview = useRef(null);

    // The canvases are put by the editor in these two elements, so React never draws anything else inside
    useEffect(() => {
        editor.on('error', (message) => popups.open('alert', { message }));
        editor.on('pick', (request) => popups.open('image', { kind: request.kind, onPick: (file) => editor.setTexture(request, file) }));
        editor.on('graph', ({ node }) => popups.open('material', { node }));
        editor.on('sign_in', () => popups.open('sign_in'));
        editor.on('publish', () => popups.open('publish'));
        editor.on('file', ({ node }) => popups.pickFile((file) => editor.materials.updateFromFile(node, file)));
        editor.start(graph.current, preview.current);
    }, []);
    useSize(graph, (width, height) => editor.graph_view.resize(width, height));
    useSize(preview, (width, height) => editor.preview.resize(width, height));

    const context = { editor, agent, popups, layout, share, find };
    useShortcuts(getShortcuts(context), popups.is_open);

    return <CommandContext value={context}>
        {phone ? <PhoneFrame layout={phone} /> : <DesktopFrame layout={desktop} />}

        <Panel {...layout.panels.preview} className="p-[6px]" onDrop={(event) => { event.preventDefault(); editor.preview.addModelFile(event.dataTransfer.files[0]); }}>
            {phone ? <Menu id="phone_mesh" icon="fa-cube" title="Mesh and scene" className="mesh-menu"><PreviewButtons /></Menu> : <PreviewButtons />}
            <Credits />
            <MaterialError />
            <div ref={preview} className="h-full w-full" />
        </Panel>
        <Panel {...layout.panels.details} className="p-[6px]"><Details /></Panel>
        <Panel {...layout.panels.center} className="p-[5px]">
            {!phone && <Code hidden={layout.center_tab !== 'Code'} />}
            <div ref={graph} className={`h-full w-full ${layout.center_tab === 'Graph' ? '' : 'hidden'}`} />
            <PixelValue area={graph} />
            {phone && !find.is_open && <GraphSwitch />}
            {layout.center_tab === 'Graph' && <NoPostProcess />}
            <GraphTools hidden={layout.center_tab !== 'Graph'} is_finding={find.is_open} onFind={find.setOpen} />
            <Notices />
        </Panel>
        <Panel {...layout.panels.side}>
            <Palette hidden={layout.side_tab !== 'Palette'} onAdd={layout.onAdd} />
            <Properties hidden={layout.side_tab !== 'Properties'} />
            <Agent agent={agent} hidden={layout.side_tab !== 'Agent'} />
            {phone && <Code hidden={layout.side_tab !== 'Code'} />}
        </Panel>
    </CommandContext>;
}
