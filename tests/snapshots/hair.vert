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
uniform vec4 vec4_Hair_color;
uniform float float_Waviness;
void main() {
      v_coord = a_coord;
      v_normal = (u_model * vec4(a_normal, 0.0)).xyz;
      vec3 pos = a_vertex;
      float float_Wave_U_inB = 7.000;
      float mul_Wave_U = v_coord.x * float_Wave_U_inB;
      float oneminus_Length = 1.0 - v_coord.y;
      float float_Wave_V_inB = 2.200;
      float mul_Wave_V = oneminus_Length * float_Wave_V_inB;
      float float_Lock_V_inB = 0.900;
      float mul_Lock_V = oneminus_Length * float_Lock_V_inB;
      vec2 vec2_Wave_coordinates = vec2(mul_Wave_U,mul_Wave_V);
      float noise_Waves = fractalNoise(vec3(vec2_Wave_coordinates * 1.000, 0.0), 2.0);
      float float_Centered_waves_inB = 0.500;
      float sub_Centered_waves = noise_Waves - float_Centered_waves_inB;
      float mul_Bend = sub_Centered_waves * float_Waviness;
      float add_Across = v_coord.x + mul_Bend;
      float float_Lock_U_inB = 26.000;
      float mul_Lock_U = add_Across * float_Lock_U_inB;
      vec2 vec2_Lock_coordinates = vec2(mul_Lock_U,mul_Lock_V);
      float noise_Locks = fractalNoise(vec3(vec2_Lock_coordinates * 1.000, 0.0), 2.0);
      float float_Volume_inB = 0.050;
      float mul_Volume = noise_Locks * float_Volume_inB;
      pos += a_normal * mul_Volume;
      v_pos = (u_model * vec4(pos,1.0)).xyz;
      gl_Position = u_mvp * vec4(pos,1.0);
}
