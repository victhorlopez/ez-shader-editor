/**
 * Everything that can be done with a button or with the keyboard. To add something, write it here and put its id in one of the
 * lists of below. A command is:
 *
 *   id         also of its button
 *   label      for the buttons with a text
 *   title      what is said when the mouse is over it
 *   icon       of Font Awesome
 *   keys       ['ctrl+z'], see shortcuts.js. With needs_graph they only work while the graph is seen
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
import { model_mesh } from '../editor/scene.js';

const pickMesh = ({ editor, popups }) =>
    popups.pickFile((file) => editor.preview.addModelFile(file), ''); // some phones do not know what these files are and would not let them be chosen

const list = [
    // ---- The graph
    { id: 'load_graph', label: 'Load', icon: 'fa-upload', run: ({ popups }) => popups.open('graph') },
    { id: 'save_graph', label: 'Save', icon: 'fa-floppy-o', title: 'Save in the browser (Ctrl+S)', keys: ['ctrl+s'], run: ({ popups }) => popups.open('save') },
    {
        id: 'download_code', label: 'Download', icon: 'fa-download',
        // its link saves the file, that is written when it is clicked
        run({ editor, popups }, event) {
            if (editor.preview.shows_model) {
                event.preventDefault();
                popups.open('download');
                return;
            }
            const { name, url } = editor.files.saveGraph();
            event.currentTarget.download = name;
            event.currentTarget.href = url;
        },
    },
    { id: 'export_code', label: 'Export', icon: 'fa-file-code-o', run: ({ popups }) => popups.open('export') },
    { id: 'share', label: 'Share', icon: 'fa-link', run: ({ share }) => share.start() },
    {
        id: 'publish', label: 'Publish', icon: 'fa-globe', title: 'Share it in the gallery',
        is_hidden: ({ editor }) => !editor.gallery.is_available, run: ({ popups }) => popups.open('publish'),
    },
    {
        id: 'use_agent', label: 'AI Agent', icon: 'fa-magic', title: 'Make a material with ChatGPT, Claude or another agent',
        is_on: ({ agent }) => agent.actions.length > 0, run: ({ popups }) => popups.open('agent'),
    },
    {
        id: 'live_update', label: 'Live Update', icon: ({ editor }) => `fa-refresh ${editor.compiler.live_update ? 'fa-spin' : ''}`,
        is_on: ({ editor }) => editor.compiler.live_update, run: ({ editor }) => editor.compiler.setLiveUpdate(!editor.compiler.live_update),
    },
    { id: 'apply', label: 'Apply', icon: 'fa-check-circle', run: ({ editor }) => editor.compiler.compile(true) },
    {
        id: 'node_previews', label: 'Previews', icon: ({ editor }) => (editor.previews.enabled ? 'fa-eye' : 'fa-eye-slash'),
        is_on: ({ editor }) => editor.previews.enabled, is_hidden: ({ editor }) => !editor.preview.has_node_previews, run: ({ editor }) => editor.togglePreviews(),
    },
    { id: 'clean_graph', label: 'New', icon: 'fa-file-o', title: 'Start a new graph', run: ({ popups }) => popups.open('new') },
    {
        id: 'change_layout', label: ({ layout }) => (layout.is_full_screen ? 'Edit Graph' : 'Full Screen'), icon: 'fa-desktop',
        run: ({ layout }) => layout.toggleFullScreen(),
    },
    {
        id: 'about', label: 'About', icon: 'fa-info', href: 'about.html',
        // the link is for search engines, and to open the page in another tab. A normal click opens the window
        run({ popups }, event) {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            popups.open('about');
        },
    },
    { id: 'docs', label: 'Docs', icon: 'fa-book', title: 'The guides, and what each node does', href: '../docs/', target: '_blank' },
    { id: 'contact', label: 'Contact', icon: 'fa-linkedin-square', href: 'https://www.linkedin.com/in/victhorlopez/' },

    // ---- Its nodes
    {
        id: 'undo', title: 'Undo (Ctrl+Z)', icon: 'fa-undo', keys: ['ctrl+z'],
        is_disabled: ({ editor }) => !editor.history.can_undo, run: ({ editor }) => editor.history.undo(),
    },
    {
        id: 'redo', title: 'Redo (Ctrl+Shift+Z)', icon: 'fa-repeat', keys: ['ctrl+shift+z', 'ctrl+y'],
        is_disabled: ({ editor }) => !editor.history.can_redo, run: ({ editor }) => editor.history.redo(),
    },
    { id: 'zoom_fit', title: 'See everything, or what is selected (F)', icon: 'fa-arrows-alt', keys: ['f'], needs_graph: true, run: ({ editor }) => editor.graph_view.zoomToFit() },
    { id: 'arrange', title: 'Reorganize the nodes', icon: 'fa-sitemap', run: ({ editor }) => editor.arrange() },
    {
        id: 'all_links', title: 'Show all wires, also the ones of Time, UV, positions and normals', icon: 'fa-code-fork',
        is_on: ({ editor }) => editor.graph_view.shows_all_links, run: ({ editor }) => editor.toggleAllLinks(),
    },
    { id: 'find_node', title: 'Find a node (Ctrl+F)', icon: 'fa-search', run: ({ find }) => find.toggle() },
    { id: 'find_again', keys: ['ctrl+f'], needs_graph: true, run: ({ find }) => find.open() }, // the code has the search of the browser

    // what needs the keyboard without them
    {
        id: 'select_nodes', title: 'Select several nodes', icon: 'fa-check-square-o',
        is_on: ({ editor }) => editor.graph_view.is_selecting, run: ({ editor }) => editor.graph_view.setSelecting(!editor.graph_view.is_selecting),
    },
    { id: 'copy_nodes', title: 'Copy', icon: 'fa-files-o', is_disabled: ({ editor }) => !editor.graph_view.selected_count, run: ({ editor }) => editor.graph_view.copySelected() },
    { id: 'paste_nodes', title: 'Paste', icon: 'fa-clipboard', run: ({ editor }) => editor.graph_view.paste() },
    { id: 'clone_nodes', title: 'Clone', icon: 'fa-plus-square-o', is_disabled: ({ editor }) => !editor.graph_view.selected_count, run: ({ editor }) => editor.graph_view.cloneSelected() },
    { id: 'delete_nodes', title: 'Delete', icon: 'fa-trash-o', is_disabled: ({ editor }) => !editor.graph_view.selected_count, run: ({ editor }) => editor.graph_view.deleteSelected() },

    // ---- The preview
    { id: 'grid', title: 'Toggle Grid', icon: 'fa-th', run: ({ editor }) => editor.preview.toggle('show_grid') },
    { id: 'cubemap', title: 'Toggle Skybox', icon: 'fa-file-image-o', run: ({ editor }) => editor.preview.toggle('show_skybox') },
    {
        id: 'light', title: 'Light, only for the preview', icon: 'fa-lightbulb-o',
        is_on: ({ editor }) => editor.preview.view.show_light, is_hidden: ({ editor }) => !editor.preview.has_lighting, run: ({ editor }) => editor.preview.toggle('show_light'),
    },
    {
        id: 'environment', title: 'Environment, only for the preview', icon: 'fa-cloud',
        is_on: ({ editor }) => editor.preview.view.show_environment, is_hidden: ({ editor }) => !editor.preview.has_lighting, run: ({ editor }) => editor.preview.toggle('show_environment'),
    },
    {
        id: 'postprocess', title: 'Post-process, only for the preview', icon: 'fa-adjust',
        is_on: ({ editor }) => editor.preview.view.show_postprocess,
        is_hidden: ({ editor }) => !editor.compiler.has_effect,
        run: ({ editor }) => editor.preview.toggle('show_postprocess'),
    },
    { id: 'drop_mesh', title: 'Your model', icon: 'fa-folder-open', run: (context) => (context.editor.preview.has_model ? context.editor.preview.setMesh(model_mesh) : pickMesh(context)) },
    { id: 'open_mesh', title: 'Open your model (.glb or .obj)', icon: 'fa-upload', run: pickMesh },
];

// Where the buttons are, in order
export const top_bar = ['load_graph', 'save_graph', 'download_code', 'export_code', 'share', 'publish', 'use_agent', 'live_update', 'apply', 'node_previews', 'clean_graph',
    'change_layout', 'docs', 'about', 'contact'];
export const graph_tools = ['undo', 'redo', 'zoom_fit', 'arrange', 'all_links', 'find_node'];
export const touch_tools = ['select_nodes', 'copy_nodes', 'paste_nodes', 'clone_nodes', 'delete_nodes'];
export const preview_tools = ['grid', 'cubemap', 'light', 'environment', 'postprocess', 'drop_mesh', 'open_mesh'];

const commands = Object.fromEntries(list.map((command) => [command.id, command]));

// The command as it is now: without functions, but run(event)
export function getCommand(id, context) {
    const { run, ...others } = commands[id];
    const values = Object.entries(others).map(([name, value]) => [name, typeof value === 'function' ? value(context) : value]);
    return { ...Object.fromEntries(values), run: run && ((event) => run(context, event)) };
}

// {keys: callback} of the ones that can be used now
export function getShortcuts(context) {
    return Object.fromEntries(list.filter(({ keys, needs_graph }) => keys && (!needs_graph || context.layout.is_graph_seen))
        .flatMap(({ keys, run }) => keys.map((name) => [name, () => run(context)])));
}
