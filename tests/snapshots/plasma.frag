#extension GL_OES_standard_derivatives : enable
precision mediump float;
varying vec3 v_normal;
varying vec3 v_pos;
varying vec3 v_local_pos;
uniform float u_time;
uniform vec3 u_eye;
uniform vec4 u_color;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform vec4 vec4_Hot_color;
uniform float float_Speed;
uniform samplerCube u_cube_default_texture;
uniform float float_Size;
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
float ridgedNoise(vec3 p, float octaves) {
      float sum = 0.0;
      float total = 0.0;
      float amplitude = 1.0;
      for (int i = 0; i < 6; i++) {
            if (float(i) >= octaves) break;
            sum += amplitude * pow(1.0 - min(abs(gradientNoise(p)) * 2.5, 1.0), 2.0);
            total += amplitude;
            amplitude *= 0.5;
            p = p * 2.0 + 17.3;
      }
      return sum / total;
}
uniform vec4 vec4_Glow_color;
uniform float float_Brightness;
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec4 vec4_Dark = vec4(0.020,0.020,0.020, 1.0);
      vec3 mul_Sized_position = v_local_pos * float_Size;
      float mul_Flow_time = u_time * float_Speed;
      float float_Wave_place_inB = 7.000;
      float mul_Wave_place = v_local_pos.y * float_Wave_place_inB;
      float noise_Plasma = ridgedNoise(mul_Sized_position * 1.000 + vec3(0.0, 0.0, mul_Flow_time), 3.0);
      float float_Wave_time_inB = 3.600;
      float mul_Wave_time = mul_Flow_time * float_Wave_time_inB;
      float remap_Plasma_strength_1 = noise_Plasma - 0.20000;
      float remap_Plasma_strength_2 = remap_Plasma_strength_1 * 1.21429;
      float remap_Plasma_strength_3 = remap_Plasma_strength_2 + 0.25000;
      float remap_Plasma_strength = clamp(remap_Plasma_strength_3,0.25000,1.10000);
      float sub_Wave_angle = mul_Wave_place - mul_Wave_time;
      float sin_Wave = sin(sub_Wave_angle);
      float remap_Pulse_1 = sin_Wave - -1.00000;
      float remap_Pulse_2 = remap_Pulse_1 * 0.35000;
      float remap_Pulse = remap_Pulse_2 + 0.45000;
      float float_Heat_in1 = 1.350;
      float mul_Energy = remap_Plasma_strength * remap_Pulse;
      float float_Heat_in0 = 0.500;
      float smoothstep_Heat = smoothstep(float_Heat_in0,float_Heat_in1,mul_Energy);
      float mul_Light_amount = mul_Energy * float_Brightness;
      vec4 mix_Plasma_color = mix(vec4_Glow_color,vec4_Hot_color,smoothstep_Heat);
      vec4 mul_Light = mix_Plasma_color * mul_Light_amount;
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = vec4_Dark.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mul_Light.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}