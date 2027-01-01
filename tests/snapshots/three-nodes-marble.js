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
const material = new THREE.MeshPhysicalNodeMaterial();
const v_local_pos = positionLocal;
const float_Roughness = float(0.350).toVar();
const float_Polish = float(1.000).toVar();
const float_Polish_roughness = float(0.050).toVar();
const noise_Twist = fractalNoise(add(mul(v_local_pos, 3.000), vec3(0.0, 0.0, 0.0)), 4.0);
const add_Twisted = add(v_local_pos, noise_Twist);
const float_Centered_inB = float(0.500).toVar();
const noise_Pattern = fractalNoise(add(mul(add_Twisted, 2.500), vec3(0.0, 0.0, 0.0)), 4.0);
const sub_Centered = sub(noise_Pattern, float_Centered_inB);
const abs_Veins = abs(sub_Centered);
const gradient_Stone_1 = sub(abs_Veins, 0.00000);
const gradient_Stone_2 = div(gradient_Stone_1, 0.02000);
const gradient_Stone_3 = clamp(gradient_Stone_2, 0.0, 1.0);
const gradient_Stone_4 = mix(vec4(0.07030, 0.07829, 0.09753, 1.00000), vec4(0.39709, 0.40780, 0.43388, 1.00000), gradient_Stone_3);
const gradient_Stone_5 = sub(abs_Veins, 0.02000);
const gradient_Stone_6 = div(gradient_Stone_5, 0.05000);
const gradient_Stone_7 = clamp(gradient_Stone_6, 0.0, 1.0);
const gradient_Stone_8 = mix(gradient_Stone_4, vec4(0.77559, 0.75999, 0.72368, 1.00000), gradient_Stone_7);
const gradient_Stone_9 = sub(abs_Veins, 0.07000);
const gradient_Stone_10 = div(gradient_Stone_9, 0.13000);
const gradient_Stone_11 = clamp(gradient_Stone_10, 0.0, 1.0);
const gradient_Stone = mix(gradient_Stone_8, vec4(0.90496, 0.88788, 0.85430, 1.00000), gradient_Stone_11);
material.colorNode = gradient_Stone.xyz;
material.roughnessNode = float_Roughness;
material.clearcoatNode = float_Polish;
material.clearcoatRoughnessNode = float_Polish_roughness;