const noiseGradient = Fn(([position]) => {
    const p = fract(position.mul(vec3(0.1031, 0.1030, 0.0973))).toVar();
    p.addAssign(dot(p, p.yxz.add(33.33)));
    return fract(p.xxy.add(p.yxx).mul(p.zyx)).mul(2.0).sub(1.0);
}, { position: 'vec3', return: 'vec3' });
const gradientNoise = Fn(([p]) => {
    const i = floor(p).toVar();
    const f = fract(p).toVar();
    const u = f.mul(f).mul(f).mul(f.mul(f.mul(6.0).sub(15.0)).add(10.0)).toVar();
    const corner = (x, y, z) => dot(noiseGradient(i.add(vec3(x, y, z))), f.sub(vec3(x, y, z)));
    const side = (z) => mix(mix(corner(0, 0, z), corner(1, 0, z), u.x), mix(corner(0, 1, z), corner(1, 1, z), u.x), u.y);
    return mix(side(0), side(1), u.z);
}, { p: 'vec3', return: 'float' });
const fractalNoise = (p, octaves) => {
    let sum = float(0.0), total = 0, amplitude = 1;
    for (let i = 0; i < octaves; i++) {
        sum = sum.add(gradientNoise(p).mul(amplitude));
        total += amplitude;
        amplitude *= 0.5;
        p = p.mul(2.0).add(17.3);
    }
    return clamp(sum.mul(0.9 / total).add(0.5), 0.0, 1.0);
};
const material = new THREE.MeshStandardNodeMaterial();
const v_pos = positionWorld;
const v_local_pos = positionLocal;
let normal = negateOnBackSide(normalWorldGeometry);
const v_local_pos_ny = add(v_local_pos, dFdy(v_local_pos));
const v_local_pos_nx_ny = add(v_local_pos_ny, dFdx(v_local_pos_ny));
const v_local_pos_nx = add(v_local_pos, dFdx(v_local_pos));
const noise_Grain_nx = fractalNoise(add(mul(v_local_pos_nx, 45.000), vec3(0.0, 0.0, 0.0)), 2.0);
const noise_Grain = fractalNoise(add(mul(v_local_pos, 45.000), vec3(0.0, 0.0, 0.0)), 2.0);
const noise_Grain_nx_ny = fractalNoise(add(mul(v_local_pos_nx_ny, 45.000), vec3(0.0, 0.0, 0.0)), 2.0);
const noise_Grain_ny = fractalNoise(add(mul(v_local_pos_ny, 45.000), vec3(0.0, 0.0, 0.0)), 2.0);
const bump_Relief_x = cross(dFdy(v_pos), normal);
const bump_Relief_y = cross(normal, dFdx(v_pos));
const bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
const bump_Relief_slope = mul(sign(bump_Relief_det), add(mul(sub(noise_Grain_nx, noise_Grain), bump_Relief_x), mul(sub(noise_Grain_ny, noise_Grain), bump_Relief_y)));
const bump_Relief = normalize(sub(mul(abs(bump_Relief_det), normal), mul(bump_Relief_slope, 0.0020)));
normal = normalize(bump_Relief.xyz);
const vec4_Base = vec4(0.68658, 0.03565, 0.02323, 1.00000).toVar();
const remap_Roughness_1 = sub(noise_Grain, 0.30000);
const remap_Roughness_2 = mul(remap_Roughness_1, 0.30000);
const remap_Roughness_3 = add(remap_Roughness_2, 0.30000);
const remap_Roughness = clamp(remap_Roughness_3, 0.30000, 0.42000);
material.colorNode = vec4_Base.xyz;
material.roughnessNode = remap_Roughness;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space