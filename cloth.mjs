// Makes assets/meshes/cloth.obj: a square cloth that falls on a sphere, and stays there with its folds.
//
//   node cloth.mjs
//
// It is always the same one. Saved graphs depend on its shape, so run it only to change it.

import fs from 'node:fs';

const count = 72; // squares in each side
const side = 1.5; // the sphere and what hangs are as tall as the other meshes, from -0.5 to 0.5
const radius = 0.33;
const center = 0.17; // height of the sphere
const turn = 0.66; // of the cloth, so a corner is almost in front
const thickness = 0.006; // it has two sides, so its inside is seen without two_sided

const steps = 900;
const iterations = 24;
const gravity = 0.0001; // for each step
const damping = 0.98;
const friction = 0.35;

const row = count + 1;
const total = row * row;
const space = side / count;
const at = (x, y) => y * row + x;

// The same numbers each time. Without them it is so regular that it does not look like a cloth
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;

function simulate() {
    const now = new Float64Array(total * 3);
    const before = new Float64Array(total * 3);
    for (let y = 0; y < row; ++y) for (let x = 0; x < row; ++x) {
        const [a, b] = [(x / count - 0.5) * side, (y / count - 0.5) * side];
        const i = at(x, y) * 3;
        now[i] = a * Math.cos(turn) - b * Math.sin(turn);
        now[i + 1] = center + radius + 0.01 + random() * 0.004;
        now[i + 2] = a * Math.sin(turn) + b * Math.cos(turn);
    }
    before.set(now);

    // [a, b, distance, how strong]: the threads, the diagonals, and every two squares so that it does not fold like paper
    const links = [];
    const link = (x, y, dx, dy, strength) => {
        if (x + dx >= 0 && x + dx < row && y + dy < row) links.push([at(x, y) * 3, at(x + dx, y + dy) * 3, Math.hypot(dx, dy) * space, strength]);
    };
    for (let y = 0; y < row; ++y) for (let x = 0; x < row; ++x) {
        link(x, y, 1, 0, 1);
        link(x, y, 0, 1, 1);
        link(x, y, 1, 1, 0.01);
        link(x, y, -1, 1, 0.01);
        link(x, y, 2, 0, 0.005);
        link(x, y, 0, 2, 0.005);
    }

    const separate = (a, b, distance, strength, only_closer) => {
        const x = now[b] - now[a], y = now[b + 1] - now[a + 1], z = now[b + 2] - now[a + 2];
        const length = Math.sqrt(x * x + y * y + z * z) || 1e-9; // Math.hypot is much slower
        if (only_closer && length >= distance) return;
        const move = (length - distance) / length * 0.5 * strength;
        now[a] += x * move; now[a + 1] += y * move; now[a + 2] += z * move;
        now[b] -= x * move; now[b + 1] -= y * move; now[b + 2] -= z * move;
    };

    // The points that are close but not neighbors: the cloth does not go through itself
    const apart = space * 0.9;
    const findClose = () => {
        const reach = apart * 1.3;
        const cells = new Map();
        const pairs = [];
        const key = (x, y, z) => (x + 500) * 1e6 + (y + 500) * 1e3 + z + 500;
        for (let i = 0; i < total; ++i) {
            const [x, y, z] = [0, 1, 2].map((axis) => Math.floor(now[i * 3 + axis] / reach));
            for (let dx = -1; dx < 2; ++dx) for (let dy = -1; dy < 2; ++dy) for (let dz = -1; dz < 2; ++dz) {
                for (const other of cells.get(key(x + dx, y + dy, z + dz)) || []) {
                    const near = Math.max(Math.abs(i % row - other % row), Math.abs(Math.floor(i / row) - Math.floor(other / row)));
                    if (near > 2) pairs.push([i * 3, other * 3]);
                }
            }
            const cell = key(x, y, z);
            if (cells.has(cell)) cells.get(cell).push(i);
            else cells.set(cell, [i]);
        }
        return pairs;
    };

    for (let step = 0; step < steps; ++step) {
        for (let i = 0; i < total * 3; ++i) {
            const speed = (now[i] - before[i]) * damping;
            before[i] = now[i];
            now[i] += speed - (i % 3 === 1 ? gravity : 0);
        }
        const pairs = findClose();
        for (let k = 0; k < iterations; ++k) {
            for (const link of links) separate(link[0], link[1], link[2], link[3], false);
            for (const pair of pairs) separate(pair[0], pair[1], apart, 1, true);
            for (let i = 0; i < total * 3; i += 3) {
                const x = now[i], y = now[i + 1] - center, z = now[i + 2];
                const length = Math.sqrt(x * x + y * y + z * z);
                if (length >= radius) continue;
                const out = radius / length;
                now[i] = x * out; now[i + 1] = y * out + center; now[i + 2] = z * out;
                for (let axis = 0; axis < 3; ++axis) now[i + axis] += (before[i + axis] - now[i + axis]) * friction / iterations;
            }
        }
    }
    return now;
}

// Towards the outside of the sphere
function getNormals(points) {
    const normals = new Float64Array(total * 3);
    for (let y = 0; y < row; ++y) for (let x = 0; x < row; ++x) {
        const difference = (a, b) => [0, 1, 2].map((axis) => points[b * 3 + axis] - points[a * 3 + axis]);
        const u = difference(at(Math.max(x - 1, 0), y), at(Math.min(x + 1, count), y));
        const v = difference(at(x, Math.max(y - 1, 0)), at(x, Math.min(y + 1, count)));
        const normal = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
        const length = Math.hypot(...normal);
        normals.set(normal.map((value) => value / length), at(x, y) * 3);
    }
    return normals;
}

function write(points) {
    const normals = getNormals(points);
    const text = (values, digits) => values.map((value) => String(Number(value.toFixed(digits))).replace(/^(-?)0\./, '$1.')).join(' ');
    const lines = ['# A cloth on a sphere, made with cloth.mjs of ez-shader-editor'];
    const [positions, directions, uvs, faces] = [[], [], [], []];
    for (const face of [1, -1]) for (let i = 0; i < total; ++i) {
        const [point, normal] = [points, normals].map((values) => [...values.subarray(i * 3, i * 3 + 3)]);
        positions.push(`v ${text(point.map((value, axis) => value + normal[axis] * face * thickness / 2), 5)}`);
        directions.push(`vn ${text(normal.map((value) => value * face), 3)}`);
    }
    for (let y = 0; y < row; ++y) for (let x = 0; x < row; ++x) uvs.push(`vt ${text([x / count, 1 - y / count], 4)}`);
    const add = (corners) => faces.push(`f ${corners.map(([i, face]) => `${i + face * total + 1}/${i + 1}/${i + face * total + 1}`).join(' ')}`);
    for (let y = 0; y < count; ++y) for (let x = 0; x < count; ++x) {
        const corners = [at(x, y), at(x, y + 1), at(x + 1, y + 1), at(x + 1, y)];
        add(corners.map((i) => [i, 0]));
        add(corners.toReversed().map((i) => [i, 1]));
    }
    // the edge, between the two sides
    for (let i = 0; i < count; ++i) {
        for (const [a, b] of [[at(i + 1, 0), at(i, 0)], [at(i, count), at(i + 1, count)], [at(0, i), at(0, i + 1)], [at(count, i + 1), at(count, i)]]) {
            add([[a, 0], [a, 1], [b, 1], [b, 0]]);
        }
    }
    return [...lines, ...positions, ...uvs, ...directions, ...faces, ''].join('\n');
}

const points = simulate();
fs.writeFileSync(new URL('assets/meshes/cloth.obj', import.meta.url), write(points));
const heights = points.filter((_, i) => i % 3 === 1);
console.log(`cloth: from ${Math.min(...heights).toFixed(3)} to ${Math.max(...heights).toFixed(3)}`);
