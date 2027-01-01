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
const vec4_18 = vec4(1.00000, 0.35098, 0.00000, 1.00000).toVar();
const float_23 = float(0.420).toVar();
const float_24 = float(0.590).toVar();
material.colorNode = vec4_18.xyz;
material.metalnessNode = float_23;
material.roughnessNode = float_24;
{ // vertex shader
    const u_time = time;
    const v_local_pos = positionLocal;
    const v_instance = float(instanceIndex);
    const float_B2 = float(0.500).toVar();
    const float_B20 = float(-0.820).toVar();
    const add_2 = add(v_instance, float_B2);
    const float_B3 = float(10.000).toVar();
    const mul_20 = mul(v_local_pos, float_B20);
    const div_3 = div(add_2, float_B3);
    const floor_4 = floor(div_3);
    const float_B5 = float(10.000).toVar();
    const float_B15 = float(0.250).toVar();
    const mul_5 = mul(floor_4, float_B5);
    const mul_15 = mul(floor_4, float_B15);
    const float_B16 = float(1.125).toVar();
    const sub_6 = sub(v_instance, mul_5);
    const sub_16 = sub(mul_15, float_B16);
    const add_8 = add(sub_6, u_time);
    const float_B13 = float(0.250).toVar();
    const mul_13 = mul(sub_6, float_B13);
    const float_B14 = float(1.125).toVar();
    const vec2_9 = vec2(add_8, floor_4);
    const sub_14 = sub(mul_13, float_B14);
    const float_B11 = float(0.500).toVar();
    const noise_10 = fractalNoise(vec3(mul(vec2_9, 0.370), 0.0), 1.0);
    const sub_11 = sub(noise_10, float_B11);
    const float_B12 = float(0.600).toVar();
    const mul_12 = mul(sub_11, float_B12);
    const vec3_17 = vec3(sub_14, mul_12, sub_16);
    const add_21 = add(mul_20, vec3_17);
    material.positionNode = add(positionLocal, add_21);
}