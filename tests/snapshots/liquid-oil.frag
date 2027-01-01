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
      vec3 vec3_Step_x = vec3(0.020,0.000,0.000);
      vec3 vec3_Step_y = vec3(0.000,0.020,0.000);
      vec3 vec3_Step_z = vec3(0.000,0.000,0.020);
      vec3 pixel_normal_ws = normal;
      float float_Slow_time_inB = 0.060;
      float mul_Slow_time = u_time * float_Slow_time_inB;
      vec3 add_Next_x = v_local_pos + vec3_Step_x;
      vec3 add_Next_y = v_local_pos + vec3_Step_y;
      vec3 add_Next_z = v_local_pos + vec3_Step_z;
      float noise_Waves = fractalNoise(v_local_pos * 2.600 + vec3(0.0, 0.0, mul_Slow_time), 1.0);
      float noise_Waves_x_id17 = fractalNoise(add_Next_x * 2.600 + vec3(0.0, 0.0, mul_Slow_time), 1.0);
      float noise_Waves_y_id21 = fractalNoise(add_Next_y * 2.600 + vec3(0.0, 0.0, mul_Slow_time), 1.0);
      float noise_Waves_z = fractalNoise(add_Next_z * 2.600 + vec3(0.0, 0.0, mul_Slow_time), 1.0);
      float sub_Slope_x = noise_Waves_x_id17 - noise_Waves;
      float sub_Slope_y = noise_Waves_y_id21 - noise_Waves;
      float sub_Slope_z = noise_Waves_z - noise_Waves;
      vec3 vec3_Slope_id27 = vec3(sub_Slope_x,sub_Slope_y,sub_Slope_z);
      float float_Slope_strength_inB = 8.000;
      vec3 mul_Slope_strength = vec3_Slope_id27 * float_Slope_strength_inB;
      vec3 sub_Tilted = pixel_normal_ws - mul_Slope_strength;
      vec3 normalize_Ripples = normalize(sub_Tilted);
      normal = normalize(normalize_Ripples.xyz);
      vec4 vec4_Black_chrome = vec4(0.137,0.149,0.180, 1.0);
      float noise_Swirl = fractalNoise(v_local_pos * 1.600 + vec3(0.0, 0.0, mul_Slow_time), 2.0);
      float float_Swirl_size_inB = 0.900;
      float mul_Swirl_size = noise_Swirl * float_Swirl_size_inB;
      vec3 add_Twisted_position = v_local_pos + mul_Swirl_size;
      float noise_Film = fractalNoise(add_Twisted_position * 2.000 + vec3(0.0, 0.0, mul_Slow_time), 3.0);
      float float_Film_bands_inB = 3.400;
      float float_Oil_mask_in1 = 0.520;
      float float_Oil_mask_in0 = 0.300;
      float mul_Film_bands = noise_Film * float_Film_bands_inB;
      float smoothstep_Oil_mask = smoothstep(float_Oil_mask_in0,float_Oil_mask_in1,noise_Film);
      float fresnel_fresnel_Side = dot(normalize_Ripples, -view_dir);
      float fresnel_Side = pow( 1.0 - clamp(fresnel_fresnel_Side,0.0,1.0), 1.0);
      float add_Film_thickness = mul_Film_bands + fresnel_Side;
      float fract_Film_order = fract(add_Film_thickness);
      float gradient_Oil_colors_1 = fract_Film_order - 0.00000;
      float gradient_Oil_colors_2 = gradient_Oil_colors_1 / 0.20000;
      float gradient_Oil_colors_3 = clamp(gradient_Oil_colors_2,0.0,1.0);
      vec4 gradient_Oil_colors_4 = mix(vec4(0.227,0.102,0.549, 1.0),vec4(0.039,0.498,0.816, 1.0),gradient_Oil_colors_3);
      float gradient_Oil_colors_5 = fract_Film_order - 0.20000;
      float gradient_Oil_colors_6 = gradient_Oil_colors_5 / 0.20000;
      float gradient_Oil_colors_7 = clamp(gradient_Oil_colors_6,0.0,1.0);
      vec4 gradient_Oil_colors_8 = mix(gradient_Oil_colors_4,vec4(0.071,0.769,0.604, 1.0),gradient_Oil_colors_7);
      float gradient_Oil_colors_9 = fract_Film_order - 0.40000;
      float gradient_Oil_colors_10 = gradient_Oil_colors_9 / 0.20000;
      float gradient_Oil_colors_11 = clamp(gradient_Oil_colors_10,0.0,1.0);
      vec4 gradient_Oil_colors_12 = mix(gradient_Oil_colors_8,vec4(0.91,0.698,0.227, 1.0),gradient_Oil_colors_11);
      float gradient_Oil_colors_13 = fract_Film_order - 0.60000;
      float gradient_Oil_colors_14 = gradient_Oil_colors_13 / 0.20000;
      float gradient_Oil_colors_15 = clamp(gradient_Oil_colors_14,0.0,1.0);
      vec4 gradient_Oil_colors_16 = mix(gradient_Oil_colors_12,vec4(0.878,0.208,0.541, 1.0),gradient_Oil_colors_15);
      float gradient_Oil_colors_17 = fract_Film_order - 0.80000;
      float gradient_Oil_colors_18 = gradient_Oil_colors_17 / 0.20000;
      float gradient_Oil_colors_19 = clamp(gradient_Oil_colors_18,0.0,1.0);
      vec4 gradient_Oil_colors = mix(gradient_Oil_colors_16,vec4(0.227,0.102,0.549, 1.0),gradient_Oil_colors_19);
      vec4 mix_Color = mix(vec4_Black_chrome,gradient_Oil_colors,smoothstep_Oil_mask);
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = mix_Color.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = vec3(0.0);
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}