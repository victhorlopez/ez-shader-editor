import { categories } from '../../../theme.config.mjs';
import { LiteGraph } from '../../editor/libraries.js';
import { getDocsPage, getHelp } from '../../editor/catalog.js';
import { Icon } from '../controls/Icon.jsx';

// Only what it is. The rest is in the documentation, and in the names of its properties and its inputs when the mouse is over them
const SHORT = 30; // characters. A first sentence like "An image" does not say enough

function getStart(text) {
    const [first, second] = text.replace(/\.$/, '').split(/\.\s+/);
    return first.length < SHORT && second ? `${first}. ${second}.` : `${first}.`;
}

// What a node is, over its properties
export function NodeHelp({ node }) {
    const { use } = getHelp(node.type);
    const warnings = (node.graph?.getPortabilityWarnings() || []).filter((warning) => warning.node === node).map(({ reason }) => reason);
    return <div id="node_help" className="border-b border-line px-[14px] pt-[12px] pb-[11px]">
        <div className="flex items-center gap-[8px]">
            <span className="h-[8px] w-[8px] shrink-0 rounded-full" style={{ background: categories[node.type.split('/')[0]] }} />
            <h2 className="m-0 min-w-0 flex-1 truncate text-title font-semibold text-bright">{LiteGraph.registered_node_types[node.type].title}</h2>
            {use && <a href={`../docs/${getDocsPage(node.type)}`} target="_blank" title="Its page in the documentation"
                className="flex shrink-0 items-center gap-[4px] text-small text-text no-underline hover:text-accent">Docs<Icon name="external" size={12} /></a>}
        </div>
        {use && <p className="mt-[4px] mb-0 text-small text-text">{getStart(use)}</p>}
        {warnings.length > 0 && <div id="portability" className="mt-[8px] rounded-control bg-warning-back px-[10px] py-[7px] text-small text-warning">
            It works here, but only three.js can have it in this place. For engines like Unity or Unreal, {warnings.join(', and ')}.
        </div>}
    </div>;
}
