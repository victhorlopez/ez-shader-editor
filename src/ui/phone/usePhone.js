import { useLayoutEffect, useState } from 'react';
import * as phone from './model.js';

// The layout for a small screen, or null if it is big. What it returns is explained in ../layout/desktop.jsx
export function usePhone(width, height) {
    const [state, setState] = useState(phone.initial);
    const is_phone = phone.isPhone(width, height);
    // for phone.css, also for what is outside of React
    useLayoutEffect(() => { document.documentElement.classList.toggle('phone', is_phone); }, [is_phone]);
    if (!is_phone) return null;

    const { sheet } = state;
    const areas = phone.measure(state, width, height);
    const is_details = sheet === 'Details';
    return {
        panels: {
            preview: { area: areas.preview },
            details: { area: is_details ? areas.sheet : null },
            center: { area: areas.center },
            side: { area: is_details ? null : areas.sheet },
        },
        center_tab: 'Graph',
        side_tab: sheet,
        is_graph_seen: !state.is_full,
        is_full_screen: state.is_full,
        toggleFullScreen: () => setState({ ...state, is_full: !state.is_full, sheet: null }),
        show: (tab) => setState({ ...state, sheet: tab }),
        onAdd: () => setState(phone.closeSheet(state)), // the node is under the sheet

        areas,
        sheet,
        is_tall: state.is_tall,
        toggleSheet: (tab) => setState(phone.toggleSheet(state, tab)),
        closeSheet: () => setState(phone.closeSheet(state)),
        moveSheet: (distance) => setState(phone.moveSheet(state, distance)),
        grip_limits: phone.getLimits(state, width, height),
        moveGrip: (distance) => setState(phone.moveGrip(state, distance, width, height)),
    };
}
