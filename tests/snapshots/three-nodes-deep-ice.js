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
// the same for the cube. A direction can't be 0, it divides
const leaveBox = (start, ray) => {
    const safe = select(abs(ray).lessThan(0.00001), vec3(0.00001), ray).toVar();
    const sides = max(start.negate().sub(0.5).div(safe), start.negate().add(0.5).div(safe)).toVar();
    return max(min(min(sides.x, sides.y), sides.z), 0.0);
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
const v_pos = positionWorld;
const v_local_pos = positionLocal;
let normal = negateOnBackSide(normalWorldGeometry);
const density_Inside = (v_local_pos) => {
    const vec4_Blue = vec4(0.01165, 0.23791, 0.50861, 1.00000).toVar();
    const vec4_White = vec4(0.88788, 0.96399, 1.00000, 1.00000).toVar();
    const noise_Wander = fractalVolumeNoise(add(mul(v_local_pos, 2.000), vec3(0.0, 0.0, 0.0)), 2.0);
    const noise_Broken = fractalVolumeNoise(add(mul(v_local_pos, 6.000), vec3(0.0, 0.0, 0.0)), 3.0);
    const length_Radius = length(v_local_pos);
    const float_Wander_size_inB = float(0.250).toVar();
    const float_Where_in1 = float(0.620).toVar();
    const float_Where_in0 = float(0.450).toVar();
    const mul_Wander_size = mul(noise_Wander, float_Wander_size_inB);
    const smoothstep_Where = smoothstep(float_Where_in0, float_Where_in1, noise_Broken);
    const add_Bent = add(v_local_pos, mul_Wander_size);
    const add_Ragged = add(length_Radius, mul_Wander_size);
    const float_Outside_in1 = float(0.500).toVar();
    const float_Outside_in0 = float(0.150).toVar();
    const noise_Sheets = ridgedVolumeNoise(add(mul(add_Bent, 1.700), vec3(0.0, 0.0, 0.0)), 1.0);
    const float_Thin_sheets_in1 = float(0.990).toVar();
    const smoothstep_Outside = smoothstep(float_Outside_in0, float_Outside_in1, add_Ragged);
    const float_Thin_sheets_in0 = float(0.900).toVar();
    const smoothstep_Thin_sheets = smoothstep(float_Thin_sheets_in0, float_Thin_sheets_in1, noise_Sheets);
    const oneminus_Middle = sub(1.0, smoothstep_Outside);
    const mul_Cracks = mul(smoothstep_Thin_sheets, smoothstep_Where);
    const float_Milk_shape_in0 = float(0.200).toVar();
    const mul_Milk = mul(oneminus_Middle, noise_Broken);
    const float_Milk_shape_in1 = float(0.600).toVar();
    const smoothstep_Milk_shape = smoothstep(float_Milk_shape_in0, float_Milk_shape_in1, mul_Milk);
    const float_Milk_amount_inB = float(0.100).toVar();
    const float_Body_inB = float(0.035).toVar();
    const mul_Milk_amount = mul(smoothstep_Milk_shape, float_Milk_amount_inB);
    const add_Body = add(mul_Milk_amount, float_Body_inB);
    const float_Whiteness_in1 = float(0.300).toVar();
    const float_Whiteness_in0 = float(0.030).toVar();
    const add_White_ice = add(mul_Cracks, add_Body);
    const smoothstep_Whiteness = smoothstep(float_Whiteness_in0, float_Whiteness_in1, add_White_ice);
    const mix_Ice_color = mix(vec4_Blue, vec4_White, smoothstep_Whiteness);
    return { density: add_White_ice, color: mix_Ice_color.xyz };
};
const v_local_pos_ny = add(v_local_pos, dFdy(v_local_pos));
const v_local_pos_nx_ny = add(v_local_pos_ny, dFdx(v_local_pos_ny));
const v_local_pos_nx = add(v_local_pos, dFdx(v_local_pos));
const noise_Bumps = fractalNoise(add(mul(v_local_pos, 5.000), vec3(0.0, 0.0, 0.0)), 3.0);
const noise_Bumps_nx = fractalNoise(add(mul(v_local_pos_nx, 5.000), vec3(0.0, 0.0, 0.0)), 3.0);
const noise_Bumps_ny = fractalNoise(add(mul(v_local_pos_ny, 5.000), vec3(0.0, 0.0, 0.0)), 3.0);
const noise_Bumps_nx_ny = fractalNoise(add(mul(v_local_pos_nx_ny, 5.000), vec3(0.0, 0.0, 0.0)), 3.0);
const bump_Relief_x = cross(dFdy(v_pos), normal);
const bump_Relief_y = cross(normal, dFdx(v_pos));
const bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
const bump_Relief_slope = mul(sign(bump_Relief_det), add(mul(sub(noise_Bumps_nx, noise_Bumps), bump_Relief_x), mul(sub(noise_Bumps_ny, noise_Bumps), bump_Relief_y)));
const bump_Relief = normalize(sub(mul(abs(bump_Relief_det), normal), mul(bump_Relief_slope, 0.0300)));
normal = normalize(bump_Relief.xyz);
const float_Wet_skin = float(1.000).toVar();
const float_Wet_shine = float(0.040).toVar();
const vec4_Tint = vec4(0.46236, 0.75999, 0.91356, 1.00000).toVar();
const float_Index = float(1.310).toVar();
const float_Thick = float(0.600).toVar();
const remap_Wet_1 = sub(noise_Bumps, 0.40000);
const remap_Wet_2 = mul(remap_Wet_1, 0.63333);
const remap_Wet = add(remap_Wet_2, 0.03000);
const volume_Inside = marchVolume(density_Inside, leaveBox, v_local_pos, 128.0, 22.00000, 3.0, vec3(-0.50000, 0.75000, 0.40000), vec4(1.00000, 1.00000, 1.00000, 1.00000).xyz, vec4(0.06838, 0.33273, 0.57706, 1.00000).xyz, 1.31000);
const oneminus_Clear = sub(1.0, volume_Inside.w);
const mul_Seen_ice = mul(volume_Inside.xyz, volume_Inside.w);
const float_Ice_light_inB = float(0.800).toVar();
const mul_Ice_light = mul(mul_Seen_ice, float_Ice_light_inB);
material.colorNode = vec4_Tint.xyz;
material.emissiveNode = mul_Ice_light.xyz;
material.roughnessNode = remap_Wet;
material.iorNode = float_Index;
material.clearcoatNode = float_Wet_skin;
material.clearcoatRoughnessNode = float_Wet_shine;
material.transmissionNode = oneminus_Clear;
material.thicknessNode = float_Thick;
material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space