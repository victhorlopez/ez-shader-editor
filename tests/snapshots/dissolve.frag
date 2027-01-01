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
      vec4 vec4_14 = vec4(0.000,0.278,1.000, 1.0);
      vec4 vec4_18 = vec4(0.502,0.502,0.502, 1.0);
      float float_22 = 0.000;
      float float_B2 = 0.500;
      float mul_2 = u_time * float_B2;
      float noise_8 = fractalNoise(v_local_pos * 4.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float cos_3 = cos(mul_2);
      float gradient_value_7_1 = v_local_pos.y - -0.45700;
      float gradient_value_7_2 = gradient_value_7_1 / 0.13700;
      float gradient_value_7_3 = clamp(gradient_value_7_2,0.0,1.0);
      float gradient_value_7_4 = mix(0.88600,0.12900,gradient_value_7_3);
      float gradient_value_7_5 = v_local_pos.y - -0.32000;
      float gradient_value_7_6 = gradient_value_7_5 / 0.29000;
      float gradient_value_7_7 = clamp(gradient_value_7_6,0.0,1.0);
      float gradient_value_7_8 = mix(gradient_value_7_4,0.89800,gradient_value_7_7);
      float gradient_value_7_9 = v_local_pos.y - -0.03000;
      float gradient_value_7_10 = gradient_value_7_9 / 0.08000;
      float gradient_value_7_11 = clamp(gradient_value_7_10,0.0,1.0);
      float gradient_value_7_12 = mix(gradient_value_7_8,0.91400,gradient_value_7_11);
      float gradient_value_7_13 = v_local_pos.y - 0.05000;
      float gradient_value_7_14 = gradient_value_7_13 / 0.15900;
      float gradient_value_7_15 = clamp(gradient_value_7_14,0.0,1.0);
      float gradient_value_7_16 = mix(gradient_value_7_12,0.07800,gradient_value_7_15);
      float gradient_value_7_17 = v_local_pos.y - 0.20900;
      float gradient_value_7_18 = gradient_value_7_17 / 0.28500;
      float gradient_value_7_19 = clamp(gradient_value_7_18,0.0,1.0);
      float gradient_value_7 = mix(gradient_value_7_16,0.89400,gradient_value_7_19);
      float remap_4_1 = cos_3 - -1.00000;
      float remap_4_2 = remap_4_1 * -0.50000;
      float remap_4 = remap_4_2 + 1.00000;
      float float_B10 = 0.030;
      float mul_9 = noise_8 * gradient_value_7;
      float add_10 = remap_4 + float_B10;
      float sub_16 = mul_9 - remap_4;
      float step_11 = step(add_10,mul_9);
      float float_B17 = 0.500;
      float add_17 = sub_16 + float_B17;
      float float_B13 = 20.000;
      float oneminus_12 = 1.0 - step_11;
      float mul_13 = oneminus_12 * float_B13;
      vec4 mul_15 = mul_13 * vec4_14;
       if (add_17 < u_alpha_threshold)
      {
           discard;
      }
      float specular_intensity = float_22;
      float gloss = 1.0;
      vec3 diffuse_color = vec4_18.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mul_15.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}