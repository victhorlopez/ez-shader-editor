import { Icon } from '../controls/Icon.jsx';
import { useGraphTabs } from '../graphTabs.js';

// The buttons for what can be seen in the same place: [{id, title, is_active, error, show()}]
export function ViewSwitch({ id, views }) {
    return <div id={id} role="group" aria-label="View" className="segments">
        {views.map(({ id, title, is_active, error, show }) => <button key={id} type="button" aria-pressed={is_active} onClick={show}>
            {title}{error && <Icon name="error" size={14} label="It has an error" className="text-danger" />}
        </button>)}
    </div>;
}

// Which graph is seen, over it. It is for the phones, that have the code in another place
export function GraphSwitch() {
    return <ViewSwitch id="graph_switch" views={useGraphTabs()} />;
}
