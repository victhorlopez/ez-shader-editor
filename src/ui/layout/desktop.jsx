import { useState } from 'react';
import { readChoice, saveChoice } from '../../editor/preferences.js';
import { useGraphTabs } from '../graphTabs.js';
import { TopBar } from '../panels/TopBar.jsx';
import * as layouts from './model.js';
import { Rail, tabs } from './Rail.jsx';
import { Splitter } from './Splitter.jsx';

const CLOSED = 'closed';

// The drawer is as the person left it in the last visit
function readLayout() {
    const tab = readChoice('drawer', Object.fromEntries([...tabs.map(({ id }) => id), CLOSED].map((id) => [id, 1])));
    return tab ? { ...layouts.initial, tab: tab === CLOSED ? null : tab } : layouts.initial;
}

/**
 * The panels of a big screen. This and usePhone return the same, that is all that the App knows about a layout:
 *
 *   panels          the props of each Panel: preview, details, center and side
 *   center_tab      Graph or Code. Which one of the two graphs is seen is in the editor, see graphTabs.js
 *   side_tab        which one of the panels of `side` is seen
 *   is_graph_seen
 *   is_full_screen  only the preview, without the graph
 *   show(tab)       opens a tab of `side`
 *   onAdd()         when a node was added from the palette
 *
 * The rest is for its frame, that is what goes around the panels.
 */
export function useDesktop(width, height) {
    const [layout, setLayout] = useState(readLayout);
    const [center_tab, setCenterTab] = useState('Graph');
    const graphs = useGraphTabs();
    const areas = layouts.measure(layout, width, height);

    function change(next) {
        setLayout(next);
        if (!next.full_screen) saveChoice('drawer', next.tab || CLOSED);
    }

    return {
        panels: { preview: { area: areas.preview }, details: { area: areas.details }, side: { area: areas.side }, center: { area: areas.center } },
        center_tab,
        side_tab: layout.tab,
        is_graph_seen: center_tab === 'Graph' && !layout.full_screen,
        is_full_screen: !!layout.full_screen,
        toggleFullScreen: () => change(layouts.toggleFullScreen(layout)),
        show: (tab) => change(layouts.show(layout, tab)),
        onAdd: () => {},

        rail: { area: areas.rail, active: layout.tab, onToggle: (tab) => change(layouts.toggle(layout, tab)) },
        views: [
            ...graphs.map(({ show, is_active, ...graph }) => ({ ...graph, is_active: is_active && center_tab === 'Graph', show: () => { setCenterTab('Graph'); show(); } })),
            { id: 'code', title: 'Code', is_active: center_tab === 'Code', show: () => setCenterTab('Code') },
        ],
        splitters: areas.splitters.map(({ id, horizontal, ...area }) => ({
            id, area, horizontal,
            limits: layouts.getLimits(layout, id, width, height),
            onMove: (distance) => setLayout(layouts.moveSplitter(layout, id, distance, width, height)),
        })),
    };
}

export function DesktopFrame({ layout }) {
    return <>
        <TopBar views={layout.is_full_screen ? [] : layout.views} />
        <Rail {...layout.rail} />
        {layout.splitters.map((splitter) => <Splitter key={splitter.id} {...splitter} />)}
    </>;
}
