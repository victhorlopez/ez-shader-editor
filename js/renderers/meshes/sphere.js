import { SphereGeometry } from 'three';

export function createGeometry() {
    return new SphereGeometry(0.5, 128, 128).rotateY(Math.PI);
}
