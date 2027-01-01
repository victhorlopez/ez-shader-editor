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
vec3 noiseGradient(vec3 p) {
      p = fract(p * vec3(0.1031, 0.1030, 0.0973));
      p += dot(p, p.yxz + 33.33);
      return fract((p.xxy + p.yxx) * p.zyx) * 2.0 - 1.0;
}
float gradientNoise(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
      float n0 = mix(mix(dot(noiseGradient(i + vec3(0.0, 0.0, 0.0)), f - vec3(0.0, 0.0, 0.0)), dot(noiseGradient(i + vec3(1.0, 0.0, 0.0)), f - vec3(1.0, 0.0, 0.0)), u.x),
            mix(dot(noiseGradient(i + vec3(0.0, 1.0, 0.0)), f - vec3(0.0, 1.0, 0.0)), dot(noiseGradient(i + vec3(1.0, 1.0, 0.0)), f - vec3(1.0, 1.0, 0.0)), u.x), u.y);
      float n1 = mix(mix(dot(noiseGradient(i + vec3(0.0, 0.0, 1.0)), f - vec3(0.0, 0.0, 1.0)), dot(noiseGradient(i + vec3(1.0, 0.0, 1.0)), f - vec3(1.0, 0.0, 1.0)), u.x),
            mix(dot(noiseGradient(i + vec3(0.0, 1.0, 1.0)), f - vec3(0.0, 1.0, 1.0)), dot(noiseGradient(i + vec3(1.0, 1.0, 1.0)), f - vec3(1.0, 1.0, 1.0)), u.x), u.y);
      return mix(n0, n1, u.z);
}
float fractalNoise(vec3 p, float octaves) {
      float sum = 0.0;
      float total = 0.0;
      float amplitude = 1.0;
      for (int i = 0; i < 6; i++) {
            if (float(i) >= octaves) break;
            sum += amplitude * gradientNoise(p);
            total += amplitude;
            amplitude *= 0.5;
            p = p * 2.0 + 17.3;
      }
      return clamp(0.5 + 0.9 * sum / total, 0.0, 1.0);
}
void main() {
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      v_instance = float(gl_InstanceID);
      v_local_pos = pos;
      float row_1_1 = v_instance + 0.5;
      float row_1_2 = row_1_1 / 10.00000;
      float row_1 = floor(row_1_2);
      float column_1_1 = row_1 * 10.00000;
      float column_1 = v_instance - column_1_1;
      float grid_1_1 = column_1 - 4.50000;
      float grid_1_2 = grid_1_1 * 0.25000;
      float grid_1_3 = row_1 - 4.50000;
      float grid_1_4 = grid_1_3 * 0.25000;
      vec3 grid_1 = vec3(grid_1_2,0.0,grid_1_4);
      vec3 vec3_7 = vec3(0.000,1.000,0.000);
      float float_B10 = -0.820;
      float add_3 = column_1 + u_time;
      vec3 mul_10 = v_local_pos * float_B10;
      vec2 vec2_4 = vec2(add_3,row_1);
      float noise_5 = fractalNoise(vec3(vec2_4 * 0.370, 0.0), 1.0);
      float remap_6_1 = noise_5 - 0.00000;
      float remap_6_2 = remap_6_1 * 0.60000;
      float remap_6 = remap_6_2 + -0.30000;
      vec3 mul_8 = remap_6 * vec3_7;
      vec3 add_11 = grid_1 + mul_8;
      vec3 add_12 = add_11 + mul_10;
      pos += add_12;
      v_local_pos = pos;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
