import { useGraphTabs } from '../graphTabs.js';

// Which graph is seen, where there is no place for the tabs
export function GraphSwitch() {
    return <div id="graph_switch" role="group" aria-label="Graph">
        {useGraphTabs().map(({ id, title, is_active, error, show }) => <button key={id} type="button" aria-pressed={is_active} onClick={show}>
            {title.replace(' Graph', '')}{error && <i className="fa fa-exclamation-circle" role="img" aria-label="It has an error" />}
        </button>)}
    </div>;
}
