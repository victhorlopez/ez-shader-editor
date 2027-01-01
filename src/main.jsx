import { createRoot } from 'react-dom/client';
import { Agent } from './agent/agent.js';
import { connect } from './agent/webmcp.js';
import { Editor } from './editor/editor.js';
import { App } from './ui/App.jsx';
import './ui/theme.css';

const editor = new Editor();
const agent = new Agent(editor);

// For the tests and the console of the browser, nothing here uses it
window.vik = { app: editor, agent, ui: { updateLeftPanel: (node) => editor.select(node) } };

createRoot(document.getElementById('layout')).render(<App editor={editor} agent={agent} />);
connect(agent);
