const input = convertToTexture(color);
const screenColor = (p) => input.sample(vec2(p.x, p.y.oneMinus()));
const v_coord = vec2(screenUV.x, screenUV.y.oneMinus()); // from the bottom
const scene_color_Scene = screenColor(v_coord);
const effect = vec4(scene_color_Scene.xyz, input.a);