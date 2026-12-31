precision mediump float;
attribute vec3 a_vertex;
attribute vec3 a_normal;
attribute vec2 a_coord;
varying vec2 v_coord;
varying vec3 v_normal;
varying vec3 v_pos;
uniform vec3 u_eye;
uniform mat4 u_mvp;
uniform mat4 u_model;
uniform mat4 u_viewprojection;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform sampler2D u_ancientbrick_height_texture;
uniform vec4 vec4_46;
void main() {
      v_coord = a_coord;
      v_normal = (u_model * vec4(a_normal, 0.0)).xyz;
      vec3 pos = a_vertex;
      vec4 color_32 = texture2D(u_ancientbrick_height_texture, v_coord);
      float float_B56 = 0.059;
      float mul_56 = color_32.r * float_B56;
      pos += a_normal * mul_56;
      v_pos = (u_model * vec4(pos,1.0)).xyz;
      gl_Position = u_mvp * vec4(pos,1.0);
}
