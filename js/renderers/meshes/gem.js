import { BufferAttribute, BufferGeometry, Plane, Vector3 } from 'three';

// A brilliant cut with a diameter of 1. The node Gem follows the light between these same sides, so they can't be changed only here:
// they are also in src/targets/gem.js of ez-node-shaderlib.
const girdle = 0.16; // the height of its widest part
const radius = 0.5;
const table = 0.285; // from the center to the sides of the flat top

function getPlanes() {
    const radians = Math.PI / 180;
    const corner = table / Math.cos(Math.PI / 8);
    const top = girdle + (radius - corner) * Math.tan(34.5 * radians);
    const planes = [new Plane(new Vector3(0, 1, 0), -top)];
    // eight sides with an angle from the vertical, that go through a point. `turn` is in eighths of a turn
    const add = (turn, angle, x, y) => {
        const [width, height] = [Math.sin(angle * radians), Math.cos(angle * radians)];
        for (let i = 0; i < 8; ++i) {
            const around = (i + turn) * Math.PI / 4;
            planes.push(new Plane(new Vector3(Math.cos(around) * width, height, Math.sin(around) * width), -(x * width + y * height)));
        }
    };
    add(0, 34.5, radius, girdle); // crown
    add(0.5, 22, table, top); // stars, around the table
    add(0, 180 - 40.8, radius, girdle - 0.02); // pavilion
    for (const turn of [0.25, 0.75]) {
        add(turn, 41, radius * 0.985, girdle);
        add(turn, 90, radius * 0.975, 0); // girdle
        add(turn, 180 - 42.2, radius * 0.985, girdle - 0.02);
    }
    return planes;
}

// What is left of a large square in the plane, after cutting it with the other ones
function getSide(plane, planes) {
    const { normal } = plane;
    const x = new Vector3(0, 1, 0).cross(normal);
    if (x.lengthSq() < 0.001) x.set(1, 0, 0);
    x.normalize();
    const y = normal.clone().cross(x);
    const center = plane.coplanarPoint(new Vector3());
    let points = [[-2, -2], [2, -2], [2, 2], [-2, 2]].map(([a, b]) => center.clone().addScaledVector(x, a).addScaledVector(y, b));
    for (const other of planes) {
        if (other === plane) continue;
        points = points.flatMap((point, i) => {
            const next = points[(i + 1) % points.length];
            const [here, there] = [other.distanceToPoint(point), other.distanceToPoint(next)];
            const kept = here <= 0 ? [point] : [];
            return here <= 0 === there <= 0 ? kept : [...kept, point.clone().lerp(next, here / (here - there))];
        });
    }
    return points;
}

export function createGeometry() {
    const planes = getPlanes();
    const [positions, normals, uvs] = [[], [], []];
    for (const plane of planes) {
        const points = getSide(plane, planes);
        for (let i = 2; i < points.length; ++i) {
            for (const point of [points[0], points[i - 1], points[i]]) {
                positions.push(...point);
                normals.push(...plane.normal);
                uvs.push(point.x + 0.5, 0.5 - point.z); // from above
            }
        }
    }
    const geometry = new BufferGeometry();
    for (const [name, values, size] of [['position', positions, 3], ['normal', normals, 3], ['uv', uvs, 2]]) {
        geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
    }
    return geometry;
}
