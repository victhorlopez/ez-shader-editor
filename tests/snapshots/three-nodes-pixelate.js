const input = convertToTexture(color);
const screenColor = (p) => input.sample(vec2(p.x, p.y.oneMinus()));
const screenPixels = () => vec2(screenSize);
const v_coord = vec2(screenUV.x, screenUV.y.oneMinus()); // from the bottom
const screen_size_Size = screenPixels().toVar();
const screen_size_Size_x = div(vec2(1.0, 1.0), screen_size_Size);
const screen_size_Size_y = div(screen_size_Size.x, screen_size_Size.y);
const float_Pixel_size = float(8.000).toVar();
const div_Blocks = div(screen_size_Size, float_Pixel_size);
const mul_In_blocks = mul(v_coord, div_Blocks);
const floor_Block = floor(mul_In_blocks);
const float_Middle_inB = float(0.500).toVar();
const add_Middle = add(floor_Block, float_Middle_inB);
const div_Block_UV = div(add_Middle, div_Blocks);
const scene_color_Scene = screenColor(div_Block_UV);
const effect = vec4(scene_color_Scene.xyz, input.a);