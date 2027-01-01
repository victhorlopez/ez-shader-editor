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
const ridgedNoise = (p, octaves) => {
    let sum = float(0.0), total = 0, amplitude = 1;
    for (let i = 0; i < octaves; i++) {
        sum = sum.add(pow(sub(1.0, min(abs(gradientNoise(p)).mul(2.5), 1.0)), 2.0).mul(amplitude));
        total += amplitude;
        amplitude *= 0.5;
        p = p.mul(2.0).add(17.3);
    }
    return sum.div(total);
};
const material = new THREE.MeshStandardNodeMaterial();
const vec4_Hot_color = uniform(new THREE.Vector4(0.68658, 1, 1, 1));
const float_Speed = uniform(0.5);
const float_Size = uniform(6);
const float_Brightness = uniform(1.9);
const vec4_Glow_color = uniform(new THREE.Vector4(0.00302, 0.15031, 1, 1));
const u_time = time;
const v_local_pos = positionLocal;
const vec4_Dark = vec4(0.00155, 0.00155, 0.00155, 1.00000).toVar();
const mul_Sized_position = mul(v_local_pos, float_Size);
const mul_Flow_time = mul(u_time, float_Speed);
const float_Wave_place_inB = float(7.000).toVar();
const mul_Wave_place = mul(v_local_pos.y, float_Wave_place_inB);
const noise_Plasma = ridgedNoise(add(mul(mul_Sized_position, 1.000), vec3(0.0, 0.0, mul_Flow_time)), 3.0);
const float_Wave_time_inB = float(3.600).toVar();
const mul_Wave_time = mul(mul_Flow_time, float_Wave_time_inB);
const remap_Plasma_strength_1 = sub(noise_Plasma, 0.20000);
const remap_Plasma_strength_2 = mul(remap_Plasma_strength_1, 1.21429);
const remap_Plasma_strength_3 = add(remap_Plasma_strength_2, 0.25000);
const remap_Plasma_strength = clamp(remap_Plasma_strength_3, 0.25000, 1.10000);
const sub_Wave_angle = sub(mul_Wave_place, mul_Wave_time);
const sin_Wave = sin(sub_Wave_angle);
const remap_Pulse_1 = sub(sin_Wave, -1.00000);
const remap_Pulse_2 = mul(remap_Pulse_1, 0.35000);
const remap_Pulse = add(remap_Pulse_2, 0.45000);
const mul_Energy = mul(remap_Plasma_strength, remap_Pulse);
const float_Heat_in0 = float(0.500).toVar();
const float_Heat_in1 = float(1.350).toVar();
const smoothstep_Heat = smoothstep(float_Heat_in0, float_Heat_in1, mul_Energy);
const mul_Light_amount = mul(mul_Energy, float_Brightness);
const mix_Plasma_color = mix(vec4_Glow_color, vec4_Hot_color, smoothstep_Heat);
const mul_Light = mul(mix_Plasma_color, mul_Light_amount);
material.colorNode = vec4_Dark.xyz;
material.emissiveNode = mul_Light.xyz;
material.uniforms = { vec4_Hot_color, float_Speed, float_Size, float_Brightness, vec4_Glow_color };