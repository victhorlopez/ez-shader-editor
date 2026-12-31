import { createRoot } from 'react-dom/client';
import { Editor } from './editor/editor.js';
import { App } from './ui/App.jsx';
import './ui/theme.css';

const editor = new Editor();

// For the tests and the console of the browser, nothing here uses it
window.vik = { app: editor, ui: { updateLeftPanel: (node) => editor.select(node) } };

createRoot(document.getElementById('layout')).render(<App editor={editor} />);
