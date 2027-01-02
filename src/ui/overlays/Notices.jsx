import { useContext, useState, useSyncExternalStore } from 'react';
import { CommandContext } from '../useCommands.js';
import { Notice } from './Notice.jsx';

/**
 * The messages over the graph. All of them get what the commands can use, and also `closed`: ids of the ones that the person closed.
 *
 *   is_shown, text
 *   action    optional, {label, run}
 *   close     what the x does. Without it the notice does not come back, also after its action
 */
const notices = [
    {
        id: 'saved_graph', is_shown: ({ editor }) => editor.files.saved_content, text: () => 'The graph of your last visit is saved',
        action: { label: 'Restore', run: ({ editor }) => editor.files.restoreSaved() }, close: ({ editor }) => editor.files.forgetSaved(),
    },
    {
        id: 'missing_images', is_shown: ({ editor }) => editor.files.missing_images.length > 0,
        text: ({ editor }) => `The link does not have some images: ${editor.files.missing_images.join(', ')}`, close: ({ editor }) => editor.files.forgetMissing(),
    },
    {
        id: 'left_out', is_shown: ({ editor }) => editor.files.left_out.length > 0,
        text: ({ editor }) => `Now there is only one post-process, so these are not in the graph: ${editor.files.left_out.join(', ')}`, close: ({ editor }) => editor.files.forgetLeftOut(),
    },
    {
        id: 'no_uvs', is_shown: ({ editor }) => editor.preview.has_no_uvs,
        text: () => 'Your model has no texture coordinates: use Triplanar for the images', close: ({ editor }) => editor.preview.forgetUvs(),
    },
    {
        id: 'agent_started', is_shown: ({ agent, layout, closed }) => agent.actions.length > 0 && !closed.includes('agent_started') && layout.side_tab !== 'Agent',
        text: () => 'An AI agent is using the editor', action: { label: 'See what it does', run: ({ layout }) => layout.show('Agent') },
    },
    { id: 'graph_saved', is_shown: ({ editor }) => editor.files.is_just_saved, text: ({ editor }) => `“${editor.files.saved_name}” is saved in this browser`, close: ({ editor }) => editor.files.forgetJustSaved() },
    {
        id: 'published', is_shown: ({ editor }) => editor.gallery.published, text: ({ editor }) => `“${editor.gallery.published.title}” is in the gallery`,
        action: { label: 'See it', run: ({ editor }) => window.open(editor.gallery.getAddress(editor.gallery.published.id)) }, close: ({ editor }) => editor.gallery.forgetPublished(),
    },
    { id: 'link_copied', is_shown: ({ share }) => share.is_copied, text: () => 'The link of the graph is copied', close: ({ share }) => share.forget() },
];

export function Notices() {
    const [closed, setClosed] = useState([]);
    const context = { ...useContext(CommandContext), closed };
    for (const { subscribe, getVersion } of [context.editor, context.agent]) useSyncExternalStore(subscribe, getVersion);
    return <div id="notices" className="absolute bottom-[12px] left-[12px] flex max-w-[calc(100%-24px)] flex-col items-start gap-[6px]">
        {notices.filter(({ is_shown }) => is_shown(context)).map(({ id, text, action, close }) => {
            const onClose = () => (close ? close(context) : setClosed([...closed, id]));
            return <Notice key={id} id={id} onClose={onClose} action={action && { label: action.label, onClick: () => {
                if (!close) onClose();
                action.run(context);
            } }}>{text(context)}</Notice>;
        })}
    </div>;
}
