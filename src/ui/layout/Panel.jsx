// A panel. Without an area it is hidden, but what it has inside is not lost. `area` is {x, y, width, height}, and z if it goes over other ones
export function Panel({ area, className = '', onDrop, children }) {
    const style = area ? { left: area.x, top: area.y, width: area.width, height: area.height, zIndex: area.z } : { display: 'none' };
    return <div className={`panel absolute z-120 overflow-hidden border-line bg-panel ${className}`} style={style} onDragOver={onDrop && ((event) => event.preventDefault())} onDrop={onDrop}>{children}</div>;
}
