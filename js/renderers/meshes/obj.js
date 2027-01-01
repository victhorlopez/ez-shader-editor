import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The content of an .obj as only one geometry
export function parseGeometry(text) {
    const geometries = [];
    new OBJLoader().parse(text).traverse(({ isMesh, geometry }) => { if (isMesh) geometries.push(geometry); });
    if (!geometries.length) throw new Error('The .obj does not have a mesh');
    // only what all the parts have can be merged
    const common = ['position', 'normal', 'uv'].filter((name) => geometries.every((geometry) => geometry.attributes[name]));
    for (const geometry of geometries) {
        geometry.clearGroups();
        for (const name of Object.keys(geometry.attributes)) if (!common.includes(name)) geometry.deleteAttribute(name);
    }
    const geometry = geometries.length > 1 ? mergeGeometries(geometries) : geometries[0];
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    return geometry;
}

export async function createGeometry(url, scale) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} could not be loaded`);
    return parseGeometry(await response.text()).scale(scale, scale, scale);
}
