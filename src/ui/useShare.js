import { useState } from 'react';
import { usePopup } from './popups/PopupProvider.jsx';

// To share the graph as a link: start(), and `is_copied` until forget()
export function useShare(editor) {
    const popups = usePopup();
    const [is_copied, setCopied] = useState(false);

    // what is not in the link is said before it is copied
    async function start() {
        setCopied(false);
        const link = await editor.files.createLink();
        if (link.missing.length || link.has_mesh) popups.open('share', { link, onCopy: copy });
        else copy(link);
    }

    async function copy(link) {
        try {
            await navigator.clipboard.writeText(link.url);
            setCopied(true);
        } catch { // the browser does not allow it
            popups.open('share', { link, is_left: true });
        }
    }

    return { start, is_copied, forget: () => setCopied(false) };
}
