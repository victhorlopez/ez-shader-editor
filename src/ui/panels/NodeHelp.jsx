import { LiteGraph } from '../../editor/libraries.js';
import { getDocsPage, getHelp, getInputName, getOutputName, isValue } from '../../editor/catalog.js';

function List({ title, rows }) {
    if (!rows.length) return null;
    return <>
        <div className="mt-[8px] font-bold text-light">{title}</div>
        <dl className="m-0">
            {rows.map(([name, text]) => <div key={name} className="mt-[3px]"><dt className="inline text-light">{name}</dt><dd className="m-0 inline">: {text}</dd></div>)}
        </dl>
    </>;
}

// What a node is for, under its properties
export function NodeHelp({ node }) {
    const { use, inputs, outputs, properties } = getHelp(node.type);
    if (!use) return null;
    const warnings = (node.graph?.getPortabilityWarnings() || []).filter((warning) => warning.node === node).map(({ reason }) => reason);
    const slots = (list, texts, getName) => (list || []).map((slot, i) => [getName(node, i), texts[i]?.[1]]).filter(([, text]) => text);
    return <div id="node_help" className="px-[12px] py-[10px] font-row text-[11px] leading-[1.45] text-text">
        <div className="font-bold text-light">{LiteGraph.registered_node_types[node.type].title}</div>
        <p className="my-[4px]">{use}.</p>
        {warnings.length > 0 && <div id="portability" className="my-[6px] rounded-[3px] border border-[#7a6a2a] px-[6px] py-[4px] text-[#e0cf90]">
            It works here, but only three.js can have it in this place. For engines like Unity or Unreal, {warnings.join(', and ')}.
        </div>}
        <List title="Inputs" rows={slots(node.inputs, inputs, getInputName)} />
        <List title="Outputs" rows={slots(node.outputs, outputs, getOutputName).filter((row, i) => isValue(node.outputs[i]))} />
        <List title="What can be changed" rows={Object.entries(properties).filter(([name]) => name in node.properties)} />
        <p className="mt-[8px] mb-0"><a href={`../docs/${getDocsPage(node.type)}`} target="_blank" className="text-accent">More in the documentation</a></p>
    </div>;
}
