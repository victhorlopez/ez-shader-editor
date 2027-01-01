precision highp float;
in vec3 position;
in vec3 normal;
in vec2 uv;
out vec3 v_normal;
out vec3 v_pos;
out vec3 v_local_pos;
uniform float u_time;
uniform vec3 cameraPosition;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform float float_Energy_Size;
uniform vec4 vec4_Energy_Hot_color;
uniform float float_Armor_Panel_size;
uniform vec4 vec4_Armor_Paint_color;
uniform float float_Energy_Speed;
uniform vec4 vec4_Energy_Glow_color;
uniform float float_Energy_Brightness;
void main() {
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      v_local_pos = pos;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
