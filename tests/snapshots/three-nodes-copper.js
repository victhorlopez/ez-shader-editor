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
const noise_Stains = fractalNoise(add(mul(v_local_pos, 5.000), vec3(0.0, 0.0, 0.0)), 5.0);
const noise_Stains_nx = fractalNoise(add(mul(v_local_pos_nx, 5.000), vec3(0.0, 0.0, 0.0)), 5.0);
const noise_Stains_ny = fractalNoise(add(mul(v_local_pos_ny, 5.000), vec3(0.0, 0.0, 0.0)), 5.0);
const noise_Stains_nx_ny = fractalNoise(add(mul(v_local_pos_nx_ny, 5.000), vec3(0.0, 0.0, 0.0)), 5.0);
const float_Patina_mask_in0 = float(0.530).toVar();
const float_Patina_mask_in1 = float(0.620).toVar();
const smoothstep_Patina_mask_nx_ny = smoothstep(float_Patina_mask_in0, float_Patina_mask_in1, noise_Stains_nx_ny);
const smoothstep_Patina_mask_nx = smoothstep(float_Patina_mask_in0, float_Patina_mask_in1, noise_Stains_nx);
const smoothstep_Patina_mask_ny = smoothstep(float_Patina_mask_in0, float_Patina_mask_in1, noise_Stains_ny);
const smoothstep_Patina_mask = smoothstep(float_Patina_mask_in0, float_Patina_mask_in1, noise_Stains);
const bump_Relief_x = cross(dFdy(v_pos), normal);
const bump_Relief_y = cross(normal, dFdx(v_pos));
const bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
const bump_Relief_slope = mul(sign(bump_Relief_det), add(mul(sub(smoothstep_Patina_mask_nx, smoothstep_Patina_mask), bump_Relief_x), mul(sub(smoothstep_Patina_mask_ny, smoothstep_Patina_mask), bump_Relief_y)));
const bump_Relief = normalize(sub(mul(abs(bump_Relief_det), normal), mul(bump_Relief_slope, 0.0060)));
normal = normalize(bump_Relief.xyz);
const noise_Tone = fractalNoise(add(mul(v_local_pos, 9.000), vec3(0.0, 0.0, 0.0)), 3.0);
const gradient_Copper_1 = sub(noise_Tone, 0.30000);
const gradient_Copper_2 = div(gradient_Copper_1, 0.40000);
const gradient_Copper_3 = clamp(gradient_Copper_2, 0.0, 1.0);
const gradient_Copper = mix(vec4(0.46236, 0.13008, 0.04968, 1.00000), vec4(0.88788, 0.36094, 0.20853, 1.00000), gradient_Copper_3);
const gradient_Patina_1 = sub(noise_Tone, 0.30000);
const gradient_Patina_2 = div(gradient_Patina_1, 0.40000);
const gradient_Patina_3 = clamp(gradient_Patina_2, 0.0, 1.0);
const gradient_Patina = mix(vec4(0.02834, 0.19424, 0.14732, 1.00000), vec4(0.20131, 0.55261, 0.40780, 1.00000), gradient_Patina_3);
const oneminus_Metalness = sub(1.0, smoothstep_Patina_mask);
const remap_Roughness_1 = sub(smoothstep_Patina_mask, 0.00000);
const remap_Roughness_2 = mul(remap_Roughness_1, 0.60000);
const remap_Roughness_3 = add(remap_Roughness_2, 0.25000);
const remap_Roughness = clamp(remap_Roughness_3, 0.25000, 0.85000);
const mix_Color = mix(gradient_Copper, gradient_Patina, smoothstep_Patina_mask);
material.colorNode = mix_Color.xyz;
material.metalnessNode = oneminus_Metalness;
material.roughnessNode = remap_Roughness;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space