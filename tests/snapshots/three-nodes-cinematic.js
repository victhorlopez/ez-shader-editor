const input = convertToTexture(color);
const depth = scenePass.getTextureNode('depth');
const projection_inverse = uniform(camera.projectionMatrixInverse);
// from the camera to what is seen, straight ahead
const screenDistance = (p) => {
    const point = vec2(p.x, p.y.oneMinus());
    return getViewPosition(point, depth.sample(point).x, projection_inverse).z.negate();
};
const passes = []; // what the effects draw in images of their own, effect.dispose() frees them
const keepPass = (pass) => { passes.push(pass); return pass; };
// what an effect reads, a texture: what is not one yet is drawn before
const getImage = (color) => (color === input ? input : keepPass(rtt(color)));
const screenGlow = (color, strength, radius, threshold) => keepPass(bloom(color, strength, radius, threshold)).rgb;
const screenOcclusion = (strength, radius) => {
    const occlusion = keepPass(ao(depth, null, camera));
    occlusion.scale = float(strength);
    occlusion.radius = float(radius);
    return keepPass(denoise(occlusion.getTextureNode(), { depth, camera })).r; // without the grain
};
const screenFocus = (color, distance, range, blur) =>
    keepPass(dof(getImage(color), screenDistance(v_coord).negate(), distance, range, blur));
// the edges are found in the colors as they are seen, and not in the linear ones
const getEdges = (color) => keepPass(rtt(vec4(sRGBTransferOETF(max(color.rgb, 0.0)), color.a)));
const fromEdges = (color) => vec4(sRGBTransferEOTF(color.rgb), color.a);
const screenFXAA = (color) => fromEdges(vec4(fxaa(getEdges(color))));
const v_coord = vec2(screenUV.x, screenUV.y.oneMinus()); // from the bottom
const vec2_Middle = vec2(0.500, 0.500).toVar();
const occlusion_Corners_x = screenOcclusion(1.50000, 0.30000).toVar();
const occlusion_Corners = vec4(mul(input.xyz, occlusion_Corners_x), input.w);
const distance_From_middle = distance(v_coord, vec2_Middle);
const float_Border_in1 = float(0.950).toVar();
const focus_Lens = screenFocus(occlusion_Corners, 1.70000, 1.50000, 3.00000);
const float_Border_in0 = float(0.350).toVar();
const smoothstep_Border = smoothstep(float_Border_in0, float_Border_in1, distance_From_middle);
const bloom_Glow_x = screenGlow(focus_Lens, 0.15000, 0.60000, 0.80000);
const bloom_Glow = vec4(add(focus_Lens.xyz, bloom_Glow_x), focus_Lens.w);
const oneminus_Light = sub(1.0, smoothstep_Border);
const tone_Tones = vec4(acesFilmicToneMapping(bloom_Glow.xyz, 1.20000), bloom_Glow.w);
const antialiasing_Edges = screenFXAA(tone_Tones);
const mul_Film = mul(antialiasing_Edges, oneminus_Light);
const effect = vec4(mul_Film.xyz, input.a);
effect.dispose = () => passes.forEach((pass) => pass.dispose());