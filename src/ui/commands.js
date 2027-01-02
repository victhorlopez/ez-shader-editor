/**
 * Everything that can be done with a button or with the keyboard. To add something, write it here and put its id in one of the
 * lists of below. A command is:
 *
 *   id         also of its button
 *   label      for the buttons with a text
 *   title      what is said when the mouse is over it
 *   icon       one of controls/Icon.jsx
 *   keys       ['ctrl+z'], see shortcuts.js. With needs_graph they only work while the graph is seen, and with needs_full_screen in full screen.
 *              With needs_focus the graph also has to be the last thing that was clicked: Tab goes through the buttons in the rest of the page
 *   is_on      for the ones that stay pressed
 *   is_disabled, is_hidden
 *   href       of a link, and its target
 *   run(context, event)
 *
 * All but `id`, `keys` and `run` can be a function of the context, that is what the commands can use:
 *
 *   editor, agent
 *   popups  see usePopup
 *   layout  see useDesktop
 *   share   see useShare
 *   find    {is_open, toggle(), open()}, to find nodes
 */
import { saveFile } from './saveFile.js';

const pickMesh = ({ editor, popups }) =>
    popups.pickFile((file) => editor.preview.addModelFile(file), ''); // some phones do not know what these files are and would not let them be chosen

const list = [
    // ---- The graph
    { id: 'load_graph', label: 'Load', icon: 'load', run: ({ popups }) => popups.open('graph') },
    { id: 'save_graph', label: 'Save', icon: 'save', title: 'Save in the browser (Ctrl+S)', keys: ['ctrl+s'], run: ({ popups }) => popups.open('save') },
    {
        id: 'export_code', label: 'Export', icon: 'download', title: 'The code, the file of the graph or its link',
        run: ({ editor, popups, share }) => popups.open('export', {
            onShare: () => share.start(),
            onSaveGraph: () => (editor.preview.shows_model ? popups.open('download') : saveFile(editor.files.saveGraph())),
        }),
    },
    {
        id: 'publish', label: 'Publish', icon: 'gallery', title: 'Share it in the gallery',
        is_hidden: ({ editor }) => !editor.gallery.is_available, run: ({ popups }) => popups.open('publish'),
    },
    {
        id: 'use_agent', label: 'AI Agent', icon: 'agent', title: 'Make a material with ChatGPT, Claude or another agent',
        is_on: ({ agent }) => agent.actions.length > 0, run: ({ popups }) => popups.open('agent'),
    },
    {
        id: 'live_update', label: 'Live update', title: 'The preview changes with the graph', icon: 'refresh',
        is_on: ({ editor }) => editor.compiler.live_update, run: ({ editor }) => editor.compiler.setLiveUpdate(!editor.compiler.live_update),
    },
    {
        id: 'node_previews', label: 'Node previews', icon: ({ editor }) => (editor.previews.enabled ? 'visible' : 'hidden'),
        is_on: ({ editor }) => editor.previews.enabled, is_hidden: ({ editor }) => !editor.preview.has_node_previews, run: ({ editor }) => editor.togglePreviews(),
    },
    { id: 'clean_graph', label: 'New', icon: 'new', title: 'Start a new graph', run: ({ popups }) => popups.open('new') },
    {
        id: 'about', label: 'About', icon: 'info', href: 'about.html',
        // the link is for search engines, and to open the page in another tab. A normal click opens the window
        run({ popups }, event) {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            popups.open('about');
        },
    },
    { id: 'docs', label: 'Docs', icon: 'docs', title: 'The guides, and what each node does', href: '../docs/', target: '_blank' },
    { id: 'contact', label: 'Contact', icon: 'contact', href: 'https://www.linkedin.com/in/victhorlopez/' },
    { id: 'cookies', label: 'Cookies', icon: 'cookies', title: 'Accept or reject the cookies of Google Analytics', run: () => window.askCookies?.() }, // js/consent.js

    // ---- Its nodes
    {
        id: 'undo', title: 'Undo (Ctrl+Z)', icon: 'undo', keys: ['ctrl+z'],
        is_disabled: ({ editor }) => !editor.history.can_undo, run: ({ editor }) => editor.history.undo(),
    },
    {
        id: 'redo', title: 'Redo (Ctrl+Shift+Z)', icon: 'redo', keys: ['ctrl+shift+z', 'ctrl+y'],
        is_disabled: ({ editor }) => !editor.history.can_redo, run: ({ editor }) => editor.history.redo(),
    },
    { id: 'zoom_fit', title: 'See everything, or what is selected (F)', icon: 'fit', keys: ['f'], needs_graph: true, run: ({ editor }) => editor.graph_view.zoomToFit() },
    { id: 'arrange', title: 'Reorganize the nodes', icon: 'arrange', run: ({ editor }) => editor.arrange() },
    {
        id: 'all_links', title: 'Show all wires, also the ones of Time, UV, positions and normals', icon: 'all_links',
        is_on: ({ editor }) => editor.graph_view.shows_all_links, run: ({ editor }) => editor.toggleAllLinks(),
    },
    { id: 'add_node', keys: ['tab'], needs_graph: true, needs_focus: true, run: ({ editor }) => editor.graph_view.openSearch() },
    { id: 'find_node', title: 'Find a node (Ctrl+F)', icon: 'search', run: ({ find }) => find.toggle() },
    { id: 'find_again', keys: ['ctrl+f'], needs_graph: true, run: ({ find }) => find.open() }, // the code has the search of the browser

    // what needs the keyboard without them
    {
        id: 'select_nodes', title: 'Select several nodes', icon: 'select',
        is_on: ({ editor }) => editor.graph_view.is_selecting, run: ({ editor }) => editor.graph_view.setSelecting(!editor.graph_view.is_selecting),
    },
    { id: 'copy_nodes', title: 'Copy', icon: 'copy', is_disabled: ({ editor }) => !editor.graph_view.selected_count, run: ({ editor }) => editor.graph_view.copySelected() },
    { id: 'paste_nodes', title: 'Paste', icon: 'paste', run: ({ editor }) => editor.graph_view.paste() },
    { id: 'clone_nodes', title: 'Clone', icon: 'clone', is_disabled: ({ editor }) => !editor.graph_view.selected_count, run: ({ editor }) => editor.graph_view.cloneSelected() },
    { id: 'delete_nodes', title: 'Delete', icon: 'delete', is_disabled: ({ editor }) => !editor.graph_view.selected_count, run: ({ editor }) => editor.graph_view.deleteSelected() },

    // ---- The preview
    { id: 'grid', label: 'Grid', is_on: ({ editor }) => editor.preview.view.show_grid, run: ({ editor }) => editor.preview.toggle('show_grid') },
    { id: 'cubemap', label: 'Skybox', is_on: ({ editor }) => editor.preview.view.show_skybox, run: ({ editor }) => editor.preview.toggle('show_skybox') },
    {
        id: 'light', label: 'Light', title: 'Only for the preview',
        is_on: ({ editor }) => editor.preview.view.show_light, is_hidden: ({ editor }) => !editor.preview.has_lighting, run: ({ editor }) => editor.preview.toggle('show_light'),
    },
    {
        id: 'environment', label: 'Environment', title: 'Only for the preview',
        is_on: ({ editor }) => editor.preview.view.show_environment, is_hidden: ({ editor }) => !editor.preview.has_lighting, run: ({ editor }) => editor.preview.toggle('show_environment'),
    },
    {
        id: 'postprocess', label: 'Post-process', title: 'Only for the preview',
        is_on: ({ editor }) => editor.preview.view.show_postprocess,
        is_hidden: ({ editor }) => !editor.compiler.has_effect,
        run: ({ editor }) => editor.preview.toggle('show_postprocess'),
    },
    { id: 'open_mesh', run: pickMesh },
    {
        id: 'full_screen', title: ({ layout }) => (layout.is_full_screen ? 'Back to the graph (Esc)' : 'Full screen'), icon: ({ layout }) => (layout.is_full_screen ? 'collapse' : 'expand'),
        is_on: ({ layout }) => layout.is_full_screen, run: ({ layout }) => layout.toggleFullScreen(),
    },
    { id: 'leave_full_screen', keys: ['escape'], needs_full_screen: true, run: ({ layout }) => layout.toggleFullScreen() },
];

// Where the buttons are, in order
export const top_bar = ['publish', 'export_code'];
export const main_menu = ['clean_graph', 'load_graph', 'save_graph', 'live_update', 'node_previews', 'docs', 'about', 'contact', 'cookies'];
export const graph_tools = ['undo', 'redo', 'zoom_fit', 'arrange', 'all_links', 'find_node'];
export const touch_tools = ['select_nodes', 'copy_nodes', 'paste_nodes', 'clone_nodes', 'delete_nodes'];
export const preview_switches = ['grid', 'cubemap', 'light', 'environment', 'postprocess'];

const commands = Object.fromEntries(list.map((command) => [command.id, command]));

// The command as it is now: without functions, but run(event)
export function getCommand(id, context) {
    const { run, ...others } = commands[id];
    const values = Object.entries(others).map(([name, value]) => [name, typeof value === 'function' ? value(context) : value]);
    return { ...Object.fromEntries(values), run: run && ((event) => run(context, event)) };
}

// {keys: {run, needs_focus}} of the ones that can be used now
export function getShortcuts(context) {
    return Object.fromEntries(list.filter(({ keys, needs_graph, needs_full_screen }) => keys && (!needs_graph || context.layout.is_graph_seen) && (!needs_full_screen || context.layout.is_full_screen))
        .flatMap(({ keys, needs_focus, run }) => keys.map((name) => [name, { needs_focus, run: () => run(context) }])));
}
