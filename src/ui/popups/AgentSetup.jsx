import { useState } from 'react';
import { readChoice, saveChoice } from '../../editor/preferences.js';
import { getAgents } from '../agents.js';
import { CopyButton } from '../controls/CopyButton.jsx';
import { Popup } from './Popup.jsx';

function Step({ text, copy, is_code, link }) {
    return <li className="mb-[12px] pl-[4px]">
        {text}
        {copy && <div className="mt-[6px] flex items-start gap-[8px] rounded-[3px] border border-line bg-back p-[8px]">
            <div className={`min-w-0 flex-1 text-[12px] whitespace-pre-wrap text-bright select-text wrap-anywhere ${is_code ? 'font-mono' : ''}`}>{copy}</div>
            <CopyButton text={copy} label={`Copy: ${text}`}>Copy</CopyButton>
        </div>}
        {link && <div className="mt-[6px]"><a className="text-accent" href={link.url}>{link.label}</a> (only if the app is installed)</div>}
    </li>;
}

// How to connect the AI of the person, step by step
export function AgentSetup({ onClosed }) {
    const agents = getAgents();
    const [id, setId] = useState(() => readChoice('agent', Object.fromEntries(agents.map(({ id }) => [id, 1]))) || agents[0].id);
    const agent = agents.find((agent) => agent.id === id);
    const choose = (id) => {
        setId(id);
        saveChoice('agent', id);
    };
    return <Popup title="Use your AI agent" width={640} height={600} onClosed={onClosed}>
        <div id="agent_setup" className="mt-[44px] px-[10px] leading-[1.5]">
            <p className="mt-0 mb-[12px]">Ask your own AI for a material, and it builds it in the graph with nodes that you can change. The editor needs no key or account: you write in the chat of the agent, not here.</p>
            <div role="group" aria-label="Your agent" className="mb-[12px] flex gap-[6px]">
                {agents.map(({ id: other, name }) => <button key={other} type="button" aria-pressed={other === id} onClick={() => choose(other)}
                    className={`flex-1 cursor-pointer rounded-[3px] px-[6px] py-[7px] text-[12px] ${other === id ? 'bg-none! bg-accent! text-white!' : ''}`}>{name}</button>)}
            </div>
            <p className="my-[10px]"><b>You need</b> {agent.needs}.</p>
            <ol key={id} className="my-[10px] pl-[22px]">{agent.steps.map((step) => <Step key={step.text} {...step} />)}</ol>
            <ul className="my-[10px] pl-[22px] text-text">
                {agent.notes.map((note) => <li key={note}>{note}</li>)}
                <li>To continue a graph that is open here, press Copy link in Export and give it to the agent.</li>
            </ul>
        </div>
    </Popup>;
}
