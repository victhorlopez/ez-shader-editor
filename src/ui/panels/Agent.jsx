import { useSyncExternalStore } from 'react';
import { getRequest, ideas } from '../agents.js';
import { CopyButton } from '../controls/CopyButton.jsx';
import { useEditor } from '../useEditor.js';
import { usePopup } from '../popups/PopupProvider.jsx';

// A browser with WebMCP does not say if there is an agent, it is only known when it does something
function getState({ connection, actions }) {
    if (actions.length) return 'An agent is using this editor.';
    if (connection === 'ready') return 'No agent has used this editor yet. This browser is ready for one.';
    return 'No agent is connected. It can\'t use this browser, but it can open the editor in its own.';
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

// What the agent of the person does in the graph. How to connect it is in the popup AgentSetup
export function Agent({ agent, hidden }) {
    const editor = useEditor();
    useSyncExternalStore(agent.subscribe, agent.getVersion);
    useSyncExternalStore(editor.history.subscribe, editor.history.getVersion);
    const { actions } = agent;
    const popups = usePopup();
    return <div id="Agent" className={`scroll-thin h-full overflow-auto px-[14px] pb-[14px] font-row text-[11px] leading-[1.5] text-text ${hidden ? 'hidden' : ''}`}>
        <Title>Make a material with your AI</Title>
        <p className="my-[6px]">ChatGPT, Claude Code and other agents can build the material in this graph. You ask in their chat, and see here what they do.</p>
        <p id="agent_state" className="my-[6px]">{getState(agent)}</p>
        <button type="button" id="agent_connect" className="my-[4px] w-full cursor-pointer rounded-[3px] px-[8px] py-[7px] text-[12px]" onClick={() => popups.open('agent')}>How to connect your agent</button>

        {editor.files.copies.length > 0 && <>
            <Title>Graphs that the agent replaced</Title>
            <ul id="agent_copies" className="m-0 list-none p-0">{editor.files.copies.map(({ id, date, count }) => <li key={id} className="flex items-center justify-between gap-[8px] py-[3px]">
                <span>{new Date(date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}, {count} nodes</span>
                <button type="button" className="shrink-0 cursor-pointer rounded-[3px] px-[8px] py-[3px] text-[11px]" onClick={() => editor.files.restoreCopy(id)}>Restore</button>
            </li>)}</ul>
        </>}

        <Title>Ideas to paste in its chat</Title>
        <ul className="m-0 list-none p-0">
            {ideas.map((idea) => <li key={idea} className="flex items-center justify-between gap-[8px] py-[3px]">
                <span>{idea}</span><CopyButton text={getRequest(idea)} label={`Copy: ${idea}`}>Copy</CopyButton>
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
