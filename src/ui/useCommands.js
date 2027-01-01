import { createContext, useContext, useSyncExternalStore } from 'react';
import { getCommand } from './commands.js';

// What the commands can use, see commands.js
export const CommandContext = createContext(null);

// Gives the commands with these ids, without the ones that are hidden. The component is drawn again when one of them could change
export function useCommands(ids) {
    const context = useContext(CommandContext);
    for (const { subscribe, getVersion } of [context.editor, context.editor.history, context.agent]) useSyncExternalStore(subscribe, getVersion);
    return ids.map((id) => getCommand(id, context)).filter(({ is_hidden }) => !is_hidden);
}
