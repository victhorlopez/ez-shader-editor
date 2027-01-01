// The noise of 16 cells in each direction, that repeats: reading it is much faster than calculating it in each step
const createVolumePattern = () => {
    const cells = 16, size = 64;
    const part = (x) => x - Math.floor(x);
    const gradients = new Float32Array(cells ** 3 * 3);
    for (let i = 0; i < cells ** 3; i++) {
        const [x, y, z] = [part((i % cells) * 0.1031), part((Math.floor(i / cells) % cells) * 0.1030), part(Math.floor(i / cells ** 2) * 0.0973)];
        const sum = x * (y + 33.33) + y * (x + 33.33) + z * (z + 33.33);
        const [a, b, c] = [x + sum, y + sum, z + sum];
        gradients.set([part((a + b) * c) * 2 - 1, part((a + a) * b) * 2 - 1, part((b + a) * a) * 2 - 1], i * 3);
    }
    const soft = (x) => x * x * x * (x * (x * 6 - 15) + 10);
    const data = new Uint16Array(size ** 3);
    for (let i = 0; i < data.length; i++) {
        const point = [i % size, Math.floor(i / size) % size, Math.floor(i / size ** 2)].map((value) => (value + 0.5) * cells / size);
        const cell = point.map(Math.floor);
        const [x, y, z] = point.map(part);
        let value = 0;
        for (let corner = 0; corner < 8; corner++) {
            const [cx, cy, cz] = [corner & 1, (corner >> 1) & 1, corner >> 2];
            const at = ((cell[0] + cx) % cells + ((cell[1] + cy) % cells) * cells + ((cell[2] + cz) % cells) * cells ** 2) * 3;
            value += (gradients[at] * (x - cx) + gradients[at + 1] * (y - cy) + gradients[at + 2] * (z - cz))
                * (cx ? soft(x) : 1 - soft(x)) * (cy ? soft(y) : 1 - soft(y)) * (cz ? soft(z) : 1 - soft(z));
        }
        data[i] = THREE.DataUtils.toHalfFloat(value);
    }
    const pattern = new THREE.Data3DTexture(data, size, size, size);
    pattern.format = THREE.RedFormat;
    pattern.type = THREE.HalfFloatType;
    pattern.minFilter = pattern.magFilter = THREE.LinearFilter;
    pattern.wrapS = pattern.wrapT = pattern.wrapR = THREE.RepeatWrapping;
    pattern.needsUpdate = true;
    return pattern;
};
const volume_pattern = createVolumePattern();
const volumeNoise = (p) => texture3D(volume_pattern, p.div(16.0)).level(0).r;
const fractalVolumeNoise = (p, octaves) => {
    let sum = float(0.0), total = 0, amplitude = 1;
    for (let i = 0; i < octaves; i++) {
        sum = sum.add(volumeNoise(p).mul(amplitude));
        total += amplitude;
        amplitude *= 0.5;
        p = p.mul(2.0).add(17.3);
    }
    return clamp(sum.mul(0.9 / total).add(0.5), 0.0, 1.0);
};
const ridgedVolumeNoise = (p, octaves) => {
    let sum = float(0.0), total = 0, amplitude = 1;
    for (let i = 0; i < octaves; i++) {
        sum = sum.add(pow(sub(1.0, min(abs(volumeNoise(p)).mul(2.5), 1.0)), 2.0).mul(amplitude));
        total += amplitude;
        amplitude *= 0.5;
        p = p.mul(2.0).add(17.3);
    }
    return sum.div(total);
};
const voronoi3Hash = Fn(([cell]) => {
    const p = fract(cell.mul(vec3(0.1031, 0.1030, 0.0973))).toVar();
    p.addAssign(dot(p, p.yxz.add(33.33)));
    return fract(p.xxy.add(p.yxx).mul(p.zyx));
}, { cell: 'vec3', return: 'vec3' });
// x: distance to the nearest point, y: more or less the distance to the edge of the cell, z: random number of the cell
const voronoi3 = Fn(([p, time, jitter]) => {
    const cell = floor(p).toVar();
    const f = fract(p).toVar();
    const nearest = float(8.0).toVar();
    const second = float(8.0).toVar();
    const nearest_cell = vec3(0.0).toVar();
    const range = { start: -1, end: 1, condition: '<=' };
    Loop(range, range, range, ({ i, j, k }) => {
        const g = vec3(float(k), float(j), float(i)).toVar();
        const hash = voronoi3Hash(cell.add(g)).toVar();
        const d = length(g.add(0.5).add(sin(hash.mul(6.2831853).add(time)).mul(jitter).mul(0.5)).sub(f)).toVar();
        If(d.lessThan(nearest), () => {
            second.assign(nearest);
            nearest.assign(d);
            nearest_cell.assign(g);
        }).Else(() => {
            second.assign(min(second, d));
        });
    });
    // not inside of the loop: with Direct3D, that WebGL uses in Windows, the sum is 0 there
    const number = fract(dot(voronoi3Hash(cell.add(nearest_cell)), vec3(1.0)));
    return vec3(nearest, second.sub(nearest).mul(0.5), number);
}, { p: 'vec3', time: 'float', jitter: 'float', return: 'vec3' });
// how far a ray goes until it leaves the sphere, in the space of the object
const leaveSphere = (start, ray) => {
    const middle = dot(start, ray).toVar();
    return sqrt(max(middle.mul(middle).sub(dot(start, start)).add(0.25), 0.0)).sub(middle);
};
// Goes through the mesh from the camera, and adds the color of what it finds in each step. Each pixel starts in a different part of the
// first step: without it the steps are seen as bands. With shadow_steps it also looks at how much there is between each step and the light.
// xyz: color, w: how much of it is seen
const marchVolume = (inside, leave, start, steps, strength, shadow_steps, direction, bright, dark, refraction = null, gravity = null) => Fn(() => {
    const eye = modelWorldMatrixInverse.mul(vec4(cameraPosition, 1.0)).xyz;
    const ray = normalize(start.sub(eye)).toVar();
    if (refraction !== null) ray.assign(refract(ray, normalize(normalLocal), div(1.0, refraction))); // like inside of glass. The editor gives it as a node
    const stride = leave(start, ray).div(steps).toVar();
    const grain = fract(fract(dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715))).mul(52.9829189)).toVar();
    const light_step = normalize(modelWorldMatrixInverse.mul(vec4(direction, 0.0)).xyz).mul(0.3 / Math.max(shadow_steps, 1)).toVar();
    const behind = float(1.0).toVar(); // how much is still seen of what is behind
    const sum = vec3(0.0).toVar();
    const moved = vec3(start).toVar();
    const bent_stride = float(0.0).toVar();
    const turn = mul(1.5, gravity ?? 0.0, dot(cross(start, ray), cross(start, ray))).toVar();
    Loop({ start: int(0), end: int(steps), type: 'int', condition: '<' }, ({ i }) => {
        if (gravity !== null) { // the ray of a black hole with that radius is not straight, and its steps are shorter near it
            const radius = length(moved).toVar();
            If(radius.lessThan(gravity).or(radius.greaterThan(0.505)), () => { Break(); });
            bent_stride.assign(mul(1.8 / steps, clamp(radius.mul(2.5), 0.25, 1.0)));
            ray.subAssign(moved.mul(bent_stride.mul(turn).div(pow(radius, 5.0))));
            moved.addAssign(ray.mul(bent_stride));
        }
        const place = (gravity !== null ? moved.sub(ray.mul(bent_stride).mul(grain)) : start.add(ray.mul(stride).mul(float(i).add(grain)))).toVar();
        const found = inside(place);
        const amount = max(found.density, 0.0).mul(strength).toVar();
        If(amount.greaterThan(0.001), () => {
            const seen = behind.mul(exp(amount.mul(gravity !== null ? bent_stride : stride).negate()).oneMinus()).toVar();
            const tint = vec3(found.color).toVar();
            if (shadow_steps > 0) {
                const shadow = float(0.0).toVar();
                Loop({ start: int(0), end: int(shadow_steps), type: 'int', condition: '<', name: 'j' }, ({ j }) => {
                    shadow.addAssign(max(inside(place.add(light_step.mul(float(j).add(0.5)))).density, 0.0));
                });
                const depth = shadow.mul(strength).mul(0.3 / shadow_steps).toVar();
                // some of the light arrives after bouncing, so the thick parts are not black
                tint.mulAssign(mix(dark, bright, mix(exp(depth.negate()), exp(depth.mul(-0.2)), 0.4)));
            }
            sum.addAssign(tint.mul(seen));
            behind.subAssign(seen);
        });
        If(behind.lessThan(0.01), () => { Break(); }); // nothing else is seen
    });
    return vec4(sum.div(max(behind.oneMinus(), 0.0001)), behind.oneMinus());
})();
const material = new THREE.MeshPhysicalNodeMaterial();
const u_time = time;
const v_local_pos = positionLocal;
const v_local_normal = normalLocal;
const local_eye = mul(modelWorldMatrixInverse, vec4(cameraPosition, 1.0)).xyz;
const density_Nebula = (v_local_pos) => {
    const length_Radius = length(v_local_pos);
    const float_Slow_inB = float(0.100).toVar();
    const mul_Slow = mul(u_time, float_Slow_inB);
    const float_Outside_in0 = float(0.050).toVar();
    const float_Outside_in1 = float(0.470).toVar();
    const smoothstep_Outside = smoothstep(float_Outside_in0, float_Outside_in1, length_Radius);
    const float_Core_distance_in1 = float(0.260).toVar();
    const float_Core_distance_in0 = float(0.000).toVar();
    const smoothstep_Core_distance = smoothstep(float_Core_distance_in0, float_Core_distance_in1, length_Radius);
    const noise_Twist = fractalVolumeNoise(add(mul(v_local_pos, 3.000), vec3(0.0, 0.0, mul_Slow)), 2.0);
    const oneminus_Shell = sub(1.0, smoothstep_Outside);
    const remap_Glow_1 = sub(smoothstep_Core_distance, 0.00000);
    const remap_Glow_2 = mul(remap_Glow_1, -0.95000);
    const remap_Glow = add(remap_Glow_2, 2.10000);
    const float_Twist_size_inB = float(0.700).toVar();
    const mul_Twist_size = mul(noise_Twist, float_Twist_size_inB);
    const add_Twisted = add(v_local_pos, mul_Twist_size);
    const noise_Filaments = ridgedVolumeNoise(add(mul(add_Twisted, 4.000), vec3(0.0, 0.0, mul_Slow)), 4.0);
    const float_Strands_in1 = float(0.900).toVar();
    const float_Strands_in0 = float(0.500).toVar();
    const float_Heat_place_inB = float(0.160).toVar();
    const smoothstep_Strands = smoothstep(float_Strands_in0, float_Strands_in1, noise_Filaments);
    const mul_Heat_place = mul(noise_Filaments, float_Heat_place_inB);
    const mul_Gas = mul(smoothstep_Strands, oneminus_Shell);
    const sub_Heat_distance = sub(length_Radius, mul_Heat_place);
    const gradient_Heat_1 = sub(sub_Heat_distance, 0.00000);
    const gradient_Heat_2 = div(gradient_Heat_1, 0.07000);
    const gradient_Heat_3 = clamp(gradient_Heat_2, 0.0, 1.0);
    const gradient_Heat_4 = mix(vec4(1.00000, 0.90496, 0.63130, 1.00000), vec4(1.00000, 0.38135, 0.04508, 1.00000), gradient_Heat_3);
    const gradient_Heat_5 = sub(sub_Heat_distance, 0.07000);
    const gradient_Heat_6 = div(gradient_Heat_5, 0.08000);
    const gradient_Heat_7 = clamp(gradient_Heat_6, 0.0, 1.0);
    const gradient_Heat_8 = mix(gradient_Heat_4, vec4(1.00000, 0.02834, 0.11473, 1.00000), gradient_Heat_7);
    const gradient_Heat_9 = sub(sub_Heat_distance, 0.15000);
    const gradient_Heat_10 = div(gradient_Heat_9, 0.09000);
    const gradient_Heat_11 = clamp(gradient_Heat_10, 0.0, 1.0);
    const gradient_Heat_12 = mix(gradient_Heat_8, vec4(0.25397, 0.02834, 0.74458, 1.00000), gradient_Heat_11);
    const gradient_Heat_13 = sub(sub_Heat_distance, 0.24000);
    const gradient_Heat_14 = div(gradient_Heat_13, 0.09000);
    const gradient_Heat_15 = clamp(gradient_Heat_14, 0.0, 1.0);
    const gradient_Heat_16 = mix(gradient_Heat_12, vec4(0.01378, 0.10716, 1.00000, 1.00000), gradient_Heat_15);
    const gradient_Heat_17 = sub(sub_Heat_distance, 0.33000);
    const gradient_Heat_18 = div(gradient_Heat_17, 0.11000);
    const gradient_Heat_19 = clamp(gradient_Heat_18, 0.0, 1.0);
    const gradient_Heat = mix(gradient_Heat_16, vec4(0.00972, 0.65061, 0.79138, 1.00000), gradient_Heat_19);
    const mul_Hot_gas = mul(gradient_Heat, remap_Glow);
    return { density: mul_Gas, color: mul_Hot_gas.xyz };
};
const inside_Behind_1 = local_eye;
const inside_Behind_2 = sub(v_local_pos, inside_Behind_1);
const inside_Behind_3 = normalize(inside_Behind_2);
const inside_Behind_4 = normalize(v_local_normal);
const inside_Behind_5 = refract(inside_Behind_3, inside_Behind_4, 0.66667);
const inside_Behind_6 = dot(inside_Behind_5, inside_Behind_4);
const inside_Behind_7 = sub(0.0, inside_Behind_6);
const inside_Behind_8 = max(inside_Behind_7, 0.1);
const inside_Behind_9 = div(0.22000, inside_Behind_8);
const inside_Behind_10 = mul(inside_Behind_5, inside_Behind_9);
const inside_Behind = add(v_local_pos, inside_Behind_10);
const vec4_Star_color = vec4(0.62437, 0.74458, 1.00000, 1.00000).toVar();
const inside_Far_behind_1 = local_eye;
const inside_Far_behind_2 = sub(v_local_pos, inside_Far_behind_1);
const inside_Far_behind_3 = normalize(inside_Far_behind_2);
const inside_Far_behind_4 = normalize(v_local_normal);
const inside_Far_behind_5 = refract(inside_Far_behind_3, inside_Far_behind_4, 0.66667);
const inside_Far_behind_6 = dot(inside_Far_behind_5, inside_Far_behind_4);
const inside_Far_behind_7 = sub(0.0, inside_Far_behind_6);
const inside_Far_behind_8 = max(inside_Far_behind_7, 0.1);
const inside_Far_behind_9 = div(0.40000, inside_Far_behind_8);
const inside_Far_behind_10 = mul(inside_Far_behind_5, inside_Far_behind_9);
const inside_Far_behind = add(v_local_pos, inside_Far_behind_10);
const vec4_Glass = vec4(0.00062, 0.00093, 0.00240, 1.00000).toVar();
const float_Smooth = float(0.030).toVar();
const float_Polish = float(1.000).toVar();
const voronoi_Star_cells = voronoi3(mul(inside_Behind, 13.000), 0.0, 1.000);
const voronoi_Dust_cells = voronoi3(mul(inside_Far_behind, 30.000), 0.0, 1.000);
const float_Star_size_in1 = float(0.160).toVar();
const float_Star_size_in0 = float(0.030).toVar();
const smoothstep_Star_size = smoothstep(float_Star_size_in0, float_Star_size_in1, voronoi_Star_cells.x);
const float_Dust_size_in1 = float(0.200).toVar();
const float_Dust_size_in0 = float(0.030).toVar();
const random_Star_number_1 = add(voronoi_Star_cells.z, 53.11000);
const random_Star_number_2 = mul(random_Star_number_1, 0.1031);
const random_Star_number_3 = fract(random_Star_number_2);
const random_Star_number_4 = add(random_Star_number_3, 33.33);
const random_Star_number_5 = mul(random_Star_number_3, random_Star_number_4);
const random_Star_number_6 = add(random_Star_number_5, random_Star_number_5);
const random_Star_number_7 = mul(random_Star_number_5, random_Star_number_6);
const random_Star_number = fract(random_Star_number_7);
const smoothstep_Dust_size = smoothstep(float_Dust_size_in0, float_Dust_size_in1, voronoi_Dust_cells.x);
const random_Dust_number_1 = add(voronoi_Dust_cells.z, 122.59000);
const random_Dust_number_2 = mul(random_Dust_number_1, 0.1031);
const random_Dust_number_3 = fract(random_Dust_number_2);
const random_Dust_number_4 = add(random_Dust_number_3, 33.33);
const random_Dust_number_5 = mul(random_Dust_number_3, random_Dust_number_4);
const random_Dust_number_6 = add(random_Dust_number_5, random_Dust_number_5);
const random_Dust_number_7 = mul(random_Dust_number_5, random_Dust_number_6);
const random_Dust_number = fract(random_Dust_number_7);
const float_Star_power_in1 = float(0.900).toVar();
const oneminus_Star = sub(1.0, smoothstep_Star_size);
const float_Star_power_in0 = float(0.300).toVar();
const smoothstep_Star_power = smoothstep(float_Star_power_in0, float_Star_power_in1, random_Star_number);
const oneminus_Dust = sub(1.0, smoothstep_Dust_size);
const float_Dust_power_inB = float(0.600).toVar();
const mul_Dust_power = mul(random_Dust_number, float_Dust_power_inB);
const mul_Star_shine = mul(oneminus_Star, smoothstep_Star_power);
const mul_Dust_shine = mul(oneminus_Dust, mul_Dust_power);
const max_All_stars = max(mul_Star_shine, mul_Dust_shine);
const volume_Nebula = marchVolume(density_Nebula, leaveSphere, v_local_pos, 64.0, 24.00000, 0.0, vec3(-0.50000, 0.75000, 0.40000), vec4(1.00000, 1.00000, 1.00000, 1.00000).xyz, vec4(0.10228, 0.14436, 0.21590, 1.00000).xyz);
const oneminus_Seen_behind = sub(1.0, volume_Nebula.w);
const mul_Gas_light = mul(volume_Nebula.xyz, volume_Nebula.w);
const mul_Star_light = mul(max_All_stars, oneminus_Seen_behind);
const mul_Stars = mul(vec4_Star_color, mul_Star_light);
const vec3_Stars_rgb = mul_Stars.xyz;
const add_Inside = add(mul_Gas_light, vec3_Stars_rgb);
material.colorNode = vec4_Glass.xyz;
material.emissiveNode = add_Inside.xyz;
material.roughnessNode = float_Smooth;
material.clearcoatNode = float_Polish;
material.clearcoatRoughnessNode = float_Smooth;