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
vec3 voronoi3Hash(vec3 cell) {
      vec3 p = fract(cell * vec3(0.1031, 0.1030, 0.0973));
      p += dot(p, p.yxz + 33.33);
      return fract((p.xxy + p.yxx) * p.zyx);
}
vec3 voronoi3(vec3 p, float time, float jitter) {
      vec3 cell = floor(p);
      vec3 f = fract(p);
      float nearest = 8.0;
      float second = 8.0;
      vec3 nearest_cell = vec3(0.0);
      for (int z = -1; z <= 1; z++)
      for (int y = -1; y <= 1; y++)
      for (int x = -1; x <= 1; x++) {
            vec3 g = vec3(float(x), float(y), float(z));
            vec3 hash = voronoi3Hash(cell + g);
            float d = length(g + 0.5 + 0.5 * jitter * sin(time + 6.2831853 * hash) - f);
            if (d < nearest) {
                  second = nearest;
                  nearest = d;
                  nearest_cell = g;
            } else {
                  second = min(second, d);
            }
      }
      // not inside of the loop: with Direct3D, that WebGL uses in Windows, the sum is 0 there
      float number = fract(dot(voronoi3Hash(cell + nearest_cell), vec3(1.0)));
      return vec3(nearest, 0.5 * (second - nearest), number);
}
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
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      float noise_Crooked_ny = fractalNoise(v_local_pos_ny * 8.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Crooked = fractalNoise(v_local_pos * 8.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Crooked_nx = fractalNoise(v_local_pos_nx * 8.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Crooked_nx_ny = fractalNoise(v_local_pos_nx_ny * 8.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Grain_ny = fractalNoise(v_local_pos_ny * 26.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Grain = fractalNoise(v_local_pos * 26.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Grain_nx_ny = fractalNoise(v_local_pos_nx_ny * 26.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Grain_nx = fractalNoise(v_local_pos_nx * 26.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float float_Crooked_size_inB = 0.140;
      float mul_Crooked_size = noise_Crooked * float_Crooked_size_inB;
      float mul_Crooked_size_nx = noise_Crooked_nx * float_Crooked_size_inB;
      float mul_Crooked_size_ny = noise_Crooked_ny * float_Crooked_size_inB;
      float mul_Crooked_size_nx_ny = noise_Crooked_nx_ny * float_Crooked_size_inB;
      float float_Small_relief_inB = 0.300;
      float mul_Small_relief = noise_Grain * float_Small_relief_inB;
      float mul_Small_relief_nx = noise_Grain_nx * float_Small_relief_inB;
      float mul_Small_relief_ny = noise_Grain_ny * float_Small_relief_inB;
      float mul_Small_relief_nx_ny = noise_Grain_nx_ny * float_Small_relief_inB;
      vec3 add_Crooked_position_nx = v_local_pos_nx + mul_Crooked_size_nx;
      vec3 add_Crooked_position = v_local_pos + mul_Crooked_size;
      vec3 add_Crooked_position_nx_ny = v_local_pos_nx_ny + mul_Crooked_size_nx_ny;
      vec3 add_Crooked_position_ny = v_local_pos_ny + mul_Crooked_size_ny;
      vec3 voronoi_Coal_nx = voronoi3(add_Crooked_position_nx * 6.000, 0.0, 1.000);
      vec3 voronoi_Coal_ny = voronoi3(add_Crooked_position_ny * 6.000, 0.0, 1.000);
      vec3 voronoi_Coal = voronoi3(add_Crooked_position * 6.000, 0.0, 1.000);
      vec3 voronoi_Coal_nx_ny = voronoi3(add_Crooked_position_nx_ny * 6.000, 0.0, 1.000);
      float float_Coal_block_in1 = 0.060;
      float float_Coal_block_in0 = 0.000;
      float smoothstep_Coal_block_nx = smoothstep(float_Coal_block_in0,float_Coal_block_in1,voronoi_Coal_nx.y);
      float smoothstep_Coal_block_ny = smoothstep(float_Coal_block_in0,float_Coal_block_in1,voronoi_Coal_ny.y);
      float smoothstep_Coal_block_nx_ny = smoothstep(float_Coal_block_in0,float_Coal_block_in1,voronoi_Coal_nx_ny.y);
      float smoothstep_Coal_block = smoothstep(float_Coal_block_in0,float_Coal_block_in1,voronoi_Coal.y);
      float add_Height_nx_ny = smoothstep_Coal_block_nx_ny + mul_Small_relief_nx_ny;
      float add_Height_nx = smoothstep_Coal_block_nx + mul_Small_relief_nx;
      float add_Height = smoothstep_Coal_block + mul_Small_relief;
      float add_Height_ny = smoothstep_Coal_block_ny + mul_Small_relief_ny;
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((add_Height_nx - add_Height) * bump_Relief_x + (add_Height_ny - add_Height) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0300 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      float noise_Burn_noise = fractalNoise(v_local_pos * 3.500 + vec3(0.0, 0.0, 0.0), 5.0);
      float float_Burn_time_inB = 0.050;
      float float_Flicker_time_inB = 0.700;
      float mul_Burn_time = u_time * float_Burn_time_inB;
      float mul_Flicker_time = u_time * float_Flicker_time_inB;
      float float_Burn_height_inB = 0.550;
      float mul_Burn_height = v_local_pos.y * float_Burn_height_inB;
      float gradient_Charcoal_1 = noise_Grain - 0.30000;
      float gradient_Charcoal_2 = gradient_Charcoal_1 / 0.40000;
      float gradient_Charcoal_3 = clamp(gradient_Charcoal_2,0.0,1.0);
      vec4 gradient_Charcoal = mix(vec4(0.02,0.02,0.02, 1.0),vec4(0.11,0.102,0.098, 1.0),gradient_Charcoal_3);
      float gradient_Ash_1 = noise_Grain - 0.35000;
      float gradient_Ash_2 = gradient_Ash_1 / 0.35000;
      float gradient_Ash_3 = clamp(gradient_Ash_2,0.0,1.0);
      vec4 gradient_Ash = mix(vec4(0.29,0.275,0.263, 1.0),vec4(0.639,0.616,0.588, 1.0),gradient_Ash_3);
      float pingpong_Back_and_forth_1 = mod(mul_Burn_time,1.00000);
      float pingpong_Back_and_forth_2 = pingpong_Back_and_forth_1 - 0.50000;
      float pingpong_Back_and_forth_3 = abs(pingpong_Back_and_forth_2);
      float pingpong_Back_and_forth = 0.50000 - pingpong_Back_and_forth_3;
      float noise_Flicker_noise = fractalNoise(v_local_pos * 9.000 + vec3(0.0, 0.0, mul_Flicker_time), 3.0);
      float add_Burn_order = noise_Burn_noise + mul_Burn_height;
      float remap_Burn_level_1 = pingpong_Back_and_forth - 0.00000;
      float remap_Burn_level_2 = remap_Burn_level_1 * -0.48000;
      float remap_Burn_level = remap_Burn_level_2 + 0.62000;
      float remap_Flicker_1 = noise_Flicker_noise - 0.30000;
      float remap_Flicker_2 = remap_Flicker_1 * 2.00000;
      float remap_Flicker_3 = remap_Flicker_2 + 0.35000;
      float remap_Flicker = clamp(remap_Flicker_3,0.35000,1.15000);
      float sub_Front = add_Burn_order - remap_Burn_level;
      float float_Ash_mask_in0 = 0.000;
      float float_Ash_mask_in1 = 0.050;
      float smoothstep_Ash_mask = smoothstep(float_Ash_mask_in0,float_Ash_mask_in1,sub_Front);
      float abs_Front_distance = abs(sub_Front);
      float oneminus_Cracks = 1.0 - smoothstep_Coal_block;
      vec4 mix_Color = mix(gradient_Charcoal,gradient_Ash,smoothstep_Ash_mask);
      float float_Front_fade_in0 = 0.000;
      float float_Front_fade_in1 = 0.028;
      float float_Heat_fade_in1 = 0.160;
      float smoothstep_Front_fade = smoothstep(float_Front_fade_in0,float_Front_fade_in1,abs_Front_distance);
      float float_Heat_fade_in0 = 0.000;
      float smoothstep_Heat_fade = smoothstep(float_Heat_fade_in0,float_Heat_fade_in1,abs_Front_distance);
      float oneminus_Front_glow = 1.0 - smoothstep_Front_fade;
      float oneminus_Heat = 1.0 - smoothstep_Heat_fade;
      float mul_Hot_cracks = oneminus_Cracks * oneminus_Heat;
      float max_Glow = max(oneminus_Front_glow,mul_Hot_cracks);
      float mul_Fire_amount = max_Glow * remap_Flicker;
      float gradient_Fire_colors_1 = mul_Fire_amount - 0.03000;
      float gradient_Fire_colors_2 = gradient_Fire_colors_1 / 0.17000;
      float gradient_Fire_colors_3 = clamp(gradient_Fire_colors_2,0.0,1.0);
      vec4 gradient_Fire_colors_4 = mix(vec4(0,0,0, 1.0),vec4(0.42,0.039,0, 1.0),gradient_Fire_colors_3);
      float gradient_Fire_colors_5 = mul_Fire_amount - 0.20000;
      float gradient_Fire_colors_6 = gradient_Fire_colors_5 / 0.30000;
      float gradient_Fire_colors_7 = clamp(gradient_Fire_colors_6,0.0,1.0);
      vec4 gradient_Fire_colors_8 = mix(gradient_Fire_colors_4,vec4(0.941,0.227,0.02, 1.0),gradient_Fire_colors_7);
      float gradient_Fire_colors_9 = mul_Fire_amount - 0.50000;
      float gradient_Fire_colors_10 = gradient_Fire_colors_9 / 0.30000;
      float gradient_Fire_colors_11 = clamp(gradient_Fire_colors_10,0.0,1.0);
      vec4 gradient_Fire_colors_12 = mix(gradient_Fire_colors_8,vec4(1,0.604,0.122, 1.0),gradient_Fire_colors_11);
      float gradient_Fire_colors_13 = mul_Fire_amount - 0.80000;
      float gradient_Fire_colors_14 = gradient_Fire_colors_13 / 0.30000;
      float gradient_Fire_colors_15 = clamp(gradient_Fire_colors_14,0.0,1.0);
      vec4 gradient_Fire_colors = mix(gradient_Fire_colors_12,vec4(1,0.941,0.69, 1.0),gradient_Fire_colors_15);
      float float_Fire_inB = 2.400;
      vec4 mul_Fire = gradient_Fire_colors * float_Fire_inB;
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
      vec3 emission = mul_Fire.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}