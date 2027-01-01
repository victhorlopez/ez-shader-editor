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
uniform samplerCube u_cube_default_texture;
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
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      float float_4 = 0.887;
      float float_5 = 0.130;
      float float_8 = 0.900;
      float float_11 = 0.080;
      float float_14 = 0.894;
      vec4 vec4_27 = vec4(0.502,0.502,0.502, 1.0);
      vec4 vec4_28 = vec4(0.000,0.278,1.000, 1.0);
      float float_36 = 0.000;
      float noise_17 = fractalNoise(v_local_pos * 4.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float float_B20 = 0.500;
      float float_B29 = 20.000;
      float mul_20 = u_time * float_B20;
      float float_B3 = 0.500;
      vec4 mul_29 = vec4_28 * float_B29;
      float add_3 = v_local_pos.y + float_B3;
      float float_60 = 0.040;
      float cos_21 = cos(mul_20);
      float float_61 = 0.180;
      float float_90 = 0.180;
      float smoothstep_6 = smoothstep(float_60,float_61,add_3);
      float float_91 = 0.500;
      float float_121 = 0.710;
      float float_120 = 0.550;
      float smoothstep_9 = smoothstep(float_90,float_91,add_3);
      float smoothstep_12 = smoothstep(float_120,float_121,add_3);
      float float_151 = 0.990;
      float float_150 = 0.710;
      float float_B22 = -0.500;
      float smoothstep_15 = smoothstep(float_150,float_151,add_3);
      float mul_22 = cos_21 * float_B22;
      float float_B23 = 0.500;
      float mix_7 = mix(float_4,float_5,smoothstep_6);
      float add_23 = mul_22 + float_B23;
      float mix_10 = mix(mix_7,float_8,smoothstep_9);
      float float_B24 = 0.030;
      float add_24 = add_23 + float_B24;
      float mix_13 = mix(mix_10,float_11,smoothstep_12);
      float mix_16 = mix(mix_13,float_14,smoothstep_15);
      float mul_18 = noise_17 * mix_16;
      float step_25 = step(add_24,mul_18);
      float float_A26 = 1.000;
      float sub_31 = mul_18 - add_23;
      float sub_26 = float_A26 - step_25;
      float float_B32 = 0.500;
      float add_32 = sub_31 + float_B32;
      vec4 mul_30 = mul_29 * sub_26;
       if (add_32 < u_alpha_threshold)
      {
           discard;
      }
      float specular_intensity = float_36;
      float gloss = 1.0;
      vec3 diffuse_color = vec4_27.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mul_30.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}