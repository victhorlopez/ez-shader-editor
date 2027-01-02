#extension GL_OES_standard_derivatives : enable
precision mediump float;
varying vec3 v_normal;
varying vec3 v_pos;
varying vec3 v_local_pos;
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
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec3 vec3_Axis_along = vec3(0.900,-0.450,0.250);
      vec3 vec3_Axis_across = vec3(1.500,3.000,0.800);
      vec3 vec3_Axis_deep = vec3(-0.300,0.100,1.100);
      vec4 vec4_Grey_line = vec4(0.659,0.604,0.549, 1.0);
      float noise_Flow = fractalNoise(v_local_pos * 2.500 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Broken_parts = fractalNoise(v_local_pos * 11.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Clouds = fractalNoise(v_local_pos * 2.400 + vec3(0.0, 0.0, 0.0), 4.0);
      float dot_Stone_along = dot(v_local_pos,vec3_Axis_along);
      float dot_Stone_across = dot(v_local_pos,vec3_Axis_across);
      float dot_Stone_deep = dot(v_local_pos,vec3_Axis_deep);
      float float_Flow_amount_inB = 1.100;
      float float_Broken_mask_in1 = 0.600;
      float mul_Flow_amount = noise_Flow * float_Flow_amount_inB;
      float float_Broken_mask_in0 = 0.300;
      float smoothstep_Broken_mask = smoothstep(float_Broken_mask_in0,float_Broken_mask_in1,noise_Broken_parts);
      float gradient_Honey_1 = noise_Broken_parts - 0.30000;
      float gradient_Honey_2 = gradient_Honey_1 / 0.25000;
      float gradient_Honey_3 = clamp(gradient_Honey_2,0.0,1.0);
      vec4 gradient_Honey_4 = mix(vec4(0.878,0.714,0.475, 1.0),vec4(0.741,0.498,0.208, 1.0),gradient_Honey_3);
      float gradient_Honey_5 = noise_Broken_parts - 0.55000;
      float gradient_Honey_6 = gradient_Honey_5 / 0.25000;
      float gradient_Honey_7 = clamp(gradient_Honey_6,0.0,1.0);
      vec4 gradient_Honey = mix(gradient_Honey_4,vec4(0.561,0.329,0.125, 1.0),gradient_Honey_7);
      float gradient_Cream_1 = noise_Clouds - 0.25000;
      float gradient_Cream_2 = gradient_Cream_1 / 0.25000;
      float gradient_Cream_3 = clamp(gradient_Cream_2,0.0,1.0);
      vec4 gradient_Cream_4 = mix(vec4(0.769,0.698,0.6, 1.0),vec4(0.863,0.812,0.729, 1.0),gradient_Cream_3);
      float gradient_Cream_5 = noise_Clouds - 0.50000;
      float gradient_Cream_6 = gradient_Cream_5 / 0.25000;
      float gradient_Cream_7 = clamp(gradient_Cream_6,0.0,1.0);
      vec4 gradient_Cream = mix(gradient_Cream_4,vec4(0.922,0.886,0.824, 1.0),gradient_Cream_7);
      float add_Flowing_across = dot_Stone_across + mul_Flow_amount;
      vec3 vec3_Vein_coordinates = vec3(dot_Stone_along,add_Flowing_across,dot_Stone_deep);
      float noise_Veins = fractalNoise(vec3_Vein_coordinates * 3.200 + vec3(0.0, 0.0, 0.0), 6.0);
      float float_Vein_mask_in1 = 0.660;
      float float_Vein_mask_in0 = 0.500;
      float noise_Fine_veins = ridgedNoise(vec3_Vein_coordinates * 2.100 + vec3(0.0, 0.0, 0.0), 5.0);
      float smoothstep_Vein_mask = smoothstep(float_Vein_mask_in0,float_Vein_mask_in1,noise_Veins);
      float float_Fine_mask_in0 = 0.680;
      float float_Fine_mask_in1 = 0.950;
      float smoothstep_Fine_mask = smoothstep(float_Fine_mask_in0,float_Fine_mask_in1,noise_Fine_veins);
      float mul_Broken_veins = smoothstep_Vein_mask * smoothstep_Broken_mask;
      float float_Fine_amount_inB = 0.550;
      float mul_Fine_amount = smoothstep_Fine_mask * float_Fine_amount_inB;
      float float_Honey_amount_inB = 0.900;
      float mul_Honey_amount = mul_Broken_veins * float_Honey_amount_inB;
      vec4 mix_Lined_cream = mix(gradient_Cream,vec4_Grey_line,mul_Fine_amount);
      vec4 mix_Surface_color = mix(mix_Lined_cream,gradient_Honey,mul_Honey_amount);
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = mix_Surface_color.xyz;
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