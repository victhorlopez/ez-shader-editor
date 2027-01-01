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
const vec4_13 = vec4(1.00000, 0.35098, 0.00000, 1.00000).toVar();
const float_15 = float(0.420).toVar();
const float_16 = float(0.590).toVar();
material.colorNode = vec4_13.xyz;
material.metalnessNode = float_15;
material.roughnessNode = float_16;
{ // vertex shader
    const u_time = time;
    const v_local_pos = positionLocal;
    const v_instance = float(instanceIndex);
    const row_1_1 = add(v_instance, 0.5);
    const row_1_2 = div(row_1_1, 10.00000);
    const row_1 = floor(row_1_2);
    const column_1_1 = mul(row_1, 10.00000);
    const column_1 = sub(v_instance, column_1_1);
    const grid_1_1 = sub(column_1, 4.50000);
    const grid_1_2 = mul(grid_1_1, 0.25000);
    const grid_1_3 = sub(row_1, 4.50000);
    const grid_1_4 = mul(grid_1_3, 0.25000);
    const grid_1 = vec3(grid_1_2, 0.0, grid_1_4);
    const vec3_7 = vec3(0.000, 1.000, 0.000).toVar();
    const add_3 = add(column_1, u_time);
    const float_B10 = float(-0.820).toVar();
    const mul_10 = mul(v_local_pos, float_B10);
    const vec2_4 = vec2(add_3, row_1);
    const noise_5 = fractalNoise(vec3(mul(vec2_4, 0.370), 0.0), 1.0);
    const remap_6_1 = sub(noise_5, 0.00000);
    const remap_6_2 = mul(remap_6_1, 0.60000);
    const remap_6 = add(remap_6_2, -0.30000);
    const mul_8 = mul(remap_6, vec3_7);
    const add_11 = add(grid_1, mul_8);
    const add_12 = add(add_11, mul_10);
    material.positionNode = add(positionLocal, add_12);
}