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
uniform vec4 vec4_Stones_Bricks_tint;
uniform float float_Lava_Outer_speed;
uniform float float_Lava_Inner_speed;

void material_Stones(out float out_vertex_offset) {
      vec4 color_Bricks_height = texture2D(u_ancientbrick_height_texture, v_coord);
      float float_Height_inB = 0.059;
      float mul_Height = color_Bricks_height.r * float_Height_inB;
      out_vertex_offset = mul_Height;
}

void main() {
      v_coord = a_coord;
      v_normal = (u_model * vec4(a_normal, 0.0)).xyz;
      vec3 pos = a_vertex;
      vec4 color_Stones_height = texture2D(u_ancientbrick_height_texture, v_coord);
      float float_20 = 0.300;
      float float_151 = 0.000;
      float float_21 = 0.550;
      float smoothstep_2 = smoothstep(float_20,float_21,color_Stones_height.r);
      float oneminus_Lava_mask = 1.0 - smoothstep_2;
      float vertex_offset_of_Stones;
      material_Stones(vertex_offset_of_Stones);
      float mix_152 = mix(vertex_offset_of_Stones,float_151,oneminus_Lava_mask);
      pos += a_normal * mix_152;
      v_pos = (u_model * vec4(pos,1.0)).xyz;
      gl_Position = u_mvp * vec4(pos,1.0);
}
