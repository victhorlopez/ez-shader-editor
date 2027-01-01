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
const input = convertToTexture(color);
const screenColor = (p) => input.sample(vec2(p.x, p.y.oneMinus()));
const screenPixels = () => vec2(screenSize);
const u_time = time;
const v_coord = vec2(screenUV.x, screenUV.y.oneMinus()); // from the bottom
const scene_color_Scene = screenColor(v_coord);
const vec2_Middle = vec2(0.500, 0.500).toVar();
const screen_size_Size = screenPixels().toVar();
const screen_size_Size_x = div(vec2(1.0, 1.0), screen_size_Size);
const screen_size_Size_y = div(screen_size_Size.x, screen_size_Size.y);
const desaturate_Less_color_1 = dot(scene_color_Scene.xyz, vec3(0.2126, 0.7152, 0.0722));
const desaturate_Less_color = mix(scene_color_Scene.xyz, vec3(desaturate_Less_color_1, desaturate_Less_color_1, desaturate_Less_color_1), 0.25000);
const distance_From_middle = distance(v_coord, vec2_Middle);
const mul_Pixels = mul(v_coord, screen_size_Size);
const float_Fast_inB = float(24.000).toVar();
const float_Border_in0 = float(0.300).toVar();
const float_Border_in1 = float(0.850).toVar();
const mul_Fast = mul(u_time, float_Fast_inB);
const smoothstep_Border = smoothstep(float_Border_in0, float_Border_in1, distance_From_middle);
const floor_Pixel = floor(mul_Pixels);
const floor_Frame = floor(mul_Fast);
const oneminus_Light = sub(1.0, smoothstep_Border);
const noise_Grain = fractalNoise(vec3(mul(floor_Pixel, 0.730), floor_Frame), 1.0);
const mul_Darker_border = mul(desaturate_Less_color, oneminus_Light);
const remap_Grain_strength_1 = sub(noise_Grain, 0.00000);
const remap_Grain_strength_2 = mul(remap_Grain_strength_1, 0.40000);
const remap_Grain_strength = add(remap_Grain_strength_2, 0.80000);
const mul_Film = mul(mul_Darker_border, remap_Grain_strength);
const effect = vec4(mul_Film.xyz, input.a);