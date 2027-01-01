import { createRoot } from 'react-dom/client';
import { Agent } from './agent/agent.js';
import { connect } from './agent/webmcp.js';
import { Editor } from './editor/editor.js';
import { EZShaderLib, LGraphMaterial, ShaderGraph } from './editor/libraries.js';
import { App } from './ui/App.jsx';
import './ui/theme.css';

function start(kept) {
    const editor = new Editor(kept);
    const agent = new Agent(editor);
    const root = createRoot(document.getElementById('layout'));

    // Everything of the editor is made again, but the libraries are already there: it is a lot faster than loading the page
    const stop = (keeps_renderer) => {
        const kept = editor.dispose(keeps_renderer);
        root.unmount();
        return kept;
    };

    // For the tests and the console of the browser, nothing here uses it
    window.vik = { app: editor, agent, ui: { updateLeftPanel: (node) => editor.inspector.select(node) }, lib: { EZShaderLib, LGraphMaterial, ShaderGraph }, stop, start };

    root.render(<App editor={editor} agent={agent} />);
    connect(agent);
}

start();
