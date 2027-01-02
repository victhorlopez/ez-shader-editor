/**
 * The only file that talks to the backend, see ez-backend. The editor also uses it, so it does not know about the pages.
 *
 * Everything can throw an ApiError. Its `code` is what the backend says, like `limit` or `sign_in`, or `offline` if there is no answer.
 */
import { createClient } from '@supabase/supabase-js';
import { cleanTags } from './tags.js';

const BUCKET = 'previews';

export class ApiError extends Error {
    constructor(code, details = '') {
        super(code);
        this.code = code;
        this.details = details;
    }
}

// `key` is the publishable one. Never the secret one: this runs in the browser of everybody
export function createApi({ url, key }) {
    const client = createClient(url, key, { db: { schema: 'api' }, auth: { flowType: 'pkce', storageKey: 'ez-gallery.session' } });
    const files = client.storage.from(BUCKET);

    async function call(name, args) {
        const { data, error, status } = await client.rpc(name, args);
        if (!error) return data;
        if (!status) throw new ApiError('offline');
        throw new ApiError(status === 401 ? 'sign_in' : error.message, error.details || '');
    }

    async function check(promise) {
        const { data, error } = await promise;
        if (error) throw new ApiError(error.status ? error.message : 'offline');
        return data;
    }

    const api = {
        // ---- The person

        // Calls it now and each time that somebody signs in or out, with {id, username, is_moderator} or null. Returns how to stop
        onPerson(callback) {
            let id; // the session is renewed each hour, and it is the same person
            let request = 0;
            const { data } = client.auth.onAuthStateChange((event, session) => {
                const next = session?.user.id ?? null;
                if (next === id) return;
                id = next;
                const current = ++request;
                // not inside of this function: the client is waiting for it
                setTimeout(async () => {
                    const person = next && await call('get_me').catch(() => null);
                    if (current !== request) return;
                    if (next && !person) id = undefined; // to ask again the next time
                    callback(person || null);
                });
            });
            return () => data.subscription.unsubscribe();
        },
        // Only once, for who does not have to know when it changes
        getPerson: () => new Promise((resolve) => {
            const stop = api.onPerson((person) => {
                stop();
                resolve(person);
            });
        }),
        // Goes to the page of `provider`, github or google, and comes back to `address`
        signIn: (provider, address) => check(client.auth.signInWithOAuth({ provider, options: { redirectTo: address } })),
        // Only in the local backend, where there are no providers
        signInForTests: (email, password) => check(client.auth.signInWithPassword({ email, password })),
        signUpForTests: (email, password) => check(client.auth.signUp({ email, password })),
        signOut: () => check(client.auth.signOut({ scope: 'local' })),
        rename: (username) => call('set_username', { username }),

        // ---- Materials

        listCards: ({ sort, period, category, author, search, page, tags, features, models } = {}) => call('list_cards', { sort, period, category, author, search, page, tags, features, models }),
        getCard: (id) => call('get_card', { id }),
        getGraph: (id, version) => call('get_graph', { id, version }),
        getProfile: (username) => call('get_profile', { username }),
        listMine: () => call('list_mine'),
        getImage: ({ author_id, image }) => (image ? files.getPublicUrl(`${author_id}/${image}.jpg`).data.publicUrl : null),

        // A new one, or another version with `id`. image is a Blob, WebP or JPEG. Returns what uploadImage needs: it is not seen until then
        publish({ id, title, description, category, tags, license, graph, parent_id }) {
            const card = { title, description, category, tags: cleanTags(tags || []), graph };
            return id ? call('update_creation', { id, ...card }) : call('publish_creation', { ...card, license, parent_id });
        },
        async uploadImage({ id, image_path }, image) {
            const { error } = await files.upload(image_path, image, { contentType: image.type, cacheControl: '86400' });
            if (error && String(error.statusCode) !== '409') throw new ApiError('no_image'); // 409 is that it is already there
            const old = await call('finish_image', { id });
            if (old) await files.remove([old]); // if it fails, it is only a file that nobody uses
        },
        async delete(id) {
            const image_path = await call('delete_creation', { id });
            if (image_path) await files.remove([image_path]);
        },

        // ---- What others do with them

        listLikes: (ids) => call('list_likes', { ids }),
        setLike: (creation_id, liked) => call('set_like', { creation_id, liked }),
        countView: (creation_id) => call('count_view', { creation_id }),
        report: (creation_id, reason, details) => call('report_creation', { creation_id, reason, details }),

        // ---- For moderators

        listReports: () => call('list_reports'),
        hide: (creation_id, hidden) => call('hide_creation', { creation_id, hidden }),
    };
    return api;
}
