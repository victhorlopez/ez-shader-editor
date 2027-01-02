import { Popup } from './Popup.jsx';

/**
 * What is not in the link of a graph, before it is copied, or the link itself if the browser did not let the page copy it.
 *
 *   link     what createLink of the editor returns
 *   is_left  if it has to be copied by hand
 *   onCopy   called with the link when the person wants it, not needed with is_left
 */
export function Share({ link, is_left, onCopy, onClosed }) {
    const { url, missing, has_mesh } = link;
    return <Popup title="Share" width={450} height={260} onClosed={onClosed} footer={(close) => is_left ? <button onClick={close}>Close</button> : <>
        <button autoFocus onClick={() => { close(); onCopy(link); }}>Copy Link</button>
        <button onClick={close}>Cancel</button>
    </>}>
        <div id="share" className="mt-[44px] mb-[48px] flex flex-col gap-[10px] px-[10px]">
            {missing.length > 0 && <div>
                These images are not in the link, because they do not come with the editor. They will be seen as a plain texture:
                <ul className="m-0 mt-[4px] pl-[18px]">{missing.map((name) => <li key={name} className="wrap-anywhere">{name}</li>)}</ul>
            </div>}
            {has_mesh && <div>Your mesh is not in the link, it will be seen on a sphere.</div>}
            {is_left && <label>The browser did not let the page copy the link. Copy it from here:
                <input id="share_link" readOnly autoFocus value={url} onFocus={({ target }) => target.select()}
                    className="mt-[6px] box-border w-full rounded-[3px] border border-line bg-back px-[6px] py-[4px] text-light" /></label>}
        </div>
    </Popup>;
}
