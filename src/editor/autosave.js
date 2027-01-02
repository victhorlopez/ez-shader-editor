// The last graph that was changed is kept in the browser, to get it back if the page is closed. Each tab also has its own copy with its
// address, so it is the same graph after going to another page and back, also if there is another tab with the editor.
const name = 'ez-shader-editor.graph';
const tab_name = 'ez-shader-editor.tab';
const DELAY = 1000;

const getAddress = () => location.pathname + location.search + location.hash;

// If the person came back to this page, or loaded it again, instead of opening a link
const isBack = () => ['back_forward', 'reload'].includes(performance.getEntriesByType('navigation')[0]?.type);

export class Autosave {
    #getSaved;
    #timer = null;

    // getSaved gives {content, title, saved_name}
    constructor(getSaved, signal) {
        this.#getSaved = getSaved;
        window.addEventListener('pagehide', () => this.finish(), { signal });
    }

    // Saves now what is waiting
    finish() {
        if (this.#timer) this.#save();
    }

    // null if there is none
    read() {
        try {
            return JSON.parse(localStorage.getItem(name));
        } catch {
            return null;
        }
    }

    // What this tab had in this address when the person left it: {content, title, saved_name}, or null
    readTab() {
        try {
            const { address, ...saved } = JSON.parse(sessionStorage.getItem(tab_name));
            return isBack() && address === getAddress() && saved.content ? saved : null;
        } catch {
            return null;
        }
    }

    // The graph has another name now
    updateTab() {
        try {
            if (sessionStorage.getItem(tab_name)) this.#writeTab(this.#getSaved());
        } catch { /* it was not saved either */ }
    }

    // There is another graph, that was not changed yet
    forgetTab() {
        try {
            sessionStorage.removeItem(tab_name);
        } catch { /* it was not saved either */ }
    }

    schedule() {
        clearTimeout(this.#timer);
        this.#timer = setTimeout(() => this.#save(), DELAY);
    }

    forget() {
        try {
            localStorage.removeItem(name);
        } catch { /* it was not saved either */ }
    }

    #save() {
        clearTimeout(this.#timer);
        this.#timer = null;
        const saved = this.#getSaved();
        write(localStorage, name, saved.content);
        this.#writeTab(saved);
    }

    #writeTab(saved) {
        write(sessionStorage, tab_name, { address: getAddress(), ...saved });
    }
}

function write(storage, name, value) {
    try {
        storage.setItem(name, JSON.stringify(value));
    } catch (error) { // the browser does not allow it, or there is no space
        console.warn('The graph could not be saved in the browser', error);
    }
}
