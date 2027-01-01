// The graphs that an agent replaced with another one, kept in the browser. The one of autosave.js is always the last, so it is not enough.
const name = 'ez-shader-editor.replaced';
const LIMIT = 5;

export class Copies {
    list = []; // the last one first: {id, date, count, content}

    constructor() {
        try {
            const list = JSON.parse(localStorage.getItem(name));
            if (Array.isArray(list)) this.list = list.filter((copy) => copy?.content && typeof copy.content === 'object' && Number.isFinite(copy.date)).slice(0, LIMIT);
        } catch { /* there are none */ }
    }

    // A graph with only its Output is not worth it
    add(content) {
        const count = content.nodes.length;
        if (count < 2) return;
        const text = JSON.stringify(content);
        const others = this.list.filter((copy) => JSON.stringify(copy.content) !== text);
        const date = Date.now();
        this.list = [{ id: Math.max(date, (this.list[0]?.id || 0) + 1), date, count, content: JSON.parse(text) }, ...others].slice(0, LIMIT);
        try {
            localStorage.setItem(name, JSON.stringify(this.list));
        } catch (error) { // they are still there until the page is closed
            console.warn('The replaced graph could not be saved in the browser', error);
        }
    }
}
