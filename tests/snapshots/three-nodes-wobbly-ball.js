const material = new THREE.MeshStandardNodeMaterial();
const vec4_9 = vec4(0.04968, 0.47996, 0.37619, 1.00000).toVar();
const float_11 = float(0.000).toVar();
const float_12 = float(1.000).toVar();
material.colorNode = vec4_9.xyz;
material.metalnessNode = float_11;
material.roughnessNode = float_12;
{ // vertex shader
    const u_time = time;
    const v_local_pos = positionLocal;
    const pingpong_2_1 = mod(u_time, 20.00000);
    const pingpong_2_2 = sub(pingpong_2_1, 10.00000);
    const pingpong_2_3 = abs(pingpong_2_2);
    const pingpong_2 = sub(10.00000, pingpong_2_3);
    const float_B5 = float(2.000).toVar();
    const mul_5 = mul(v_local_pos.y, float_B5);
    const mul_6 = mul(mul_5, pingpong_2);
    const float_B8 = float(0.100).toVar();
    const sin_7 = sin(mul_6);
    const mul_8 = mul(sin_7, float_B8);
    material.positionNode = add(positionLocal, mul(normalLocal, mul_8));
}