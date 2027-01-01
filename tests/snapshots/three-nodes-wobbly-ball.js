const material = new THREE.MeshStandardNodeMaterial();
const vec4_15 = vec4(0.04968, 0.47996, 0.37619, 1.00000).toVar();
const float_16 = float(1.000).toVar();
const float_17 = float(0.000).toVar();
material.colorNode = vec4_15.xyz;
material.metalnessNode = float_17;
material.roughnessNode = float_16;
{ // vertex shader
    const u_time = time;
    const v_local_pos = positionLocal;
    const float_B5 = float(0.050).toVar();
    const mul_5 = mul(u_time, float_B5);
    const float_B6 = float(0.500).toVar();
    const add_6 = add(mul_5, float_B6);
    const fract_7 = fract(add_6);
    const float_B8 = float(2.000).toVar();
    const float_B9 = float(1.000).toVar();
    const mul_8 = mul(fract_7, float_B8);
    const sub_9 = sub(mul_8, float_B9);
    const abs_10 = abs(sub_9);
    const float_B11 = float(20.000).toVar();
    const mul_11 = mul(abs_10, float_B11);
    const mul_12 = mul(v_local_pos.y, mul_11);
    const sin_13 = sin(mul_12);
    const float_B14 = float(0.100).toVar();
    const mul_14 = mul(sin_13, float_B14);
    material.positionNode = add(positionLocal, mul(normalLocal, mul_14));
}