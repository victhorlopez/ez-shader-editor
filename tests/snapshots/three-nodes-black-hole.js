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
// The light around a black hole in the center of a sphere. xyz: where it goes when it leaves, w: 0 if it falls inside
const bendRay = (start, direction, gravity) => Fn(() => {
    const place = vec3(start).toVar();
    const ray = vec3(direction).toVar();
    const turn = mul(1.5, gravity, dot(cross(start, direction), cross(start, direction))).toVar();
    const escapes = float(1.0).toVar();
    Loop({ start: int(0), end: int(96), type: 'int', condition: '<' }, () => {
        const radius = length(place).toVar();
        If(radius.lessThan(gravity), () => { escapes.assign(0.0); Break(); });
        If(radius.greaterThan(0.505), () => { Break(); });
        const stride = mul(0.01875, clamp(radius.mul(2.5), 0.25, 1.0)).toVar();
        ray.subAssign(place.mul(stride.mul(turn).div(pow(radius, 5.0))));
        place.addAssign(ray.mul(stride));
    });
    return vec4(normalize(ray), escapes);
})();
const material = new THREE.MeshBasicNodeMaterial();
const u_time = time;
const v_pos = positionWorld;
const v_local_pos = positionLocal;
const local_eye = mul(modelWorldMatrixInverse, vec4(cameraPosition, 1.0)).xyz;
const view_dir = normalize(sub(v_pos, cameraPosition));
let normal = negateOnBackSide(normalWorldGeometry);
const density_Accretion_disc = (v_local_pos) => {
    const float_Turning_inB = float(-14.000).toVar();
    const mul_Turning = mul(u_time, float_Turning_inB);
    const remap_Side_1 = sub(v_local_pos.x, -0.40000);
    const remap_Side_2 = mul(remap_Side_1, -3.37500);
    const remap_Side = add(remap_Side_2, 3.60000);
    const abs_Height = abs(v_local_pos.y);
    const vec2_Flat = vec2(v_local_pos.x, v_local_pos.z);
    const float_Thick_in0 = float(0.003).toVar();
    const float_Thick_in1 = float(0.016).toVar();
    const smoothstep_Thick = smoothstep(float_Thick_in0, float_Thick_in1, abs_Height);
    const length_Radius = length(vec2_Flat);
    const float_Winding_inB = float(-620.000).toVar();
    const oneminus_Thin = sub(1.0, smoothstep_Thick);
    const mul_Winding = mul(length_Radius, float_Winding_inB);
    const vec2_Ring_place = vec2(length_Radius, v_local_pos.y);
    const float_Inner_in0 = float(0.155).toVar();
    const float_Inner_in1 = float(0.190).toVar();
    const float_Outer_in1 = float(0.460).toVar();
    const smoothstep_Inner = smoothstep(float_Inner_in0, float_Inner_in1, length_Radius);
    const float_Outer_in0 = float(0.270).toVar();
    const smoothstep_Outer = smoothstep(float_Outer_in0, float_Outer_in1, length_Radius);
    const gradient_Heat_1 = sub(length_Radius, 0.16000);
    const gradient_Heat_2 = div(gradient_Heat_1, 0.07000);
    const gradient_Heat_3 = clamp(gradient_Heat_2, 0.0, 1.0);
    const gradient_Heat_4 = mix(vec4(1.00000, 0.89639, 0.71617, 1.00000), vec4(1.00000, 0.45658, 0.10228, 1.00000), gradient_Heat_3);
    const gradient_Heat_5 = sub(length_Radius, 0.23000);
    const gradient_Heat_6 = div(gradient_Heat_5, 0.09000);
    const gradient_Heat_7 = clamp(gradient_Heat_6, 0.0, 1.0);
    const gradient_Heat_8 = mix(gradient_Heat_4, vec4(0.74458, 0.09291, 0.01034, 1.00000), gradient_Heat_7);
    const gradient_Heat_9 = sub(length_Radius, 0.32000);
    const gradient_Heat_10 = div(gradient_Heat_9, 0.13000);
    const gradient_Heat_11 = clamp(gradient_Heat_10, 0.0, 1.0);
    const gradient_Heat = mix(gradient_Heat_8, vec4(0.10228, 0.00694, 0.00240, 1.00000), gradient_Heat_11);
    const add_Angle = add(mul_Turning, mul_Winding);
    const noise_Rings = fractalVolumeNoise(vec3(mul(vec2_Ring_place, 38.000), 0.0), 2.0);
    const oneminus_Outer_side = sub(1.0, smoothstep_Outer);
    const mul_Shine = mul(gradient_Heat, remap_Side);
    const rotateuv_Turned_1 = sub(vec2_Flat, vec2(0.00000, 0.00000));
    const rotateuv_Turned_2 = mul(add_Angle, 0.01745);
    const rotateuv_Turned_3 = sin(rotateuv_Turned_2);
    const rotateuv_Turned_4 = cos(rotateuv_Turned_2);
    const rotateuv_Turned_5 = mul(rotateuv_Turned_4, rotateuv_Turned_1.x);
    const rotateuv_Turned_6 = mul(rotateuv_Turned_3, rotateuv_Turned_1.y);
    const rotateuv_Turned_7 = add(rotateuv_Turned_5, rotateuv_Turned_6);
    const rotateuv_Turned_8 = mul(rotateuv_Turned_4, rotateuv_Turned_1.y);
    const rotateuv_Turned_9 = mul(rotateuv_Turned_3, rotateuv_Turned_1.x);
    const rotateuv_Turned_10 = sub(rotateuv_Turned_8, rotateuv_Turned_9);
    const rotateuv_Turned_11 = add(rotateuv_Turned_7, 0.00000);
    const rotateuv_Turned_12 = add(rotateuv_Turned_10, 0.00000);
    const rotateuv_Turned = vec2(rotateuv_Turned_11, rotateuv_Turned_12);
    const mul_Ring = mul(smoothstep_Inner, oneminus_Outer_side);
    const mul_Disc = mul(mul_Ring, oneminus_Thin);
    const vec3_Gas_place = vec3(rotateuv_Turned.x, v_local_pos.y, rotateuv_Turned.y);
    const noise_Gas = fractalVolumeNoise(add(mul(vec3_Gas_place, 9.000), vec3(0.0, 0.0, 0.0)), 4.0);
    const float_Matter_in0 = float(0.100).toVar();
    const mul_Streaks = mul(noise_Gas, noise_Rings);
    const float_Matter_in1 = float(0.420).toVar();
    const smoothstep_Matter = smoothstep(float_Matter_in0, float_Matter_in1, mul_Streaks);
    const mul_Density = mul(mul_Disc, smoothstep_Matter);
    return { density: mul_Density, color: mul_Shine.xyz };
};
const gravity_lens_Lens_1 = local_eye;
const gravity_lens_Lens_2 = sub(v_local_pos, gravity_lens_Lens_1);
const gravity_lens_Lens_3 = normalize(gravity_lens_Lens_2);
const gravity_lens_Lens_4 = bendRay(v_local_pos, gravity_lens_Lens_3, 0.07000);
const gravity_lens_Lens_5 = negateOnBackSide(transformDirection(gravity_lens_Lens_4.xyz, modelWorldMatrix));
const gravity_lens_Lens = vec4(gravity_lens_Lens_5, gravity_lens_Lens_4.w);
const vec4_Dust_color = vec4(0.02425, 0.04968, 0.18817, 1.00000).toVar();
const fresnel_Side_view = pow(sub(1.0, clamp(dot(normal, negate(view_dir)), 0.0, 1.0)), 1.0);
const voronoi_Star_cells = voronoi3(mul(gravity_lens_Lens.xyz, 16.000), 0.0, 1.000);
const float_Far_side_in0 = float(0.350).toVar();
const float_Far_side_in1 = float(0.950).toVar();
const noise_Dust = fractalNoise(add(mul(gravity_lens_Lens.xyz, 2.200), vec3(0.0, 0.0, 0.0)), 5.0);
const smoothstep_Far_side = smoothstep(float_Far_side_in0, float_Far_side_in1, fresnel_Side_view);
const float_Star_far_in1 = float(0.130).toVar();
const float_Star_far_in0 = float(0.020).toVar();
const smoothstep_Star_far = smoothstep(float_Star_far_in0, float_Star_far_in1, voronoi_Star_cells.x);
const float_Dust_light_in1 = float(0.800).toVar();
const float_Dust_light_in0 = float(0.420).toVar();
const random_Star_number_1 = add(voronoi_Star_cells.z, 53.11000);
const random_Star_number_2 = mul(random_Star_number_1, 0.1031);
const random_Star_number_3 = fract(random_Star_number_2);
const random_Star_number_4 = add(random_Star_number_3, 33.33);
const random_Star_number_5 = mul(random_Star_number_3, random_Star_number_4);
const random_Star_number_6 = add(random_Star_number_5, random_Star_number_5);
const random_Star_number_7 = mul(random_Star_number_5, random_Star_number_6);
const random_Star_number = fract(random_Star_number_7);
const smoothstep_Dust_light = smoothstep(float_Dust_light_in0, float_Dust_light_in1, noise_Dust);
const oneminus_Space_alpha = sub(1.0, smoothstep_Far_side);
const float_Star_power_in1 = float(1.000).toVar();
const oneminus_Star = sub(1.0, smoothstep_Star_far);
const float_Star_power_in0 = float(0.350).toVar();
const smoothstep_Star_power = smoothstep(float_Star_power_in0, float_Star_power_in1, random_Star_number);
const gradient_Star_color_1 = sub(random_Star_number, 0.35000);
const gradient_Star_color_2 = div(gradient_Star_color_1, 0.30000);
const gradient_Star_color_3 = clamp(gradient_Star_color_2, 0.0, 1.0);
const gradient_Star_color_4 = mix(vec4(1.00000, 0.64531, 0.35098, 1.00000), vec4(1.00000, 1.00000, 1.00000, 1.00000), gradient_Star_color_3);
const gradient_Star_color_5 = sub(random_Star_number, 0.65000);
const gradient_Star_color_6 = div(gradient_Star_color_5, 0.35000);
const gradient_Star_color_7 = clamp(gradient_Star_color_6, 0.0, 1.0);
const gradient_Star_color = mix(gradient_Star_color_4, vec4(0.34728, 0.55261, 1.00000, 1.00000), gradient_Star_color_7);
const mul_Dust_glow = mul(vec4_Dust_color, smoothstep_Dust_light);
const mul_Star_light = mul(oneminus_Star, smoothstep_Star_power);
const float_Star_shine_inB = float(2.200).toVar();
const mul_Star_shine = mul(mul_Star_light, float_Star_shine_inB);
const mul_Stars = mul(gradient_Star_color, mul_Star_shine);
const add_Space = add(mul_Stars, mul_Dust_glow);
const mul_Seen_stars = mul(add_Space, gravity_lens_Lens.w);
const vec3_Sky = mul_Seen_stars.xyz;
const volume_Accretion_disc = marchVolume(density_Accretion_disc, leaveSphere, v_local_pos, 128.0, 110.00000, 0.0, vec3(-0.50000, 0.75000, 0.40000), vec4(1.00000, 1.00000, 1.00000, 1.00000).xyz, vec4(0.10228, 0.14436, 0.21590, 1.00000).xyz, 1.00000, 0.07000);
const max_Alpha = max(oneminus_Space_alpha, volume_Accretion_disc.w);
const mix_Seen = mix(vec3_Sky, volume_Accretion_disc.xyz, volume_Accretion_disc.w);
material.colorNode = mix_Seen.xyz;
material.opacityNode = max_Alpha;