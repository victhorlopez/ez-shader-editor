precision highp float;
in vec3 position;
in vec3 normal;
in vec2 uv;
out vec2 v_coord;
out vec3 v_normal;
out vec3 v_pos;
uniform float u_time;
uniform vec3 cameraPosition;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform sampler2D u_ancientbrick_height_texture;
uniform vec4 vec4_Stones_Bricks_tint;
uniform float float_Lava_Outer_speed;
uniform float float_Lava_Inner_speed;

void material_Stones(out float out_vertex_offset) {
      vec4 color_Bricks_height = texture(u_ancientbrick_height_texture, v_coord);
      float float_Height_inB = 0.059;
      float mul_Height = color_Bricks_height.r * float_Height_inB;
      out_vertex_offset = mul_Height;
}

void main() {
      v_coord = uv;
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      vec4 color_Stones_height = texture(u_ancientbrick_height_texture, v_coord);
      float float_20 = 0.300;
      float float_151 = 0.000;
      float float_21 = 0.550;
      float smoothstep_2 = smoothstep(float_20,float_21,color_Stones_height.r);
      float oneminus_Lava_mask = 1.0 - smoothstep_2;
      float vertex_offset_of_Stones;
      material_Stones(vertex_offset_of_Stones);
      float mix_152 = mix(vertex_offset_of_Stones,float_151,oneminus_Lava_mask);
      pos += normal * mix_152;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
