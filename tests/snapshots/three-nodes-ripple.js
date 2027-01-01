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
const u_time = time;
const v_coord = uv();
const v_pos = positionWorld;
let normal = negateOnBackSide(normalWorldGeometry);
const v_coord_ny = add(v_coord, dFdy(v_coord));
const v_coord_nx_ny = add(v_coord_ny, dFdx(v_coord_ny));
const v_coord_nx = add(v_coord, dFdx(v_coord));
const noise_9 = fractalNoise(vec3(mul(v_coord, 20.000), 0.0), 4.0);
const noise_9_nx = fractalNoise(vec3(mul(v_coord_nx, 20.000), 0.0), 4.0);
const noise_9_ny = fractalNoise(vec3(mul(v_coord_ny, 20.000), 0.0), 4.0);
const noise_9_nx_ny = fractalNoise(vec3(mul(v_coord_nx_ny, 20.000), 0.0), 4.0);
const float_B2 = float(0.500).toVar();
const sub_2 = sub(v_coord, float_B2);
const sub_2_nx = sub(v_coord_nx, float_B2);
const sub_2_ny = sub(v_coord_ny, float_B2);
const sub_2_nx_ny = sub(v_coord_nx_ny, float_B2);
const length_3_ny = length(sub_2_ny);
const length_3 = length(sub_2);
const float_B4 = float(50.000).toVar();
const length_3_nx = length(sub_2_nx);
const length_3_nx_ny = length(sub_2_nx_ny);
const mul_4_nx = mul(length_3_nx, float_B4);
const mul_4_ny = mul(length_3_ny, float_B4);
const mul_4 = mul(length_3, float_B4);
const mul_4_nx_ny = mul(length_3_nx_ny, float_B4);
const add_6_ny = add(mul_4_ny, u_time);
const add_6 = add(mul_4, u_time);
const add_6_nx = add(mul_4_nx, u_time);
const add_6_nx_ny = add(mul_4_nx_ny, u_time);
const sin_7_nx = sin(add_6_nx);
const sin_7_nx_ny = sin(add_6_nx_ny);
const sin_7 = sin(add_6);
const sin_7_ny = sin(add_6_ny);
const add_10_ny = add(sin_7_ny, noise_9_ny);
const add_10 = add(sin_7, noise_9);
const add_10_nx = add(sin_7_nx, noise_9_nx);
const add_10_nx_ny = add(sin_7_nx_ny, noise_9_nx_ny);
const bump_11_x = cross(dFdy(v_pos), normal);
const bump_11_y = cross(normal, dFdx(v_pos));
const bump_11_det = dot(dFdx(v_pos), bump_11_x);
const bump_11_slope = mul(sign(bump_11_det), add(mul(sub(add_10_nx, add_10), bump_11_x), mul(sub(add_10_ny, add_10), bump_11_y)));
const bump_11 = normalize(sub(mul(abs(bump_11_det), normal), mul(bump_11_slope, 0.0300)));
normal = normalize(bump_11.xyz);
const vec4_8 = vec4(1.00000, 1.00000, 1.00000, 1.00000).toVar();
const float_14 = float(0.700).toVar();
const float_15 = float(0.400).toVar();
material.colorNode = vec4_8.xyz;
material.metalnessNode = float_14;
material.roughnessNode = float_15;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space
{ // vertex shader
    const u_time = time;
    const v_coord = uv();
    const float_B2 = float(0.500).toVar();
    const sub_2 = sub(v_coord, float_B2);
    const length_3 = length(sub_2);
    const float_B4 = float(50.000).toVar();
    const mul_4 = mul(length_3, float_B4);
    const add_6 = add(mul_4, u_time);
    const sin_7 = sin(add_6);
    const float_B12 = float(0.030).toVar();
    const mul_12 = mul(sin_7, float_B12);
    material.positionNode = add(positionLocal, mul(normalLocal, mul_12));
}