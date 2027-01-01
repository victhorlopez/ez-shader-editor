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
      float float_B2 = 0.500;
      float float_B20 = -0.820;
      float add_2 = v_instance + float_B2;
      float float_B3 = 10.000;
      vec3 mul_20 = v_local_pos * float_B20;
      float div_3 = add_2 / float_B3;
      float float_B5 = 10.000;
      float floor_4 = floor(div_3);
      float mul_5 = floor_4 * float_B5;
      float float_B15 = 0.250;
      float mul_15 = floor_4 * float_B15;
      float sub_6 = v_instance - mul_5;
      float float_B16 = 1.125;
      float sub_16 = mul_15 - float_B16;
      float add_8 = sub_6 + u_time;
      float float_B13 = 0.250;
      float mul_13 = sub_6 * float_B13;
      float float_B14 = 1.125;
      vec2 vec2_9 = vec2(add_8,floor_4);
      float sub_14 = mul_13 - float_B14;
      float noise_10 = fractalNoise(vec3(vec2_9 * 0.370, 0.0), 1.0);
      float float_B11 = 0.500;
      float sub_11 = noise_10 - float_B11;
      float float_B12 = 0.600;
      float mul_12 = sub_11 * float_B12;
      vec3 vec3_17 = vec3(sub_14,mul_12,sub_16);
      vec3 add_21 = mul_20 + vec3_17;
      pos += add_21;
      v_local_pos = pos;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
