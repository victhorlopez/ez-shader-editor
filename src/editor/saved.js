// The graphs that the person saved with a name in the browser. Each one has its own entry, so another tab can also save without losing any.
const prefix = 'ez-shader-editor.saved.';

export const MAX_NAME = 60;

export const cleanName = (name) => String(name).trim().replace(/\s+/g, ' ').slice(0, MAX_NAME).trim();

function read(key) {
    try {
        const { date, image, content } = JSON.parse(localStorage.getItem(key));
        if (!content || typeof content !== 'object' || !Number.isFinite(date)) return null;
        return { name: key.slice(prefix.length), date, image: typeof image === 'string' && image.startsWith('data:image/') ? image : null, content };
    } catch { // it is not one of ours, or the browser does not allow it
        return null;
    }
}

// The last one first: {name, date, image}, where image can be null
export function listSaved() {
    try {
        return Object.keys(localStorage).filter((key) => key.startsWith(prefix)).map(read).filter(Boolean)
            .map(({ name, date, image }) => ({ name, date, image })).sort((a, b) => b.date - a.date);
    } catch {
        return [];
    }
}

// The content of one of them
export function readSaved(name) {
    const saved = read(prefix + name);
    if (!saved) throw new Error('It is not in the browser anymore');
    return saved.content;
}

// Replaces the one with the same name. It throws an error, to show to the person, if it can't be saved: then that one is still there
export function writeSaved(name, content, image) {
    try {
        localStorage.setItem(prefix + name, JSON.stringify({ date: Date.now(), image, content }));
    } catch (error) {
        console.warn('The graph could not be saved in the browser', error);
        throw new Error(error.name === 'QuotaExceededError'
            ? 'There is no space left in the browser. Delete some of the saved graphs in Load, or use Graph file in Export.'
            : 'The browser does not let the page save anything. Use Graph file in Export.', { cause: error });
    }
}

export function removeSaved(name) {
    try {
        localStorage.removeItem(prefix + name);
    } catch { /* it was not saved either */ }
}
