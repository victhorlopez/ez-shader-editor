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
const ridgedNoise = (p, octaves) => {
    let sum = float(0.0), total = 0, amplitude = 1;
    for (let i = 0; i < octaves; i++) {
        sum = sum.add(pow(sub(1.0, min(abs(gradientNoise(p)).mul(2.5), 1.0)), 2.0).mul(amplitude));
        total += amplitude;
        amplitude *= 0.5;
        p = p.mul(2.0).add(17.3);
    }
    return sum.div(total);
};
const voronoi3Hash = Fn(([cell]) => {
    const p = fract(cell.mul(vec3(0.1031, 0.1030, 0.0973))).toVar();
    p.addAssign(dot(p, p.yxz.add(33.33)));
    return fract(p.xxy.add(p.yxx).mul(p.zyx));
}, { cell: 'vec3', return: 'vec3' });
// x: distance to the nearest point, y: more or less the distance to the edge of the cell, z: random number of the cell
const voronoi3 = Fn(([p, time, jitter]) => {
    const cell = floor(p).toVar();
    const f = fract(p).toVar();
    const nearest = float(8.0).toVar();
    const second = float(8.0).toVar();
    const nearest_cell = vec3(0.0).toVar();
    const range = { start: -1, end: 1, condition: '<=' };
    Loop(range, range, range, ({ i, j, k }) => {
        const g = vec3(float(k), float(j), float(i)).toVar();
        const hash = voronoi3Hash(cell.add(g)).toVar();
        const d = length(g.add(0.5).add(sin(hash.mul(6.2831853).add(time)).mul(jitter).mul(0.5)).sub(f)).toVar();
        If(d.lessThan(nearest), () => {
            second.assign(nearest);
            nearest.assign(d);
            nearest_cell.assign(g);
        }).Else(() => {
            second.assign(min(second, d));
        });
    });
    // not inside of the loop: with Direct3D, that WebGL uses in Windows, the sum is 0 there
    const number = fract(dot(voronoi3Hash(cell.add(nearest_cell)), vec3(1.0)));
    return vec3(nearest, second.sub(nearest).mul(0.5), number);
}, { p: 'vec3', time: 'float', jitter: 'float', return: 'vec3' });
const material = new THREE.MeshPhysicalNodeMaterial();
const v_pos = positionWorld;
const v_local_pos = positionLocal;
const v_local_normal = normalLocal;
const local_eye = mul(modelWorldMatrixInverse, vec4(cameraPosition, 1.0)).xyz;
let normal = negateOnBackSide(normalWorldGeometry);
const v_local_pos_ny = add(v_local_pos, dFdy(v_local_pos));
const v_local_pos_nx_ny = add(v_local_pos_ny, dFdx(v_local_pos_ny));
const v_local_pos_nx = add(v_local_pos, dFdx(v_local_pos));
const noise_Uneven = fractalNoise(add(mul(v_local_pos, 9.000), vec3(0.0, 0.0, 0.0)), 2.0);
const noise_Uneven_ny = fractalNoise(add(mul(v_local_pos_ny, 9.000), vec3(0.0, 0.0, 0.0)), 2.0);
const noise_Uneven_nx = fractalNoise(add(mul(v_local_pos_nx, 9.000), vec3(0.0, 0.0, 0.0)), 2.0);
const noise_Uneven_nx_ny = fractalNoise(add(mul(v_local_pos_nx_ny, 9.000), vec3(0.0, 0.0, 0.0)), 2.0);
const bump_Relief_x = cross(dFdy(v_pos), normal);
const bump_Relief_y = cross(normal, dFdx(v_pos));
const bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
const bump_Relief_slope = mul(sign(bump_Relief_det), add(mul(sub(noise_Uneven_nx, noise_Uneven), bump_Relief_x), mul(sub(noise_Uneven_ny, noise_Uneven), bump_Relief_y)));
const bump_Relief = normalize(sub(mul(abs(bump_Relief_det), normal), mul(bump_Relief_slope, 0.0300)));
normal = normalize(bump_Relief.xyz);
const inside_Near_1 = local_eye;
const inside_Near_2 = sub(v_local_pos, inside_Near_1);
const inside_Near_3 = normalize(inside_Near_2);
const inside_Near_4 = normalize(v_local_normal);
const inside_Near_5 = refract(inside_Near_3, inside_Near_4, 0.76336);
const inside_Near_6 = dot(inside_Near_5, inside_Near_4);
const inside_Near_7 = sub(0.0, inside_Near_6);
const inside_Near_8 = max(inside_Near_7, 0.1);
const inside_Near_9 = div(0.03000, inside_Near_8);
const inside_Near_10 = mul(inside_Near_5, inside_Near_9);
const inside_Near = add(v_local_pos, inside_Near_10);
const inside_Middle_1 = local_eye;
const inside_Middle_2 = sub(v_local_pos, inside_Middle_1);
const inside_Middle_3 = normalize(inside_Middle_2);
const inside_Middle_4 = normalize(v_local_normal);
const inside_Middle_5 = refract(inside_Middle_3, inside_Middle_4, 0.76336);
const inside_Middle_6 = dot(inside_Middle_5, inside_Middle_4);
const inside_Middle_7 = sub(0.0, inside_Middle_6);
const inside_Middle_8 = max(inside_Middle_7, 0.1);
const inside_Middle_9 = div(0.07000, inside_Middle_8);
const inside_Middle_10 = mul(inside_Middle_5, inside_Middle_9);
const inside_Middle = add(v_local_pos, inside_Middle_10);
const inside_Deep_1 = local_eye;
const inside_Deep_2 = sub(v_local_pos, inside_Deep_1);
const inside_Deep_3 = normalize(inside_Deep_2);
const inside_Deep_4 = normalize(v_local_normal);
const inside_Deep_5 = refract(inside_Deep_3, inside_Deep_4, 0.76336);
const inside_Deep_6 = dot(inside_Deep_5, inside_Deep_4);
const inside_Deep_7 = sub(0.0, inside_Deep_6);
const inside_Deep_8 = max(inside_Deep_7, 0.1);
const inside_Deep_9 = div(0.14000, inside_Deep_8);
const inside_Deep_10 = mul(inside_Deep_5, inside_Deep_9);
const inside_Deep = add(v_local_pos, inside_Deep_10);
const vec4_White = vec4(0.85430, 0.95510, 1.00000, 1.00000).toVar();
const float_Polish = float(1.000).toVar();
const noise_Near_noise = ridgedNoise(add(mul(inside_Near, 4.000), vec3(0.0, 0.0, 0.0)), 4.0);
const voronoi_Bubble_cells = voronoi3(mul(inside_Middle, 20.000), 0.0, 1.000);
const noise_Deep_noise = ridgedNoise(add(mul(inside_Deep, 6.000), vec3(0.0, 0.0, 0.0)), 4.0);
const noise_Clouds = fractalNoise(add(mul(inside_Deep, 3.000), vec3(0.0, 0.0, 0.0)), 3.0);
const float_Near_cracks_in1 = float(0.950).toVar();
const float_Near_cracks_in0 = float(0.700).toVar();
const smoothstep_Near_cracks = smoothstep(float_Near_cracks_in0, float_Near_cracks_in1, noise_Near_noise);
const float_Bubble_size_in0 = float(0.080).toVar();
const float_Bubble_size_in1 = float(0.160).toVar();
const smoothstep_Bubble_size = smoothstep(float_Bubble_size_in0, float_Bubble_size_in1, voronoi_Bubble_cells.x);
const float_Deep_mask_in1 = float(0.900).toVar();
const float_Deep_mask_in0 = float(0.600).toVar();
const smoothstep_Deep_mask = smoothstep(float_Deep_mask_in0, float_Deep_mask_in1, noise_Deep_noise);
const float_Frost_in1 = float(0.900).toVar();
const gradient_Ice_color_1 = sub(noise_Clouds, 0.32000);
const gradient_Ice_color_2 = div(gradient_Ice_color_1, 0.18000);
const gradient_Ice_color_3 = clamp(gradient_Ice_color_2, 0.0, 1.0);
const gradient_Ice_color_4 = mix(vec4(0.00093, 0.01034, 0.02721, 1.00000), vec4(0.00657, 0.14436, 0.30472, 1.00000), gradient_Ice_color_3);
const gradient_Ice_color_5 = sub(noise_Clouds, 0.50000);
const gradient_Ice_color_6 = div(gradient_Ice_color_5, 0.22000);
const gradient_Ice_color_7 = clamp(gradient_Ice_color_6, 0.0, 1.0);
const gradient_Ice_color = mix(gradient_Ice_color_4, vec4(0.27491, 0.68658, 0.85430, 1.00000), gradient_Ice_color_7);
const float_Frost_in0 = float(0.500).toVar();
const smoothstep_Frost = smoothstep(float_Frost_in0, float_Frost_in1, v_local_normal.y);
const oneminus_Bubble = sub(1.0, smoothstep_Bubble_size);
const float_Deep_cracks_inB = float(0.500).toVar();
const float_Inner_light_inB = float(0.150).toVar();
const mul_Deep_cracks = mul(smoothstep_Deep_mask, float_Deep_cracks_inB);
const mul_Inner_light = mul(gradient_Ice_color, float_Inner_light_inB);
const remap_Roughness_1 = sub(smoothstep_Frost, 0.00000);
const remap_Roughness_2 = mul(remap_Roughness_1, 0.44000);
const remap_Roughness = add(remap_Roughness_2, 0.06000);
const float_Bubbles_inB = float(0.600).toVar();
const mul_Bubbles = mul(oneminus_Bubble, float_Bubbles_inB);
const max_Cracks = max(smoothstep_Near_cracks, mul_Deep_cracks);
const max_White_parts = max(max_Cracks, mul_Bubbles);
const mix_Surface = mix(gradient_Ice_color, vec4_White, max_White_parts);
material.colorNode = mix_Surface.xyz;
material.emissiveNode = mul_Inner_light.xyz;
material.roughnessNode = remap_Roughness;
material.clearcoatNode = float_Polish;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space