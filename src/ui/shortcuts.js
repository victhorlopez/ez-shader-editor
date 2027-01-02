import { useLayoutEffect } from 'react';
import { isInField, isWriting } from '../editor/history.js';

/**
 * The keys of the whole page. `actions` is {name: {run, needs_focus}}, and the name is like 'ctrl+shift+z'. They do nothing while
 * something is being written, or if there is a window open.
 */
export function useShortcuts(actions, is_disabled) {
    useLayoutEffect(() => { // at once: a key can be pressed just after a window closes
        const listener = (event) => {
            if (is_disabled || event.altKey) return;
            const has_ctrl = event.ctrlKey || event.metaKey;
            if (has_ctrl ? isWriting() : isInField()) return;
            const name = `${has_ctrl ? 'ctrl+' : ''}${event.shiftKey ? 'shift+' : ''}${event.key.toLowerCase()}`;
            if (!Object.hasOwn(actions, name)) return;
            if (actions[name].needs_focus && document.activeElement?.id !== 'graph') return;
            event.preventDefault();
            event.stopPropagation();
            actions[name].run();
        };
        // before litegraph, that stops some of them
        window.addEventListener('keydown', listener, true);
        return () => window.removeEventListener('keydown', listener, true);
    });
}
