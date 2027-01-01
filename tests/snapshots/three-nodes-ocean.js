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
// x: height in 0..1, yz: how much it changes with the position, w: 1 in the crests
const waves = Fn(([position, time, count, direction, spread, sharpness, pull, detail]) => {
    const p = position.toVar();
    const dp_dx = vec2(1.0, 0.0).toVar();
    const dp_dy = vec2(0.0, 1.0).toVar();
    const sum = vec4(0.0).toVar();
    const total = float(0.0).toVar();
    const frequency = float(1.0).toVar();
    const weight = float(1.0).toVar();
    Loop({ start: int(0), end: int(count), type: 'int', condition: '<' }, ({ i }) => {
        const angle = direction.add(spread.mul(fract(float(i).mul(0.618034).add(0.5)).mul(2.0).sub(1.0))).toVar();
        const dir = vec2(cos(angle), sin(angle)).toVar();
        const phase = dot(dir, p).mul(frequency).sub(time.mul(sqrt(frequency))).add(float(i).mul(2.4)).toVar();
        const s = sin(phase).toVar();
        const c = cos(phase).toVar();
        const shape = weight.mul(exp(sharpness.mul(s.sub(1.0)))).toVar();
        const bend = shape.mul(sharpness.mul(c).mul(c).sub(s)).toVar();
        const slope = vec2(dot(dir, dp_dx), dot(dir, dp_dy)).mul(frequency).toVar();
        sum.addAssign(vec4(shape, slope.mul(sharpness).mul(c).mul(shape), bend.negate()));
        p.subAssign(dir.mul(pull).mul(c).mul(shape));
        dp_dx.subAssign(dir.mul(pull).mul(bend).mul(slope.x));
        dp_dy.subAssign(dir.mul(pull).mul(bend).mul(slope.y));
        total.addAssign(weight);
        frequency.mulAssign(1.18);
        weight.mulAssign(detail);
    });
    sum.divAssign(total);
    return vec4(sum.xyz, clamp(sum.w, 0.0, 1.0));
}, { position: 'vec2', time: 'float', count: 'float', direction: 'float', spread: 'float', sharpness: 'float', pull: 'float', detail: 'float', return: 'vec4' });
const material = new THREE.MeshPhysicalNodeMaterial();
const u_time = time;
const v_pos = positionWorld;
const v_local_pos = positionLocal;
let normal = negateOnBackSide(normalWorldGeometry);
const v_local_pos_ny = add(v_local_pos, dFdy(v_local_pos));
const v_local_pos_nx_ny = add(v_local_pos_ny, dFdx(v_local_pos_ny));
const v_local_pos_nx = add(v_local_pos, dFdx(v_local_pos));
const float_Ripple_speed_inB = float(0.600).toVar();
const mul_Ripple_speed = mul(u_time, float_Ripple_speed_inB);
const waves_Swell_1 = mul(v_local_pos.xz, 4.18879);
const waves_Swell_2 = mul(u_time, 1.20000);
const waves_Swell = waves(waves_Swell_1, waves_Swell_2, 22.0, 1.04720, 1.57080, 1.30000, 0.45000, 0.83000);
const waves_normal_Swell_1 = mul(waves_Swell.yz, -1.25664);
const waves_normal_Swell_2 = normalize(vec3(waves_normal_Swell_1.x, 1.0, waves_normal_Swell_1.y));
const waves_normal_Swell = negateOnBackSide(transformDirection(waves_normal_Swell_2, modelWorldMatrix));
const noise_Ripples_nx = fractalNoise(add(mul(v_local_pos_nx, 14.000), vec3(0.0, 0.0, mul_Ripple_speed)), 4.0);
const noise_Ripples_nx_ny = fractalNoise(add(mul(v_local_pos_nx_ny, 14.000), vec3(0.0, 0.0, mul_Ripple_speed)), 4.0);
const noise_Ripples = fractalNoise(add(mul(v_local_pos, 14.000), vec3(0.0, 0.0, mul_Ripple_speed)), 4.0);
const noise_Ripples_ny = fractalNoise(add(mul(v_local_pos_ny, 14.000), vec3(0.0, 0.0, mul_Ripple_speed)), 4.0);
const bump_Ripple_relief_x = cross(dFdy(v_pos), normal);
const bump_Ripple_relief_y = cross(normal, dFdx(v_pos));
const bump_Ripple_relief_det = dot(dFdx(v_pos), bump_Ripple_relief_x);
const bump_Ripple_relief_slope = mul(sign(bump_Ripple_relief_det), add(mul(sub(noise_Ripples_nx, noise_Ripples), bump_Ripple_relief_x), mul(sub(noise_Ripples_ny, noise_Ripples), bump_Ripple_relief_y)));
const bump_Ripple_relief = normalize(sub(mul(abs(bump_Ripple_relief_det), normal), mul(bump_Ripple_relief_slope, 0.0120)));
const pixel_normal_ws = normal;
const normalblend_Surface_normal_1 = dot(waves_normal_Swell, pixel_normal_ws);
const normalblend_Surface_normal_2 = max(normalblend_Surface_normal_1, 0.05);
const normalblend_Surface_normal_3 = div(waves_normal_Swell, normalblend_Surface_normal_2);
const normalblend_Surface_normal_4 = dot(bump_Ripple_relief, pixel_normal_ws);
const normalblend_Surface_normal_5 = max(normalblend_Surface_normal_4, 0.05);
const normalblend_Surface_normal_6 = div(bump_Ripple_relief, normalblend_Surface_normal_5);
const normalblend_Surface_normal_7 = add(normalblend_Surface_normal_3, normalblend_Surface_normal_6);
const normalblend_Surface_normal_8 = sub(normalblend_Surface_normal_7, pixel_normal_ws);
const normalblend_Surface_normal = normalize(normalblend_Surface_normal_8);
normal = normalize(normalblend_Surface_normal.xyz);
const vec4_Deep = vec4(0.00186, 0.02125, 0.04215, 1.00000).toVar();
const vec4_Crest_color = vec4(0.02323, 0.33754, 0.29570, 1.00000).toVar();
const vec4_Foam_color = vec4(0.85430, 0.92222, 0.91356, 1.00000).toVar();
const float_Thin_water_in1 = float(0.950).toVar();
const noise_Foam_pattern = ridgedNoise(add(mul(v_local_pos, 9.000), vec3(0.0, 0.0, mul_Ripple_speed)), 5.0);
const float_Thin_water_in0 = float(0.350).toVar();
const smoothstep_Thin_water = smoothstep(float_Thin_water_in0, float_Thin_water_in1, waves_Swell.x);
const mul_Foam_amount = mul(waves_Swell.w, noise_Foam_pattern);
const mix_Water = mix(vec4_Deep, vec4_Crest_color, smoothstep_Thin_water);
const float_Foam_in1 = float(0.260).toVar();
const float_Foam_in0 = float(0.060).toVar();
const smoothstep_Foam = smoothstep(float_Foam_in0, float_Foam_in1, mul_Foam_amount);
const mix_Color = mix(mix_Water, vec4_Foam_color, smoothstep_Foam);
const remap_Roughness_1 = sub(smoothstep_Foam, 0.00000);
const remap_Roughness_2 = mul(remap_Roughness_1, 0.68000);
const remap_Roughness = add(remap_Roughness_2, 0.07000);
material.colorNode = mix_Color.xyz;
material.roughnessNode = remap_Roughness;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space
{ // vertex shader
    const u_time = time;
    const v_local_pos = positionLocal;
    const waves_Swell_1 = mul(v_local_pos.xz, 4.18879);
    const waves_Swell_2 = mul(u_time, 1.20000);
    const waves_Swell = waves(waves_Swell_1, waves_Swell_2, 22.0, 1.04720, 1.57080, 1.30000, 0.45000, 0.83000);
    const waves_offset_Swell_1 = sub(waves_Swell.x, 0.5);
    const waves_offset_Swell_2 = mul(waves_offset_Swell_1, 0.30000);
    const waves_offset_Swell = vec3(0.0, waves_offset_Swell_2, 0.0);
    material.positionNode = add(positionLocal, waves_offset_Swell);
}