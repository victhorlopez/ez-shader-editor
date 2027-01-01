const input = convertToTexture(color);
const screenColor = (p) => input.sample(vec2(p.x, p.y.oneMinus()));
const passes = []; // what the effects draw in images of their own, effect.dispose() frees them
const keepPass = (pass) => { passes.push(pass); return pass; };
// what an effect reads, a texture: what is not one yet is drawn before
const getImage = (color) => (color === input ? input : keepPass(rtt(color)));
const screenBlur = (color, spread, sigma, resolutionScale) =>
    keepPass(gaussianBlur(getImage(color), spread, sigma, { resolutionScale }));
const v_coord = vec2(screenUV.x, screenUV.y.oneMinus()); // from the bottom
const scene_color_Scene = screenColor(v_coord);
const blur_Blurred = screenBlur(input, 1.00000, 9, 1);
const float_From_middle_inB = float(0.500).toVar();
const sub_From_middle = sub(v_coord.y, float_From_middle_inB);
const float_Out_of_focus_in0 = float(0.080).toVar();
const float_Out_of_focus_in1 = float(0.400).toVar();
const abs_Distance_to_middle = abs(sub_From_middle);
const smoothstep_Out_of_focus = smoothstep(float_Out_of_focus_in0, float_Out_of_focus_in1, abs_Distance_to_middle);
const mix_Image = mix(scene_color_Scene, blur_Blurred, smoothstep_Out_of_focus);
const effect = vec4(mix_Image.xyz, input.a);
effect.dispose = () => passes.forEach((pass) => pass.dispose());