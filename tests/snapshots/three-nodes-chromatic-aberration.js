const input = convertToTexture(color);
const screenColor = (p) => input.sample(vec2(p.x, p.y.oneMinus()));
const v_coord = vec2(screenUV.x, screenUV.y.oneMinus()); // from the bottom
const vec2_Middle = vec2(0.500, 0.500).toVar();
const scene_color_Scene = screenColor(v_coord);
const sub_From_middle = sub(v_coord, vec2_Middle);
const float_Offset_inB = float(0.020).toVar();
const mul_Offset = mul(sub_From_middle, float_Offset_inB);
const add_Out = add(v_coord, mul_Offset);
const sub_In = sub(v_coord, mul_Offset);
const scene_color_Scene_in = screenColor(add_Out);
const scene_color_Scene_out = screenColor(sub_In);
const vec3_Color = vec3(scene_color_Scene_out.x, scene_color_Scene.y, scene_color_Scene_in.z);
const effect = vec4(vec3_Color.xyz, input.a);