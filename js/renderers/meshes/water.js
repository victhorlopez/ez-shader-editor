import { PlaneGeometry } from 'three';

export function createGeometry() {
    return new PlaneGeometry(3, 3, 150, 150).rotateX(-Math.PI / 2);
}
