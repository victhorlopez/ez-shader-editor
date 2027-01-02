// Where the backend is. The gallery has a copy of this file, and its tests check that it is the same one.
//
// These are not secrets: everybody can read them in the page. The key only says which project it is, and the backend decides what
// each person can do. The secret key never goes in this repository.

// While it is empty, there are only the samples, without sign-in
const online = { url: '', key: '' };

// The one of ez-backend in this computer. Supabase gives the same key to all the local ones
export const local = { url: 'http://127.0.0.1:54321', key: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH' };

const CHOICE = 'ez-gallery.local';
const is_local_page = () => ['127.0.0.1', 'localhost'].includes(globalThis.location?.hostname);

// npm run dev:backend turns it on, and then the editor of the same address also uses the local one
export function setLocal(is_on) {
    if (is_on) localStorage.setItem(CHOICE, 'on');
    else localStorage.removeItem(CHOICE);
}

// {url, key, is_local}, or null if there is no backend
export function getBackend() {
    try {
        if (is_local_page() && localStorage.getItem(CHOICE)) return { ...local, is_local: true }; // it has no GitHub or Google
    } catch { /* the browser does not let the page use it */ }
    return online.url ? { ...online, is_local: false } : null;
}
