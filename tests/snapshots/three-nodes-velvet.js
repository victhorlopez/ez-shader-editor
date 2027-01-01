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
const material = new THREE.MeshPhysicalNodeMaterial();
const v_pos = positionWorld;
const v_local_pos = positionLocal;
let normal = negateOnBackSide(normalWorldGeometry);
const v_local_pos_ny = add(v_local_pos, dFdy(v_local_pos));
const v_local_pos_nx_ny = add(v_local_pos_ny, dFdx(v_local_pos_ny));
const v_local_pos_nx = add(v_local_pos, dFdx(v_local_pos));
const noise_Fibers = fractalNoise(add(mul(v_local_pos, 70.000), vec3(0.0, 0.0, 0.0)), 2.0);
const noise_Fibers_ny = fractalNoise(add(mul(v_local_pos_ny, 70.000), vec3(0.0, 0.0, 0.0)), 2.0);
const noise_Fibers_nx_ny = fractalNoise(add(mul(v_local_pos_nx_ny, 70.000), vec3(0.0, 0.0, 0.0)), 2.0);
const noise_Fibers_nx = fractalNoise(add(mul(v_local_pos_nx, 70.000), vec3(0.0, 0.0, 0.0)), 2.0);
const bump_Relief_x = cross(dFdy(v_pos), normal);
const bump_Relief_y = cross(normal, dFdx(v_pos));
const bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
const bump_Relief_slope = mul(sign(bump_Relief_det), add(mul(sub(noise_Fibers_nx, noise_Fibers), bump_Relief_x), mul(sub(noise_Fibers_ny, noise_Fibers), bump_Relief_y)));
const bump_Relief = normalize(sub(mul(abs(bump_Relief_det), normal), mul(bump_Relief_slope, 0.0008)));
normal = normalize(bump_Relief.xyz);
const vec4_Sheen = vec4(1.00000, 0.27491, 0.42278, 1.00000).toVar();
const float_Roughness = float(1.000).toVar();
const noise_Folds = fractalNoise(add(mul(v_local_pos, 4.000), vec3(0.0, 0.0, 0.0)), 3.0);
const gradient_Color_1 = sub(noise_Folds, 0.30000);
const gradient_Color_2 = div(gradient_Color_1, 0.40000);
const gradient_Color_3 = clamp(gradient_Color_2, 0.0, 1.0);
const gradient_Color = mix(vec4(0.02323, 0.00124, 0.00521, 1.00000), vec4(0.09291, 0.00334, 0.01760, 1.00000), gradient_Color_3);
const remap_Sheen_roughness_1 = sub(noise_Folds, 0.30000);
const remap_Sheen_roughness_2 = mul(remap_Sheen_roughness_1, 0.50000);
const remap_Sheen_roughness_3 = add(remap_Sheen_roughness_2, 0.25000);
const remap_Sheen_roughness = clamp(remap_Sheen_roughness_3, 0.25000, 0.45000);
material.colorNode = gradient_Color.xyz;
material.roughnessNode = float_Roughness;
material.sheenNode = vec4_Sheen.xyz;
material.sheenRoughnessNode = remap_Sheen_roughness;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space