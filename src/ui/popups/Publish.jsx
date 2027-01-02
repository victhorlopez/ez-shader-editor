import { useEffect, useState } from 'react';
import { explain, licenses } from '../../../libs/ez-gallery/src/messages.js';
import { categories } from '../../../libs/ez-gallery/src/samples.js';
import { useEditor } from '../useEditor.js';
import { Popup } from './Popup.jsx';

const say = (error) => {
    if (!error.code) console.error(error);
    return explain(error);
};
const field = 'mt-[6px] w-full';

/**
 * The buttons to sign in, that go to another page and come back here
 *
 *   address      where to come back
 *   keeps_graph  if the graph has to be here when the person comes back
 *   onSignedIn   only for the local backend, that does not go to another page
 */
function SignInButtons({ address, keeps_graph, onSignedIn }) {
    const { gallery } = useEditor();
    const [error, setError] = useState('');
    const signIn = (provider) => gallery.signIn(provider, { address, keeps_graph }).then(() => gallery.is_local && onSignedIn(), (error) => setError(say(error)));
    return <>
        <div className="flex gap-[10px]">
            {gallery.is_local ? <button type="button" className="btn flex-1" onClick={() => signIn()}>Sign in as the test person</button> : <>
                <button type="button" className="btn flex-1" onClick={() => signIn('github')}>Continue with GitHub</button>
                <button type="button" className="btn flex-1" onClick={() => signIn('google')}>Continue with Google</button>
            </>}
        </div>
        {error && <div role="alert" className="text-danger">{error}</div>}
        <div className="text-text">Others only see the name of your profile, that you can change. Not your email or your real name.</div>
    </>;
}

const body = 'flex flex-col gap-[12px] px-[18px] pt-[2px] pb-[18px]';

// For a material of the gallery that was going to be opened
export function SignIn({ onClosed }) {
    return <Popup title="Sign in" width={450} height={240} onClosed={onClosed} footer={(close) => <button className="btn btn-quiet" onClick={close}>Not now</button>}>
        <div className={body}>
            <div>To open the materials of the gallery you have to sign in.</div>
            <SignInButtons address={location.href} onSignedIn={() => location.reload()} />
        </div>
    </Popup>;
}

// Draws a Blob
function Image({ blob }) {
    const [url, setUrl] = useState(null);
    useEffect(() => {
        const url = URL.createObjectURL(blob);
        setUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [blob]);
    return url && <img src={url} alt="How its card is seen" className="h-[140px] w-[140px] shrink-0 rounded-control bg-hover object-cover" />;
}

function Form({ person, origin, image, close }) {
    const editor = useEditor();
    const { gallery, files, document: { credits } } = editor;
    const is_own = origin?.author_id === person.id;
    const [is_update, setUpdate] = useState(is_own);
    const [card, setCard] = useState(() => ({
        title: is_own ? origin.title : files.saved_name || '',
        category: origin?.category || '',
        tags: origin?.tags.join(', ') || '',
        description: is_own ? origin.description : '',
        license: Object.keys(licenses).find((id) => licenses[id].label === credits.material?.license?.label) || 'CC-BY-4.0',
    }));
    const [saved, setSaved] = useState(null); // when only the image is missing
    const [is_waiting, setWaiting] = useState(false);
    const [error, setError] = useState('');

    // a remix has the license of where it comes from, see publish_creation in ez-backend
    const fixed_license = is_update || (origin && !is_own && origin.license !== 'CC0-1.0') ? origin.license : null;
    const license = fixed_license || card.license;
    const change = ({ target }) => setCard({ ...card, [target.name]: target.value });

    async function publish(event) {
        event.preventDefault();
        setWaiting(true);
        setError('');
        try {
            const { title, category, description } = card;
            const tags = card.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
            const result = saved || await gallery.save({ id: is_update ? origin.id : undefined, parent_id: origin?.id, title, category, description, tags, license }, is_own ? null : origin);
            setSaved(result);
            await gallery.finish(result, image, title.trim());
            close();
        } catch (error) {
            setError(say(error));
            setWaiting(false);
        }
    }

    return <form id="publish_form" className={body} onSubmit={publish}>
        {/* after it is saved, only the image can be tried again */}
        <fieldset disabled={is_waiting || !!saved} className="m-0 flex flex-col gap-[12px] border-0 p-0">
            {is_own && <div role="radiogroup" aria-label="What to publish" className="flex gap-[16px]">
                <label><input type="radio" checked={is_update} onChange={() => setUpdate(true)} /> A new version of “{origin.title}”</label>
                <label><input type="radio" checked={!is_update} onChange={() => setUpdate(false)} /> Another material</label>
            </div>}
            {origin && !is_own && <div>It is a remix of “{origin.title}” by {origin.author}, and its page says it.</div>}
            <div className="flex gap-[12px]">
                <Image blob={image} />
                <div className="flex min-w-0 flex-1 flex-col gap-[10px]">
                    <label>Title <input name="title" type="text" autoFocus required maxLength={80} autoComplete="off" value={card.title} onChange={change} className={field} /></label>
                    <label>Category <select name="category" required value={card.category} onChange={change} className={field}>
                        <option value="" disabled>Choose one</option>
                        {categories.map((name) => <option key={name}>{name}</option>)}
                    </select></label>
                </div>
            </div>
            <label>Tags, with commas <input name="tags" type="text" autoComplete="off" maxLength={260} placeholder="ice, cold, procedural" value={card.tags} onChange={change} className={field} /></label>
            <label>Description <textarea name="description" rows={3} maxLength={1000} value={card.description} onChange={change} className={`${field} resize-none`} /></label>
            <label>License <select name="license" disabled={!!fixed_license} value={license} onChange={change} className={field}>
                {Object.entries(licenses).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
            </select></label>
            <div className="text-text">{licenses[license]?.help} {is_update ? 'It can’t change, because others could be using it.' : fixed_license ? 'A remix keeps the license of its origin.' : ''}</div>
            <label><input type="checkbox" required /> I made it, or its license lets me share it</label>
        </fieldset>
        {error && <div role="alert" className="text-danger">{error}</div>}
    </form>;
}

// Why the graph can't be published, or null
function Refusal({ missing, has_mesh }) {
    if (!missing.length && !has_mesh) return null;
    return <div className={body} role="alert">
        {missing.length > 0 && <div>The gallery can only have the images that come with the editor. Change these ones to publish it:
            <ul className="m-0 mt-[4px] pl-[18px]">{missing.map((name) => <li key={name} className="wrap-anywhere">{name}</li>)}</ul></div>}
        {has_mesh && <div>The gallery can’t have your model. Choose another mesh in the preview to publish it.</div>}
    </div>;
}

// To share the graph in the gallery
export function Publish({ onClosed }) {
    const editor = useEditor();
    const { gallery } = editor;
    const [state, setState] = useState(null); // {person, origin, image, missing, has_mesh}
    const [error, setError] = useState('');

    async function load() {
        setError('');
        try {
            const { missing, has_mesh } = gallery.getGraph();
            const [about, image] = await Promise.all([gallery.prepare(), gallery.capture()]);
            setState({ ...about, image, missing, has_mesh });
        } catch (error) {
            setError(say(error));
        }
    }
    useEffect(() => { load(); }, []);

    const is_refused = state && (state.missing.length > 0 || state.has_mesh);
    const is_ready = state?.person && !is_refused;
    return <Popup title="Publish in the gallery" width={520} height={640} onClosed={onClosed} footer={(close) => <>
        <button type="button" className="btn btn-quiet" onClick={close}>Cancel</button>
        {error && <button type="button" className="btn" onClick={load}>Try again</button>}
        {is_ready && <button type="submit" form="publish_form" className="btn btn-main">Publish</button>}
    </>}>
        {(close) => {
            if (error) return <div className={body} role="alert">{error}</div>;
            if (!state) return <div className={body} role="status">Loading...</div>;
            if (is_refused) return <Refusal {...state} />;
            if (!state.person) return <div className={body}>
                <div>To publish you have to sign in. Your graph will be here when you come back.</div>
                <SignInButtons address={location.origin + location.pathname} keeps_graph onSignedIn={load} />
            </div>;
            return <Form {...state} close={close} />;
        }}
    </Popup>;
}
