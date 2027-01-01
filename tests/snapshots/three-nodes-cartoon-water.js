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
const float_Speed = uniform(0.6);
const float_Size = uniform(6);
const float_Glow = uniform(0.35);
const vec4_Water_color = uniform(new THREE.Vector4(0.0061, 0.45658, 0.74458, 1));
const vec4_Deep_color = uniform(new THREE.Vector4(0.00124, 0.08036, 0.3918, 1));
const vec4_Foam_color = uniform(new THREE.Vector4(0.8235, 0.97292, 1, 1));
const u_time = time;
const v_pos = positionWorld;
const v_local_pos = positionLocal;
let normal = negateOnBackSide(normalWorldGeometry);
const v_local_pos_ny = add(v_local_pos, dFdy(v_local_pos));
const v_local_pos_nx_ny = add(v_local_pos_ny, dFdx(v_local_pos_ny));
const v_local_pos_nx = add(v_local_pos, dFdx(v_local_pos));
const mul_Sized_position_nx_ny = mul(v_local_pos_nx_ny, float_Size);
const mul_Sized_position = mul(v_local_pos, float_Size);
const mul_Sized_position_nx = mul(v_local_pos_nx, float_Size);
const mul_Sized_position_ny = mul(v_local_pos_ny, float_Size);
const mul_Flow_time = mul(u_time, float_Speed);
const noise_Warp_ny = fractalNoise(add(mul(mul_Sized_position_ny, 0.700), vec3(0.0, 0.0, mul_Flow_time)), 2.0);
const noise_Warp = fractalNoise(add(mul(mul_Sized_position, 0.700), vec3(0.0, 0.0, mul_Flow_time)), 2.0);
const noise_Warp_nx = fractalNoise(add(mul(mul_Sized_position_nx, 0.700), vec3(0.0, 0.0, mul_Flow_time)), 2.0);
const noise_Warp_nx_ny = fractalNoise(add(mul(mul_Sized_position_nx_ny, 0.700), vec3(0.0, 0.0, mul_Flow_time)), 2.0);
const add_Warped_position_nx_ny = add(mul_Sized_position_nx_ny, noise_Warp_nx_ny);
const add_Warped_position_nx = add(mul_Sized_position_nx, noise_Warp_nx);
const add_Warped_position = add(mul_Sized_position, noise_Warp);
const add_Warped_position_ny = add(mul_Sized_position_ny, noise_Warp_ny);
const voronoi_Ripples_nx = voronoi3(mul(add_Warped_position_nx, 1.000), mul_Flow_time, 1.000);
const voronoi_Ripples_ny = voronoi3(mul(add_Warped_position_ny, 1.000), mul_Flow_time, 1.000);
const voronoi_Ripples = voronoi3(mul(add_Warped_position, 1.000), mul_Flow_time, 1.000);
const voronoi_Ripples_nx_ny = voronoi3(mul(add_Warped_position_nx_ny, 1.000), mul_Flow_time, 1.000);
const bump_Relief_x = cross(dFdy(v_pos), normal);
const bump_Relief_y = cross(normal, dFdx(v_pos));
const bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
const bump_Relief_slope = mul(sign(bump_Relief_det), add(mul(sub(voronoi_Ripples_nx.x, voronoi_Ripples.x), bump_Relief_x), mul(sub(voronoi_Ripples_ny.x, voronoi_Ripples.x), bump_Relief_y)));
const bump_Relief = normalize(sub(mul(abs(bump_Relief_det), normal), mul(bump_Relief_slope, 0.0300)));
normal = normalize(bump_Relief.xyz);
const float_Roughness = float(0.120).toVar();
const float_Shallow_in0 = float(0.150).toVar();
const float_Shallow_in1 = float(0.650).toVar();
const smoothstep_Shallow = smoothstep(float_Shallow_in0, float_Shallow_in1, voronoi_Ripples.x);
const float_Foam_lines_in1 = float(0.035).toVar();
const float_Foam_lines_in0 = float(0.012).toVar();
const smoothstep_Foam_lines = smoothstep(float_Foam_lines_in0, float_Foam_lines_in1, voronoi_Ripples.y);
const mix_Water_tone = mix(vec4_Deep_color, vec4_Water_color, smoothstep_Shallow);
const oneminus_Foam = sub(1.0, smoothstep_Foam_lines);
const mix_Color = mix(mix_Water_tone, vec4_Foam_color, oneminus_Foam);
const mul_Light = mul(mix_Color, float_Glow);
material.colorNode = mix_Color.xyz;
material.emissiveNode = mul_Light.xyz;
material.roughnessNode = float_Roughness;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space
material.uniforms = { float_Speed, float_Size, float_Glow, vec4_Water_color, vec4_Deep_color, vec4_Foam_color };