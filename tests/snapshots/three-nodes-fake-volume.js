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
const material = new THREE.MeshBasicNodeMaterial();
const u_alpha_threshold = uniform(0.5);
const u_time = time;
const v_local_pos = positionLocal;
let normal = negateOnBackSide(normalWorldGeometry);
const pixel_normal_ws = normal;
const mul_3 = mul(v_local_pos, pixel_normal_ws);
const noise_9 = fractalNoise(add(mul(v_local_pos, 7.200), vec3(0.0, 0.0, u_time)), 1.0);
const float_B4 = float(3.600).toVar();
const mul_4 = mul(mul_3, float_B4);
const sin_5 = sin(mul_4);
const float_B6 = float(0.500).toVar();
const mul_6 = mul(sin_5, float_B6);
const float_B7 = float(0.500).toVar();
const add_7 = add(mul_6, float_B7);
material.colorNode = add_7.xyz;
material.maskNode = greaterThanEqual(noise_9, u_alpha_threshold);
{ // vertex shader
    const v_instance = float(instanceIndex);
    const float_B11 = float(-0.003).toVar();
    const mul_11 = mul(v_instance, float_B11);
    material.positionNode = add(positionLocal, mul(normalLocal, mul_11));
}
material.uniforms = { u_alpha_threshold };