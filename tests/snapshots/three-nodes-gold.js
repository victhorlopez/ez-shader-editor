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
const v_local_pos = positionLocal;
const float_Metal = float(1.000).toVar();
const noise_Wear = fractalNoise(add(mul(v_local_pos, 4.000), vec3(0.0, 0.0, 0.0)), 4.0);
const gradient_Color_1 = sub(noise_Wear, 0.30000);
const gradient_Color_2 = div(gradient_Color_1, 0.40000);
const gradient_Color_3 = clamp(gradient_Color_2, 0.0, 1.0);
const gradient_Color = mix(vec4(0.91356, 0.43388, 0.04812, 1.00000), vec4(1.00000, 0.71617, 0.26223, 1.00000), gradient_Color_3);
const remap_Roughness_1 = sub(noise_Wear, 0.30000);
const remap_Roughness_2 = mul(remap_Roughness_1, 0.50000);
const remap_Roughness_3 = add(remap_Roughness_2, 0.10000);
const remap_Roughness = clamp(remap_Roughness_3, 0.10000, 0.30000);
material.colorNode = gradient_Color.xyz;
material.metalnessNode = float_Metal;
material.roughnessNode = remap_Roughness;