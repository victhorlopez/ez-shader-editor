import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { EditorContext } from './useEditor.js';
import { Panel, Strip } from './layout/Panel.jsx';
import { Splitter } from './layout/Splitter.jsx';
import * as layouts from './layout/model.js';
import { GraphTools } from './overlays/GraphTools.jsx';
import { MaterialError } from './overlays/MaterialError.jsx';
import { Notice } from './overlays/Notice.jsx';
import { PixelValue } from './overlays/PixelValue.jsx';
import { useShortcuts } from './shortcuts.js';
import { Agent } from './panels/Agent.jsx';
import { Code } from './panels/Code.jsx';
import { Details } from './panels/Details.jsx';
import { Palette } from './panels/Palette.jsx';
import { Credits, PreviewButtons } from './panels/Preview.jsx';
import { Properties } from './panels/Properties.jsx';
import { TopBar } from './panels/TopBar.jsx';
import { About } from './popups/About.jsx';
import { AgentSetup } from './popups/AgentSetup.jsx';
import { Alert, Confirm } from './popups/dialogs.jsx';
import { Download } from './popups/Download.jsx';
import { Export } from './popups/Export.jsx';
import { GraphPicker, ImagePicker } from './popups/pickers.jsx';
import { Share } from './popups/Share.jsx';

const titles = { Details: 'Node Details' };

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

export function App({ editor, agent }) {
    const [layout, setLayout] = useState(layouts.initial);
    const [center_tab, setCenterTab] = useState('Graph');
    const [popup, setPopup] = useState(null);
    const [is_finding, setFinding] = useState(false);
    const [is_copied, setCopied] = useState(false); // the link of the graph
    const [is_agent_seen, setAgentSeen] = useState(false); // the notice that it started
    const [width, height] = useWindowSize();
    const graph = useRef(null);
    const preview = useRef(null);
    const material_file = useRef(null);
    const onMaterialFile = useRef(null); // what is waiting for the file

    // The canvases are put by the editor in these two elements, so React never draws anything else inside
    useEffect(() => {
        editor.on('error', (message) => setPopup({ type: 'alert', message }));
        editor.on('pick', (request) => setPopup({ type: 'image', kind: request.kind, onPick: (file) => editor.setTexture(request, file) }));
        editor.on('graph', ({ node }) => setPopup({ type: 'material', node }));
        editor.on('file', ({ node }) => pickFile((file) => editor.updateMaterialFromFile(node, file)));
        editor.start(graph.current, preview.current);
    }, []);
    useSize(graph, (width, height) => editor.resizeGraph(width, height));
    useSize(preview, (width, height) => editor.resizePreview(width, height));

    function pickFile(onPick) {
        onMaterialFile.current = onPick;
        material_file.current.click();
    }

    // what is not in the link is said before it is copied
    async function share() {
        setCopied(false);
        const link = await editor.createLink();
        if (link.missing.length || link.has_mesh) setPopup({ type: 'share', link });
        else copyLink(link);
    }

    async function copyLink(link) {
        try {
            await navigator.clipboard.writeText(link.url);
            setCopied(true);
        } catch { // the browser does not allow it
            setPopup({ type: 'share', link, is_left: true });
        }
    }

    // A popup ends a bit after it is closed, and there can be another one then
    const closePopup = () => setPopup((current) => current === popup ? null : current);

    useSyncExternalStore(editor.subscribe, editor.getVersion);
    useSyncExternalStore(agent.subscribe, agent.getVersion);
    useShortcuts({
        'ctrl+z': () => editor.history.undo(),
        'ctrl+shift+z': () => editor.history.redo(),
        'ctrl+y': () => editor.history.redo(),
        // the code has the search of the browser
        ...(center_tab === 'Graph' && !layout.full_screen && {
            f: () => editor.zoomToFit(),
            'ctrl+f': () => {
                setFinding(true);
                document.querySelector('#find input')?.select();
            },
        }),
    }, !!popup);

    const areas = layouts.measure(layout, width, height);

    function getPanel(id) {
        const group = layout.groups[id];
        return {
            area: areas.groups[id],
            active: group.active,
            onSelect: (tab) => setLayout(layouts.activate(layout, id, tab)),
            tabs: group.tabs.filter((tab) => !group.minimized.includes(tab)).map((tab) => ({
                id: tab, title: titles[tab] || tab, onClose: () => setLayout(layouts.minimize(layout, id, tab)),
            })),
        };
    }

    function getMinimized(column) {
        return layout.columns[column].groups.toReversed().flatMap((id) => layout.groups[id].minimized.toSorted().map((tab) => ({
            id: tab, title: titles[tab] || tab, onRestore: () => setLayout(layouts.restore(layout, id, tab)),
        })));
    }

    const popups = {
        graph: () => <GraphPicker title="Load Graph" onPick={(name) => editor.openGraph(`${name.toLowerCase()}.json`)}
            onLink={(text) => editor.openLink(text)} onClosed={closePopup} />,
        material: ({ node }) => <GraphPicker title="Choose Material" only_materials onPick={(name) => editor.setMaterial(node, name)}
            onFile={() => pickFile((file) => editor.setMaterialFromFile(node, file))} onClosed={closePopup} />,
        image: ({ kind, onPick }) => <ImagePicker kind={kind} onPick={onPick} onClosed={closePopup} />,
        clear: () => <Confirm message="Are you sure you want to delete the graph?" onYes={() => editor.clear()} onClosed={closePopup} />,
        download: () => <Download onClosed={closePopup} />,
        export: () => <Export onClosed={closePopup} />,
        agent: () => <AgentSetup onClosed={closePopup} />,
        about: () => <About onClosed={closePopup} />,
        share: ({ link, is_left }) => <Share key={String(!!is_left)} link={link} is_left={is_left} onCopy={copyLink} onClosed={closePopup} />,
        alert: ({ message }) => <Alert message={message} onClosed={closePopup} />,
    };

    return <EditorContext value={editor}>
        <TopBar is_full_screen={!!layout.full_screen} onFullScreen={() => setLayout(layouts.toggleFullScreen(layout))}
            onLoad={() => setPopup({ type: 'graph' })} onDownload={() => setPopup({ type: 'download' })} onExport={() => setPopup({ type: 'export' })} onShare={share} onAgent={() => setPopup({ type: 'agent' })} has_agent={agent.actions.length > 0} onClear={() => setPopup({ type: 'clear' })} onAbout={() => setPopup({ type: 'about' })} />

        <Panel {...getPanel('preview')} className="p-[6px]" onDrop={(event) => { event.preventDefault(); editor.addModel(event.dataTransfer.files[0]); }}>
            <PreviewButtons />
            <Credits />
            <MaterialError />
            <div ref={preview} className="h-full w-full" />
        </Panel>
        <Panel {...getPanel('details')} className="p-[6px]"><Details /></Panel>
        <Panel area={areas.center} active={center_tab} onSelect={setCenterTab} tabs={[{ id: 'Graph', title: 'Graph' }, { id: 'Code', title: 'Code' }]} className="p-[5px]">
            <Code hidden={center_tab !== 'Code'} />
            <div ref={graph} className={`h-full w-full ${center_tab === 'Graph' ? '' : 'hidden'}`} />
            <PixelValue area={graph} />
            <GraphTools hidden={center_tab !== 'Graph'} is_finding={is_finding} onFind={setFinding} />
            <div id="notices" className="absolute bottom-[12px] left-[12px] flex max-w-[calc(100%-24px)] flex-col items-start gap-[6px]">
                {editor.saved_content && <Notice id="saved_graph" action={{ label: 'Restore', onClick: () => editor.restoreSaved() }} onClose={() => editor.forgetSaved()}>
                    The graph of your last visit is saved</Notice>}
                {editor.missing_images.length > 0 && <Notice id="missing_images" onClose={() => editor.forgetMissing()}>
                    The link does not have some images: {editor.missing_images.join(', ')}</Notice>}
                {editor.has_no_uvs && <Notice id="no_uvs" onClose={() => editor.forgetUvs()}>
                    Your model has no texture coordinates: use Triplanar for the images</Notice>}
                {agent.actions.length > 0 && !is_agent_seen && layout.groups.side.active !== 'Agent' && <Notice id="agent_started" onClose={() => setAgentSeen(true)}
                    action={{ label: 'See what it does', onClick: () => { setAgentSeen(true); setLayout(layouts.show(layout, 'side', 'Agent')); } }}>
                    An AI agent is using the editor</Notice>}
                {is_copied && <Notice id="link_copied" onClose={() => setCopied(false)}>The link of the graph is copied</Notice>}
            </div>
        </Panel>
        <Panel {...getPanel('side')}>
            <Palette hidden={layout.groups.side.active !== 'Palette'} />
            <Properties hidden={layout.groups.side.active !== 'Properties'} onEnvironment={() => setPopup({ type: 'image', kind: 'cubemap', onPick: (file) => editor.setEnvironment(file) })} />
            <Agent agent={agent} hidden={layout.groups.side.active !== 'Agent'} onSetup={() => setPopup({ type: 'agent' })} />
        </Panel>

        {Object.entries(areas.strips).map(([column, area]) => <Strip key={column} side={column} area={area} tabs={getMinimized(column)} />)}
        {areas.splitters.map(({ id, horizontal, ...area }) => <Splitter key={id} area={area} horizontal={horizontal} limits={layouts.getLimits(layout, id, width, height)}
            onMove={(distance) => setLayout(layouts.moveSplitter(layout, id, distance, width, height))} />)}

        <input ref={material_file} id="material_file_input" type="file" accept=".json" className="hidden" onChange={({ target }) => {
            if (target.files[0]) onMaterialFile.current(target.files[0]);
            target.value = '';
        }} />

        {popup && popups[popup.type](popup)}
    </EditorContext>;
}
