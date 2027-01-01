import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { EditorContext } from './useEditor.js';
import { DesktopFrame, useDesktop } from './layout/desktop.jsx';
import { Panel } from './layout/Panel.jsx';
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
import { Menu } from './phone/Menu.jsx';
import { PhoneFrame } from './phone/PhoneFrame.jsx';
import { usePhone } from './phone/usePhone.js';
import { About } from './popups/About.jsx';
import { AgentSetup } from './popups/AgentSetup.jsx';
import { Alert, New } from './popups/dialogs.jsx';
import { Download } from './popups/Download.jsx';
import { Export } from './popups/Export.jsx';
import { GraphPicker, ImagePicker } from './popups/pickers.jsx';
import { Share } from './popups/Share.jsx';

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
    const [popup, setPopup] = useState(null);
    const [is_finding, setFinding] = useState(false);
    const [is_copied, setCopied] = useState(false); // the link of the graph
    const [is_agent_seen, setAgentSeen] = useState(false); // the notice that it started
    const [width, height] = useWindowSize();
    const desktop = useDesktop(width, height);
    const phone = usePhone(width, height);
    const layout = phone || desktop;
    const graph = useRef(null);
    const preview = useRef(null);
    const file_input = useRef(null);
    const onFile = useRef(null); // what is waiting for the file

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

    function pickFile(onPick, accept = '.json') {
        onFile.current = onPick;
        file_input.current.accept = accept;
        file_input.current.click();
    }

    // without `accept`, because some phones do not know what these files are and would not let them be chosen
    const pickMesh = () => pickFile((file) => editor.addModel(file), '');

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
        ...(layout.is_graph_seen && {
            f: () => editor.zoomToFit(),
            'ctrl+f': () => {
                setFinding(true);
                document.querySelector('#find input')?.select();
            },
        }),
    }, !!popup);

    const popups = {
        graph: () => <GraphPicker title="Load Graph" onPick={(name) => editor.openGraph(`${name.toLowerCase()}.json`)}
            onLink={(text) => editor.openLink(text)} onFile={() => pickFile((file) => editor.openFile(file))} onClosed={closePopup} />,
        material: ({ node }) => <GraphPicker title="Choose Material" kind="material" only_materials onPick={(name) => editor.setMaterial(node, name)}
            onFile={() => pickFile((file) => editor.setMaterialFromFile(node, file))} onClosed={closePopup} />,
        image: ({ kind, onPick }) => <ImagePicker kind={kind} onPick={onPick} onClosed={closePopup} />,
        effect: () => <GraphPicker title="Add Post-process" kind="postprocess" onPick={(name) => editor.addEffect(name)}
            onFile={() => pickFile((file) => editor.addEffectFromFile(file))} onClosed={closePopup} />,
        subject: () => <GraphPicker title="Material of the Preview" kind="material" only_materials onPick={(name) => editor.chooseSubject(name)}
            onFile={() => pickFile((file) => editor.chooseSubjectFromFile(file))} onClosed={closePopup} />,
        new: () => <New onPick={(kind) => editor.clear(kind)} onClosed={closePopup} />,
        download: () => <Download onClosed={closePopup} />,
        export: () => <Export onClosed={closePopup} />,
        agent: () => <AgentSetup onClosed={closePopup} />,
        about: () => <About onClosed={closePopup} />,
        share: ({ link, is_left }) => <Share key={String(!!is_left)} link={link} is_left={is_left} onCopy={copyLink} onClosed={closePopup} />,
        alert: ({ message }) => <Alert message={message} onClosed={closePopup} />,
    };

    const actions = {
        onLoad: () => setPopup({ type: 'graph' }),
        onDownload: () => setPopup({ type: 'download' }),
        onExport: () => setPopup(editor.can_export ? { type: 'export' } : { type: 'alert', message: 'A post-process can not be exported yet. Download saves its graph.' }),
        onShare: share,
        onAgent: () => setPopup({ type: 'agent' }),
        has_agent: agent.actions.length > 0,
        onNew: () => setPopup({ type: 'new' }),
        onAbout: () => setPopup({ type: 'about' }),
    };

    return <EditorContext value={editor}>
        {phone ? <PhoneFrame layout={phone} actions={actions} /> : <DesktopFrame layout={desktop} actions={actions} />}

        <Panel {...layout.panels.preview} className="p-[6px]" onDrop={(event) => { event.preventDefault(); editor.addModel(event.dataTransfer.files[0]); }}>
            {phone ? <Menu id="phone_mesh" icon="fa-cube" title="Mesh and scene" className="mesh-menu"><PreviewButtons onOpen={pickMesh} /></Menu> : <PreviewButtons onOpen={pickMesh} />}
            <Credits />
            <MaterialError />
            <div ref={preview} className="h-full w-full" />
        </Panel>
        <Panel {...layout.panels.details} className="p-[6px]"><Details /></Panel>
        <Panel {...layout.panels.center} className="p-[5px]">
            {!phone && <Code hidden={layout.center_tab !== 'Code'} />}
            <div ref={graph} className={`h-full w-full ${layout.center_tab === 'Graph' ? '' : 'hidden'}`} />
            <PixelValue area={graph} />
            <GraphTools hidden={layout.center_tab !== 'Graph'} is_finding={is_finding} onFind={setFinding} />
            <div id="notices" className="absolute bottom-[12px] left-[12px] flex max-w-[calc(100%-24px)] flex-col items-start gap-[6px]">
                {editor.saved_content && <Notice id="saved_graph" action={{ label: 'Restore', onClick: () => editor.restoreSaved() }} onClose={() => editor.forgetSaved()}>
                    The graph of your last visit is saved</Notice>}
                {editor.missing_images.length > 0 && <Notice id="missing_images" onClose={() => editor.forgetMissing()}>
                    The link does not have some images: {editor.missing_images.join(', ')}</Notice>}
                {editor.has_no_uvs && <Notice id="no_uvs" onClose={() => editor.forgetUvs()}>
                    Your model has no texture coordinates: use Triplanar for the images</Notice>}
                {agent.actions.length > 0 && !is_agent_seen && layout.side_tab !== 'Agent' && <Notice id="agent_started" onClose={() => setAgentSeen(true)}
                    action={{ label: 'See what it does', onClick: () => { setAgentSeen(true); layout.show('Agent'); } }}>
                    An AI agent is using the editor</Notice>}
                {is_copied && <Notice id="link_copied" onClose={() => setCopied(false)}>The link of the graph is copied</Notice>}
            </div>
        </Panel>
        <Panel {...layout.panels.side}>
            <Palette hidden={layout.side_tab !== 'Palette'} onAdd={layout.onAdd} />
            <Properties hidden={layout.side_tab !== 'Properties'} onEffect={() => setPopup({ type: 'effect' })} onSubject={() => setPopup({ type: 'subject' })}
                onUpdateEffect={(effect) => effect.source ? editor.updateEffect(effect) : pickFile((file) => editor.updateEffect(effect, file))} onEnvironment={() => setPopup({ type: 'image', kind: 'cubemap', onPick: (file) => editor.setEnvironment(file) })} />
            <Agent agent={agent} hidden={layout.side_tab !== 'Agent'} onSetup={() => setPopup({ type: 'agent' })} />
            {phone && <Code hidden={layout.side_tab !== 'Code'} />}
        </Panel>

        <input ref={file_input} id="material_file_input" type="file" className="hidden" onChange={({ target }) => {
            if (target.files[0]) onFile.current(target.files[0]);
            target.value = '';
        }} />

        {popup && popups[popup.type](popup)}
    </EditorContext>;
}
