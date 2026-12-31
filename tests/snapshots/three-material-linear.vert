precision highp float;
in vec3 position;
in vec3 normal;
in vec2 uv;
out vec2 v_coord;
out vec3 v_normal;
out vec3 v_pos;
uniform vec3 cameraPosition;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform sampler2D u_ancientbrick_height_texture;
uniform vec4 vec4_46;
void main() {
      v_coord = uv;
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      vec4 color_32 = texture(u_ancientbrick_height_texture, v_coord);
      float float_B56 = 0.059;
      float mul_56 = color_32.r * float_B56;
      pos += normal * mul_56;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
