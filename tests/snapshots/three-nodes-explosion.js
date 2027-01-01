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
const turbulentVolumeNoise = (p, octaves) => {
    let sum = float(0.0), total = 0, amplitude = 1;
    for (let i = 0; i < octaves; i++) {
        sum = sum.add(abs(volumeNoise(p)).mul(amplitude));
        total += amplitude;
        amplitude *= 0.5;
        p = p.mul(2.0).add(17.3);
    }
    return clamp(sum.mul(2.2 / total), 0.0, 1.0);
};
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
const material = new THREE.MeshBasicNodeMaterial();
const u_time = time;
const v_local_pos = positionLocal;
const density_Fireball = (v_local_pos) => {
    const float_Speed_inB = float(0.300).toVar();
    const mul_Speed = mul(u_time, float_Speed_inB);
    const fract_Moment = fract(mul_Speed);
    const float_Fading_in1 = float(1.000).toVar();
    const float_Fading_in0 = float(0.550).toVar();
    const oneminus_Left = sub(1.0, fract_Moment);
    const float_Cold_inB = float(0.450).toVar();
    const smoothstep_Fading = smoothstep(float_Fading_in0, float_Fading_in1, fract_Moment);
    const float_Slower_inB = float(4.000).toVar();
    const mul_Cold = mul(fract_Moment, float_Cold_inB);
    const pow_Slower = pow(oneminus_Left, float_Slower_inB);
    const oneminus_Still_there = sub(1.0, smoothstep_Fading);
    const remap_Size_1 = sub(pow_Slower, 0.00000);
    const remap_Size_2 = mul(remap_Size_1, -0.40000);
    const remap_Size = add(remap_Size_2, 0.52000);
    const div_In_the_ball = div(v_local_pos, remap_Size);
    const length_Radius = length(div_In_the_ball);
    const noise_Rolls = turbulentVolumeNoise(add(mul(div_In_the_ball, 2.200), vec3(0.0, 0.0, u_time)), 5.0);
    const float_Bumps_inB = float(0.600).toVar();
    const float_Outer_inB = float(1.100).toVar();
    const mul_Bumps = mul(noise_Rolls, float_Bumps_inB);
    const mul_Outer = mul(noise_Rolls, float_Outer_inB);
    const sub_Ragged_radius = sub(length_Radius, mul_Bumps);
    const float_Empty_in1 = float(0.600).toVar();
    const add_Coldness = add(mul_Outer, mul_Cold);
    const float_Empty_in0 = float(0.420).toVar();
    const smoothstep_Empty = smoothstep(float_Empty_in0, float_Empty_in1, sub_Ragged_radius);
    const gradient_Heat_1 = sub(add_Coldness, 0.20000);
    const gradient_Heat_2 = div(gradient_Heat_1, 0.14000);
    const gradient_Heat_3 = clamp(gradient_Heat_2, 0.0, 1.0);
    const gradient_Heat_4 = mix(vec4(1.00000, 0.92222, 0.68658, 1.00000), vec4(1.00000, 0.52721, 0.06838, 1.00000), gradient_Heat_3);
    const gradient_Heat_5 = sub(add_Coldness, 0.34000);
    const gradient_Heat_6 = div(gradient_Heat_5, 0.12000);
    const gradient_Heat_7 = clamp(gradient_Heat_6, 0.0, 1.0);
    const gradient_Heat_8 = mix(gradient_Heat_4, vec4(1.00000, 0.14436, 0.00694, 1.00000), gradient_Heat_7);
    const gradient_Heat_9 = sub(add_Coldness, 0.46000);
    const gradient_Heat_10 = div(gradient_Heat_9, 0.12000);
    const gradient_Heat_11 = clamp(gradient_Heat_10, 0.0, 1.0);
    const gradient_Heat_12 = mix(gradient_Heat_8, vec4(0.39180, 0.01305, 0.00186, 1.00000), gradient_Heat_11);
    const gradient_Heat_13 = sub(add_Coldness, 0.58000);
    const gradient_Heat_14 = div(gradient_Heat_13, 0.12000);
    const gradient_Heat_15 = clamp(gradient_Heat_14, 0.0, 1.0);
    const gradient_Heat_16 = mix(gradient_Heat_12, vec4(0.02323, 0.00745, 0.00610, 1.00000), gradient_Heat_15);
    const gradient_Heat_17 = sub(add_Coldness, 0.70000);
    const gradient_Heat_18 = div(gradient_Heat_17, 0.20000);
    const gradient_Heat_19 = clamp(gradient_Heat_18, 0.0, 1.0);
    const gradient_Heat = mix(gradient_Heat_16, vec4(0.00854, 0.00694, 0.00657, 1.00000), gradient_Heat_19);
    const float_Shine_in0 = float(0.200).toVar();
    const float_Shine_in1 = float(0.650).toVar();
    const smoothstep_Shine = smoothstep(float_Shine_in0, float_Shine_in1, add_Coldness);
    const oneminus_Ball = sub(1.0, smoothstep_Empty);
    const remap_Glow_1 = sub(smoothstep_Shine, 0.00000);
    const remap_Glow_2 = mul(remap_Glow_1, -2.50000);
    const remap_Glow = add(remap_Glow_2, 3.50000);
    const mul_Smoke = mul(oneminus_Ball, oneminus_Still_there);
    const mul_Fire = mul(gradient_Heat, remap_Glow);
    return { density: mul_Smoke, color: mul_Fire.xyz };
};
const volume_Fireball = marchVolume(density_Fireball, leaveSphere, v_local_pos, 64.0, 45.00000, 0.0, vec3(-0.50000, 0.75000, 0.40000), vec4(1.00000, 1.00000, 1.00000, 1.00000).xyz, vec4(0.10228, 0.14436, 0.21590, 1.00000).xyz);
material.colorNode = volume_Fireball.xyz.xyz;
material.opacityNode = volume_Fireball.w;