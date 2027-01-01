// The last graph that was changed is kept in the browser, to get it back if the page is closed.
const name = 'ez-shader-editor.graph';
const DELAY = 1000;

export class Autosave {
    #getContent;
    #timer = null;

    constructor(getContent, signal) {
        this.#getContent = getContent;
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
        try {
            localStorage.setItem(name, JSON.stringify(this.#getContent()));
        } catch (error) { // the browser does not allow it, or there is no space
            console.warn('The graph could not be saved in the browser', error);
        }
    }
}
