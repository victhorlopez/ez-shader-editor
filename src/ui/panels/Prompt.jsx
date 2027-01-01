import { useState, useSyncExternalStore } from 'react';
import { useEditor } from '../useEditor.js';

const examples = [
    'Old stone with moss on the parts that look up',
    'Painted metal, with rust where the paint is broken',
    'Green glazed ceramic with fine cracks',
    'Lava that moves slowly between dark rocks',
    'Brushed gold with fingerprints',
];

const getRequest = (example) => `Make this material with the tools of the shader editor that is open: ${example}. Look at the preview and improve it until it looks right.`;

const help = 'https://github.com/victhorlopez/ez-shader-editor#making-materials-with-an-agent';

// A browser with WebMCP does not say if there is an agent, it is only known when it does something
function getState({ connection, actions }) {
    if (connection !== 'ready') return 'This browser can\'t give the editor to an agent. Open it in one that can:';
    if (actions.length) return 'An agent is using this editor.';
    return 'This browser is ready for an agent, but it has to be connected to this same browser. A chat in another app or in another tab can\'t see the editor.';
}

function CopyButton({ text, children }) {
    const [is_copied, setCopied] = useState(false);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch { // the browser does not allow it
            window.prompt('Copy this text', text);
        }
    };
    return <button type="button" className="shrink-0 cursor-pointer rounded-[3px] px-[8px] py-[3px] text-[11px]" onClick={copy}>{is_copied ? 'Copied' : children}</button>;
}

function Title({ children, action }) {
    return <div className="mt-[14px] mb-[6px] flex items-center justify-between border-b border-line pb-[4px] font-bold text-light">{children}{action}</div>;
}

function Action({ action }) {
    return <li className="border-b border-title py-[6px]">
        <div className={action.is_change ? 'text-light' : ''}>{action.text}</div>
        {action.error && <div className="mt-[2px] text-[#e0a070] wrap-anywhere">{action.error}</div>}
        {action.images.length > 0 && <div className="mt-[6px] flex flex-wrap gap-[6px]">
            {action.images.map(({ title, url }, i) => <figure key={i} className={`m-0 ${action.images.length === 1 ? 'w-full' : 'w-[78px]'}`}>
                <img src={url} alt={title} className="block w-full rounded-[3px]" />
                <figcaption className="overflow-hidden text-[10px] text-ellipsis whitespace-nowrap" title={title}>{title}</figcaption>
            </figure>)}
        </div>}
    </li>;
}

// How to connect an agent, and what it does in the graph
export function Prompt({ agent, hidden }) {
    const editor = useEditor();
    useSyncExternalStore(agent.subscribe, agent.getVersion);
    useSyncExternalStore(editor.history.subscribe, editor.history.getVersion);
    const { actions } = agent;
    const address = window.location.origin + window.location.pathname;
    return <div id="Prompt" className={`scroll-thin h-full overflow-auto px-[14px] pb-[14px] font-row text-[11px] leading-[1.5] text-text ${hidden ? 'hidden' : ''}`}>
        <Title>Make a material with your AI</Title>
        <p id="agent_state" className="my-[6px]">{getState(agent)}</p>
        <div id="agent_help">
            <p className="my-[6px]">With ChatGPT:</p>
            <ol className="my-[6px] pl-[18px]">
                <li>Open the ChatGPT app of your computer. The web page of ChatGPT can't do it</li>
                <li>Choose GPT-5.6 Sol or Terra. Luna can't use the tools of a page</li>
                <li>Open this page in the browser of the app</li>
                <li>Ask for a material in the chat that is next to it</li>
            </ol>
            <div className="flex items-center gap-[6px]">
                <code className="min-w-0 flex-1 overflow-hidden rounded-[3px] bg-title px-[6px] py-[3px] text-ellipsis whitespace-nowrap">{address}</code>
                <CopyButton text={address}>Copy</CopyButton>
            </div>
            <p className="my-[6px]">It also works with other agents that support WebMCP, like <a className="text-light! underline" href={help} target="_blank" rel="noreferrer">Claude Code</a>.</p>
        </div>

        {editor.copies.length > 0 && <>
            <Title>Graphs that the agent replaced</Title>
            <ul id="agent_copies" className="m-0 list-none p-0">{editor.copies.map(({ id, date, count }) => <li key={id} className="flex items-center justify-between gap-[8px] py-[3px]">
                <span>{new Date(date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}, {count} nodes</span>
                <button type="button" className="shrink-0 cursor-pointer rounded-[3px] px-[8px] py-[3px] text-[11px]" onClick={() => editor.restoreCopy(id)}>Restore</button>
            </li>)}</ul>
        </>}

        <Title>Ideas</Title>
        <ul className="m-0 list-none p-0">
            {examples.map((example) => <li key={example} className="flex items-center justify-between gap-[8px] py-[3px]">
                <span>{example}</span><CopyButton text={getRequest(example)}>Copy</CopyButton>
            </li>)}
        </ul>

        <Title action={actions.length > 0 && <span className="flex gap-[6px]">
            <button type="button" id="agent_undo" disabled={!editor.history.can_undo} className="cursor-pointer rounded-[3px] px-[8px] py-[2px] text-[11px] disabled:cursor-default disabled:opacity-40"
                title="Undo the last change of the graph" onClick={() => editor.history.undo()}>Undo</button>
            <button type="button" className="cursor-pointer rounded-[3px] px-[8px] py-[2px] text-[11px]" onClick={() => agent.forget()}>Clear list</button>
        </span>}>What the agent did</Title>
        {actions.length
            ? <ul id="agent_actions" className="m-0 list-none p-0">{actions.map((action) => <Action key={action.id} action={action} />)}</ul>
            : <p className="my-[6px]">Nothing yet. Each thing that it does is written here, and you can undo it.</p>}
    </div>;
}
