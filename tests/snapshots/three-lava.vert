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
uniform float float_Inner_speed;
uniform float float_Outer_speed;
void main() {
      v_coord = uv;
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
