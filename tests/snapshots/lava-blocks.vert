precision mediump float;
attribute vec3 a_vertex;
attribute vec3 a_normal;
attribute vec2 a_coord;
varying vec2 v_coord;
varying vec3 v_normal;
varying vec3 v_pos;
uniform float u_time;
uniform vec3 u_eye;
uniform mat4 u_mvp;
uniform mat4 u_model;
uniform mat4 u_viewprojection;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform sampler2D u_ancientbrick_height_texture;
uniform float float_Lava_Outer_speed;
uniform float float_Lava_Inner_speed;
void main() {
      v_coord = a_coord;
      v_normal = (u_model * vec4(a_normal, 0.0)).xyz;
      vec3 pos = a_vertex;
      vec4 color_Bricks_height = texture2D(u_ancientbrick_height_texture, v_coord);
      float float_Height_inB = 0.100;
      float mul_Height = color_Bricks_height.r * float_Height_inB;
      pos += a_normal * mul_Height;
      v_pos = (u_model * vec4(pos,1.0)).xyz;
      gl_Position = u_mvp * vec4(pos,1.0);
}
