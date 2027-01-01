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
    return <button type="button" aria-label={label} className="shrink-0 cursor-pointer rounded-[3px] px-[8px] py-[3px] text-[11px]" onClick={copy}>{is_copied ? 'Copied' : children}</button>;
}
