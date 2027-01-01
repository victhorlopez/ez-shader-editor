import { PlaneGeometry } from 'three';

// Thin at the top, with its base at the bottom of the other meshes
export function createGeometry() {
    const blade = new PlaneGeometry(0.05, 0.6, 1, 24).translate(0, -0.2, 0);
    const { position, uv } = blade.attributes;
    for (let i = 0; i < position.count; ++i) position.setX(i, position.getX(i) * (1 - 0.9 * uv.getY(i)));
    return blade;
}
