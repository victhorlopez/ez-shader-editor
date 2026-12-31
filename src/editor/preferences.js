// The choices of the menus are remembered, unless the browser does not allow it
const prefix = 'ez-shader-editor.';

export function known(id, options) {
    return Object.hasOwn(options, id) ? id : null;
}

export function readChoice(name, options) {
    try {
        return known(localStorage.getItem(prefix + name), options);
    } catch {
        return null;
    }
}

export function saveChoice(name, id) {
    try {
        localStorage.setItem(prefix + name, id);
    } catch { /* it is only for this visit */ }
}
