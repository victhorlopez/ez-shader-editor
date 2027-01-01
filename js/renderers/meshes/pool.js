import { DoubleSide, Group, IcosahedronGeometry, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three';

// What is under the water: sand that goes from the shore to the deep part, and some rocks
export function createPool() {
    const pool = new Group();
    const sand = new PlaneGeometry(3, 3, 60, 60).rotateX(-Math.PI / 2);
    const { position } = sand.attributes;
    const getHeight = (x, z) => 0.1 - 0.35 * (z + 1.5) + 0.05 * Math.sin(x * 4 + z * 2) + 0.03 * Math.sin(z * 9 - x * 5);
    for (let i = 0; i < position.count; ++i) position.setY(i, getHeight(position.getX(i), position.getZ(i)));
    sand.computeVertexNormals();
    pool.add(new Mesh(sand, new MeshLambertMaterial({ color: 0xd9c08c, side: DoubleSide })));
    const rocks = [[-0.9, -0.7, 0.24], [0.75, -0.3, 0.2], [-0.3, 0.1, 0.16], [0.35, 0.6, 0.26], [-0.95, 0.8, 0.3], [1.1, -1.1, 0.13]];
    rocks.forEach(([x, z, size], i) => {
        const rock = new Mesh(new IcosahedronGeometry(size, 1), new MeshLambertMaterial({ color: [0x8a5a44, 0x6f7378, 0xa8443a][i % 3], flatShading: true }));
        rock.position.set(x, getHeight(x, z) + size * 0.3, z);
        rock.rotation.set(i, i * 2, 0);
        pool.add(rock);
    });
    return pool;
}
