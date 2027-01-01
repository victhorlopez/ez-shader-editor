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
      v_coord = uv;
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      float float_B8 = 0.600;
      float mul_8 = u_time * float_B8;
      float noise_Waves = fractalNoise(vec3(v_coord * 7.000, mul_8), 2.0);
      float float_Height_inB = 0.030;
      float mul_Height = noise_Waves * float_Height_inB;
      pos += normal * mul_Height;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
