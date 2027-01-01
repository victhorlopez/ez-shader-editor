// The light of the scene and its alpha threshold, that are uniforms of every material
import { LiteGraph } from './libraries.js';

export function addSceneGlobals(shader, value) {
    shader.globals.light_dir = { name: 'u_light_dir', value, getValue() { return [this.value.light_dir_x, this.value.light_dir_y, this.value.light_dir_z]; } };
    shader.globals.light_color = { name: 'u_light_color', is_color: true, value, getValue() { return LiteGraph.hexToColor(this.value.color, true); } };
    shader.globals.alpha_threshold = { name: 'u_alpha_threshold', value, getValue() { return this.value.alpha_threshold; } };
}
