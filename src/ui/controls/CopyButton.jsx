import { useState } from 'react';

export function CopyButton({ text, label, children }) {
    const [is_copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch { // the browser does not allow it
            window.prompt('Copy this text', text);
        }
    };
    return <button type="button" aria-label={label} className="btn btn-small shrink-0" onClick={copy}>{is_copied ? 'Copied' : children}</button>;
}
