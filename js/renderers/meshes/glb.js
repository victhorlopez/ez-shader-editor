import { Box3, BufferAttribute, BufferGeometry, LoadingManager, Matrix3, MeshBasicMaterial, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A mesh of the file in the place where its scene has it, with the pose that it has without animations. The attributes can be
// small integers or be mixed in the same array, so they are written again.
function readMesh(mesh) {
    const { geometry, matrixWorld } = mesh;
    const { normal, uv } = geometry.attributes;
    const count = geometry.attributes.position.count;
    const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3), uvs = new Float32Array(count * 2);
    const normal_matrix = new Matrix3().getNormalMatrix(matrixWorld);
    const point = new Vector3(), direction = new Vector3(), origin = new Vector3();
    for (let i = 0; i < count; ++i) {
        mesh.getVertexPosition(i, point).applyMatrix4(matrixWorld).toArray(positions, i * 3);
        if (normal) {
            direction.fromBufferAttribute(normal, i);
            if (mesh.isSkinnedMesh) { // the bones move both ends of the normal
                origin.fromBufferAttribute(geometry.attributes.position, i);
                direction.add(origin);
                mesh.applyBoneTransform(i, direction).sub(mesh.applyBoneTransform(i, origin));
            }
            direction.applyMatrix3(normal_matrix).normalize().toArray(normals, i * 3);
        }
        if (uv) { // v goes down in these files
            uvs[i * 2] = uv.getX(i);
            uvs[i * 2 + 1] = 1 - uv.getY(i);
        }
    }
    const result = new BufferGeometry();
    result.setAttribute('position', new BufferAttribute(positions, 3));
    result.setAttribute('uv', new BufferAttribute(uvs, 2));
    const index = geometry.index ? Uint32Array.from({ length: geometry.index.count }, (_, i) => geometry.index.getX(i)) : Uint32Array.from({ length: count }, (_, i) => i);
    if (matrixWorld.determinant() < 0) for (let i = 0; i + 2 < index.length; i += 3) [index[i], index[i + 2]] = [index[i + 2], index[i]]; // it is mirrored
    result.setIndex(new BufferAttribute(index, 1));
    if (normal) result.setAttribute('normal', new BufferAttribute(normals, 3));
    else result.computeVertexNormals();
    return result;
}

// The shapes of a .glb as only one geometry, with its center at 0 and its longest side of 1. Its materials are not used
export async function parseGeometry(data) {
    const manager = new LoadingManager();
    manager.setURLModifier((url) => {
        if (!/^(data|blob):/.test(url)) throw new Error('It needs other files. Export it with everything inside');
        return url;
    });
    const loader = new GLTFLoader(manager);
    loader.register(() => ({ name: 'ONLY_SHAPES', loadMaterial: async () => new MeshBasicMaterial() })); // so its images are not read
    const { scene } = await loader.parseAsync(data, '').catch((error) => {
        const compression = /DRACO|Meshopt/i.exec(error.message);
        throw compression ? new Error(`It is compressed with ${compression[0].toLowerCase() === 'draco' ? 'Draco' : 'Meshopt'}. Export it again without compression`) : error;
    });
    scene.updateMatrixWorld(true);
    const meshes = [];
    scene.traverse((object) => { if (object.isMesh && object.geometry.attributes.position?.count) meshes.push(object); });
    if (!meshes.length) throw new Error('The .glb does not have a mesh');

    const geometries = meshes.map(readMesh);
    const geometry = geometries.length > 1 ? mergeGeometries(geometries) : geometries[0];
    if (!meshes.some((mesh) => mesh.geometry.attributes.uv)) geometry.deleteAttribute('uv');
    const box = new Box3().setFromBufferAttribute(geometry.attributes.position);
    const size = box.getSize(new Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    if (!(longest > 0 && Number.isFinite(longest))) throw new Error('The mesh of the .glb has no size');
    const center = box.getCenter(new Vector3());
    return geometry.translate(-center.x, -center.y, -center.z).scale(1 / longest, 1 / longest, 1 / longest);
}

export async function createGeometry(url, scale) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} could not be loaded`);
    return (await parseGeometry(await response.arrayBuffer())).scale(scale, scale, scale);
}
