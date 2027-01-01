const input = convertToTexture(color);
const passes = []; // what the effects draw in images of their own, effect.dispose() frees them
const keepPass = (pass) => { passes.push(pass); return pass; };
const screenGlow = (color, strength, radius, threshold) => keepPass(bloom(color, strength, radius, threshold)).rgb;
// the edges are found in the colors as they are seen, and not in the linear ones
const getEdges = (color) => keepPass(rtt(vec4(sRGBTransferOETF(max(color.rgb, 0.0)), color.a)));
const fromEdges = (color) => vec4(sRGBTransferEOTF(color.rgb), color.a);
const screenFXAA = (color) => fromEdges(vec4(fxaa(getEdges(color))));
const bloom_Glow_x = screenGlow(input, 1.50000, 0.50000, 0.50000);
const bloom_Glow = vec4(add(input.xyz, bloom_Glow_x), input.w);
const tone_Tones = vec4(acesFilmicToneMapping(bloom_Glow.xyz, 1.00000), bloom_Glow.w);
const antialiasing_Edges = screenFXAA(tone_Tones);
const effect = vec4(antialiasing_Edges.xyz, input.a);
effect.dispose = () => passes.forEach((pass) => pass.dispose());