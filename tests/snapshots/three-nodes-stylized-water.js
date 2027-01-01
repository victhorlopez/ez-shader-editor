// from the surface to what is behind it, in the direction of the camera
const sceneDistance = () => distance(getViewPosition(screenUV, viewportDepthTexture(screenUV).x, cameraProjectionMatrixInverse), positionView);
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
const voronoiHash = Fn(([cell]) => {
    const p = fract(cell.xyx.mul(vec3(0.1031, 0.1030, 0.0973))).toVar();
    p.addAssign(dot(p, p.yzx.add(33.33)));
    return fract(p.xxy.add(p.yzz).mul(p.zyx));
}, { cell: 'vec2', return: 'vec3' });
const voronoiPoint = Fn(([cell, time, jitter]) => sin(voronoiHash(cell).xy.mul(6.2831853).add(time)).mul(jitter).mul(0.5).add(0.5),
    { cell: 'vec2', time: 'float', jitter: 'float', return: 'vec2' });
// x: distance to the nearest point, y: distance to the edge of the cell, z: random number of the cell
const voronoi = Fn(([p, time, jitter]) => {
    const cell = floor(p).toVar();
    const f = fract(p).toVar();
    const nearest = vec2(8.0).toVar();
    const nearest_cell = vec2(0.0).toVar();
    Loop({ start: -1, end: 1, condition: '<=' }, { start: -1, end: 1, condition: '<=' }, ({ i, j }) => {
        const g = vec2(float(j), float(i)).toVar();
        const r = g.add(voronoiPoint(cell.add(g), time, jitter)).sub(f).toVar();
        If(dot(r, r).lessThan(dot(nearest, nearest)), () => {
            nearest.assign(r);
            nearest_cell.assign(g);
        });
    });
    // https://iquilezles.org/articles/voronoilines/
    const edge = float(8.0).toVar();
    Loop({ start: -2, end: 2, condition: '<=' }, { start: -2, end: 2, condition: '<=' }, ({ i, j }) => {
        const g = nearest_cell.add(vec2(float(j), float(i))).toVar();
        const r = g.add(voronoiPoint(cell.add(g), time, jitter)).sub(f).toVar();
        const side = r.sub(nearest).toVar();
        If(dot(side, side).greaterThan(0.00001), () => {
            edge.assign(min(edge, dot(nearest.add(r).mul(0.5), normalize(side))));
        });
    });
    return vec3(length(nearest), edge, voronoiHash(cell.add(nearest_cell)).z);
}, { p: 'vec2', time: 'float', jitter: 'float', return: 'vec3' });
const material = new THREE.MeshPhysicalNodeMaterial();
const u_time = time;
const v_coord = uv();
const v_pos = positionWorld;
let normal = negateOnBackSide(normalWorldGeometry);
const v_coord_ny = add(v_coord, dFdy(v_coord));
const v_coord_nx_ny = add(v_coord_ny, dFdx(v_coord_ny));
const v_coord_nx = add(v_coord, dFdx(v_coord));
const float_B8 = float(0.600).toVar();
const mul_8 = mul(u_time, float_B8);
const noise_Small_ripples = fractalNoise(vec3(mul(v_coord, 12.000), mul_8), 2.0);
const noise_Small_ripples_nx_ny = fractalNoise(vec3(mul(v_coord_nx_ny, 12.000), mul_8), 2.0);
const noise_Small_ripples_ny = fractalNoise(vec3(mul(v_coord_ny, 12.000), mul_8), 2.0);
const noise_Small_ripples_nx = fractalNoise(vec3(mul(v_coord_nx, 12.000), mul_8), 2.0);
const bump_32_x = cross(dFdy(v_pos), normal);
const bump_32_y = cross(normal, dFdx(v_pos));
const bump_32_det = dot(dFdx(v_pos), bump_32_x);
const bump_32_slope = mul(sign(bump_32_det), add(mul(sub(noise_Small_ripples_nx, noise_Small_ripples), bump_32_x), mul(sub(noise_Small_ripples_ny, noise_Small_ripples), bump_32_y)));
const bump_32 = normalize(sub(mul(abs(bump_32_det), normal), mul(bump_32_slope, 0.0300)));
normal = normalize(bump_32.xyz);
const scene_depth_16 = sceneDistance().toVar();
const float_Border_foam = float(1.000).toVar();
const vec4_Deep_color = vec4(0.00124, 0.09753, 0.27491, 1.00000).toVar();
const vec4_Shallow_color = vec4(0.55261, 0.90496, 0.96399, 1.00000).toVar();
const vec4_Foam_color = vec4(0.90496, 1.00000, 1.00000, 1.00000).toVar();
const float_Foam_transmission = float(0.000).toVar();
const float_Refraction_index = float(1.330).toVar();
const float_Roughness = float(0.080).toVar();
const float_B21 = float(-1.800).toVar();
const float_Thickness_in2 = float(0.500).toVar();
const mul_21 = mul(scene_depth_16, float_B21);
const float_Thickness_in1 = float(0.000).toVar();
const clamp_Thickness = clamp(scene_depth_16, float_Thickness_in1, float_Thickness_in2);
const noise_Waves = fractalNoise(vec3(mul(v_coord, 7.000), mul_8), 2.0);
const float_B11 = float(0.130).toVar();
const exp2_Clear_water = exp2(mul_21);
const float_B17 = float(0.160).toVar();
const mul_11 = mul(noise_Waves, float_B11);
const mul_17 = mul(noise_Waves, float_B17);
const mix_25 = mix(vec4_Deep_color, vec4_Shallow_color, exp2_Clear_water);
const add_12 = add(v_coord, mul_11);
const float_Border_mask_in0 = float(0.000).toVar();
const smoothstep_Border_mask = smoothstep(float_Border_mask_in0, mul_17, scene_depth_16);
const float_140 = float(0.660).toVar();
const voronoi_13 = voronoi(mul(add_12, 9.000), mul_8, 1.000);
const float_141 = float(1.200).toVar();
const smoothstep_14 = smoothstep(float_140, float_141, voronoi_13.x);
const float_B15 = float(0.600).toVar();
const mul_15 = mul(smoothstep_14, float_B15);
const mix_Foam = mix(float_Border_foam, mul_15, smoothstep_Border_mask);
const mix_27 = mix(mix_25, vec4_Foam_color, mix_Foam);
const mix_Transmission = mix(exp2_Clear_water, float_Foam_transmission, mix_Foam);
material.colorNode = mix_27.xyz;
material.roughnessNode = float_Roughness;
material.iorNode = float_Refraction_index;
material.transmissionNode = mix_Transmission;
material.thicknessNode = clamp_Thickness;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space
{ // vertex shader
    const u_time = time;
    const v_coord = uv();
    const float_B8 = float(0.600).toVar();
    const mul_8 = mul(u_time, float_B8);
    const noise_Waves = fractalNoise(vec3(mul(v_coord, 7.000), mul_8), 2.0);
    const float_Height_inB = float(0.030).toVar();
    const mul_Height = mul(noise_Waves, float_Height_inB);
    material.positionNode = add(positionLocal, mul(normalLocal, mul_Height));
}