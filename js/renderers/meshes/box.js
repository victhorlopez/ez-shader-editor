import { BoxGeometry } from 'three';

export function createGeometry() {
    const geometry = new BoxGeometry(1, 1, 1);
    const { uv } = geometry.attributes;
    for (let i = 12; i < 16; ++i) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i)); // the bottom is turned around
    return geometry;
}
