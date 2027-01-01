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
const material = new THREE.MeshStandardNodeMaterial();
const float_Metalness = uniform(0.95);
const vec4_Paint_color = uniform(new THREE.Vector4(0.07225, 0.09291, 0.13854, 1));
const float_Panel_size = uniform(9);
const v_pos = positionWorld;
const v_local_pos = positionLocal;
let normal = negateOnBackSide(normalWorldGeometry);
const v_local_pos_ny = add(v_local_pos, dFdy(v_local_pos));
const v_local_pos_nx_ny = add(v_local_pos_ny, dFdx(v_local_pos_ny));
const v_local_pos_nx = add(v_local_pos, dFdx(v_local_pos));
const mul_Sized_position_nx_ny = mul(v_local_pos_nx_ny, float_Panel_size);
const mul_Sized_position = mul(v_local_pos, float_Panel_size);
const mul_Sized_position_nx = mul(v_local_pos_nx, float_Panel_size);
const mul_Sized_position_ny = mul(v_local_pos_ny, float_Panel_size);
const float_Panel_lines_in1 = float(0.040).toVar();
const voronoi_Panels_nx = voronoi3(mul(mul_Sized_position_nx, 1.000), 0.0, 0.700);
const voronoi_Panels_nx_ny = voronoi3(mul(mul_Sized_position_nx_ny, 1.000), 0.0, 0.700);
const float_Panel_lines_in0 = float(0.010).toVar();
const voronoi_Panels = voronoi3(mul(mul_Sized_position, 1.000), 0.0, 0.700);
const voronoi_Panels_ny = voronoi3(mul(mul_Sized_position_ny, 1.000), 0.0, 0.700);
const smoothstep_Panel_lines = smoothstep(float_Panel_lines_in0, float_Panel_lines_in1, voronoi_Panels.y);
const smoothstep_Panel_lines_nx_ny = smoothstep(float_Panel_lines_in0, float_Panel_lines_in1, voronoi_Panels_nx_ny.y);
const smoothstep_Panel_lines_nx = smoothstep(float_Panel_lines_in0, float_Panel_lines_in1, voronoi_Panels_nx.y);
const smoothstep_Panel_lines_ny = smoothstep(float_Panel_lines_in0, float_Panel_lines_in1, voronoi_Panels_ny.y);
const remap_Panel_depth_1_nx_ny = sub(smoothstep_Panel_lines_nx_ny, 0.00000);
const remap_Panel_depth_2_nx_ny = mul(remap_Panel_depth_1_nx_ny, 0.18000);
const remap_Panel_depth_nx_ny = add(remap_Panel_depth_2_nx_ny, 0.82000);
const remap_Panel_depth_1 = sub(smoothstep_Panel_lines, 0.00000);
const remap_Panel_depth_2 = mul(remap_Panel_depth_1, 0.18000);
const remap_Panel_depth = add(remap_Panel_depth_2, 0.82000);
const remap_Panel_depth_1_ny = sub(smoothstep_Panel_lines_ny, 0.00000);
const remap_Panel_depth_2_ny = mul(remap_Panel_depth_1_ny, 0.18000);
const remap_Panel_depth_ny = add(remap_Panel_depth_2_ny, 0.82000);
const remap_Panel_depth_1_nx = sub(smoothstep_Panel_lines_nx, 0.00000);
const remap_Panel_depth_2_nx = mul(remap_Panel_depth_1_nx, 0.18000);
const remap_Panel_depth_nx = add(remap_Panel_depth_2_nx, 0.82000);
const bump_Relief_x = cross(dFdy(v_pos), normal);
const bump_Relief_y = cross(normal, dFdx(v_pos));
const bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
const bump_Relief_slope = mul(sign(bump_Relief_det), add(mul(sub(remap_Panel_depth_nx, remap_Panel_depth), bump_Relief_x), mul(sub(remap_Panel_depth_ny, remap_Panel_depth), bump_Relief_y)));
const bump_Relief = normalize(sub(mul(abs(bump_Relief_det), normal), mul(bump_Relief_slope, 0.0300)));
normal = normalize(bump_Relief.xyz);
const noise_Wear = fractalNoise(add(mul(v_local_pos, 14.000), vec3(0.0, 0.0, 0.0)), 4.0);
const remap_Roughness_1 = sub(noise_Wear, 0.30000);
const remap_Roughness_2 = mul(remap_Roughness_1, 0.82500);
const remap_Roughness_3 = add(remap_Roughness_2, 0.22000);
const remap_Roughness = clamp(remap_Roughness_3, 0.22000, 0.55000);
const remap_Panel_tone_1 = sub(voronoi_Panels.z, 0.00000);
const remap_Panel_tone_2 = mul(remap_Panel_tone_1, 1.70000);
const remap_Panel_tone = add(remap_Panel_tone_2, 0.30000);
const mul_Panel_color = mul(vec4_Paint_color, remap_Panel_tone);
material.colorNode = mul_Panel_color.xyz;
material.aoNode = remap_Panel_depth;
material.metalnessNode = float_Metalness;
material.roughnessNode = remap_Roughness;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space
material.uniforms = { float_Metalness, vec4_Paint_color, float_Panel_size };