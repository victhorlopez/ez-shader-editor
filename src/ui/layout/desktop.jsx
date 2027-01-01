import { useState } from 'react';
import { useGraphTabs } from '../graphTabs.js';
import { TopBar } from '../panels/TopBar.jsx';
import * as layouts from './model.js';
import { Strip } from './Panel.jsx';
import { Splitter } from './Splitter.jsx';

const titles = { Details: 'Node Details' };

/**
 * The columns of a big screen. This and usePhone return the same, that is all that the App knows about a layout:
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
    const [layout, setLayout] = useState(layouts.initial);
    const [center_tab, setCenterTab] = useState('Graph');
    const graphs = useGraphTabs();
    const areas = layouts.measure(layout, width, height);

    function getPanel(id) {
        const group = layout.groups[id];
        return {
            area: areas.groups[id],
            active: group.active,
            onSelect: (tab) => setLayout(layouts.activate(layout, id, tab)),
            tabs: group.tabs.filter((tab) => !group.minimized.includes(tab)).map((tab) => ({
                id: tab, title: titles[tab] || tab, onClose: () => setLayout(layouts.minimize(layout, id, tab)),
            })),
        };
    }

    return {
        panels: {
            preview: getPanel('preview'),
            details: getPanel('details'),
            side: getPanel('side'),
            center: {
                area: areas.center,
                active: center_tab === 'Code' ? 'Code' : graphs.find(({ is_active }) => is_active).id,
                onSelect: (id) => {
                    setCenterTab(id === 'Code' ? 'Code' : 'Graph');
                    graphs.find((graph) => graph.id === id)?.show();
                },
                tabs: [...graphs, { id: 'Code', title: 'Code' }],
            },
        },
        center_tab,
        side_tab: layout.groups.side.active,
        is_graph_seen: center_tab === 'Graph' && !layout.full_screen,
        is_full_screen: !!layout.full_screen,
        toggleFullScreen: () => setLayout(layouts.toggleFullScreen(layout)),
        show: (tab) => setLayout(layouts.show(layout, 'side', tab)),
        onAdd: () => {},

        strips: Object.entries(areas.strips).map(([column, area]) => ({
            side: column,
            area,
            tabs: layout.columns[column].groups.toReversed().flatMap((id) => layout.groups[id].minimized.toSorted().map((tab) => ({
                id: tab, title: titles[tab] || tab, onRestore: () => setLayout(layouts.restore(layout, id, tab)),
            }))),
        })),
        splitters: areas.splitters.map(({ id, horizontal, ...area }) => ({
            id, area, horizontal,
            limits: layouts.getLimits(layout, id, width, height),
            onMove: (distance) => setLayout(layouts.moveSplitter(layout, id, distance, width, height)),
        })),
    };
}

export function DesktopFrame({ layout }) {
    return <>
        <TopBar />
        {layout.strips.map((strip) => <Strip key={strip.side} {...strip} />)}
        {layout.splitters.map((splitter) => <Splitter key={splitter.id} {...splitter} />)}
    </>;
}
