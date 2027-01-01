precision highp float;
in vec3 position;
in vec3 normal;
in vec2 uv;
out vec3 v_normal;
out vec3 v_pos;
out vec3 v_local_pos;
out float v_instance;
uniform float u_time;
uniform vec3 cameraPosition;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
void main() {
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      v_instance = float(gl_InstanceID);
      float float_B11 = -0.003;
      float mul_11 = v_instance * float_B11;
      pos += normal * mul_11;
      v_local_pos = pos;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
