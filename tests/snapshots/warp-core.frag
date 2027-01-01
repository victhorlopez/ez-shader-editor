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
uniform float float_Energy_Size;
uniform vec4 vec4_Energy_Hot_color;
uniform samplerCube u_cube_default_texture;
uniform float float_Armor_Panel_size;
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
uniform vec4 vec4_Armor_Paint_color;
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
uniform float float_Energy_Speed;
uniform vec4 vec4_Energy_Glow_color;
uniform float float_Energy_Brightness;

void material_Armor(vec3 normal, out vec3 out_normal, out vec3 out_albedo) {
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      vec3 mul_Sized_position_id1028 = v_local_pos * float_Armor_Panel_size;
      vec3 mul_Sized_position_id1028_ny = v_local_pos_ny * float_Armor_Panel_size;
      vec3 mul_Sized_position_id1028_nx = v_local_pos_nx * float_Armor_Panel_size;
      vec3 mul_Sized_position_id1028_nx_ny = v_local_pos_nx_ny * float_Armor_Panel_size;
      vec3 voronoi_Panels_nx_ny = voronoi3(mul_Sized_position_id1028_nx_ny * 1.000, 0.0, 0.700);
      vec3 voronoi_Panels_ny = voronoi3(mul_Sized_position_id1028_ny * 1.000, 0.0, 0.700);
      vec3 voronoi_Panels = voronoi3(mul_Sized_position_id1028 * 1.000, 0.0, 0.700);
      vec3 voronoi_Panels_nx = voronoi3(mul_Sized_position_id1028_nx * 1.000, 0.0, 0.700);
      float float_Panel_lines_in1 = 0.040;
      float float_Panel_lines_in0 = 0.010;
      float smoothstep_Panel_lines = smoothstep(float_Panel_lines_in0,float_Panel_lines_in1,voronoi_Panels.y);
      float smoothstep_Panel_lines_nx = smoothstep(float_Panel_lines_in0,float_Panel_lines_in1,voronoi_Panels_nx.y);
      float smoothstep_Panel_lines_ny = smoothstep(float_Panel_lines_in0,float_Panel_lines_in1,voronoi_Panels_ny.y);
      float smoothstep_Panel_lines_nx_ny = smoothstep(float_Panel_lines_in0,float_Panel_lines_in1,voronoi_Panels_nx_ny.y);
      float remap_Panel_depth_1 = smoothstep_Panel_lines - 0.00000;
      float remap_Panel_depth_2 = remap_Panel_depth_1 * 0.18000;
      float remap_Panel_depth = remap_Panel_depth_2 + 0.82000;
      float remap_Panel_depth_1_nx_ny = smoothstep_Panel_lines_nx_ny - 0.00000;
      float remap_Panel_depth_2_nx_ny = remap_Panel_depth_1_nx_ny * 0.18000;
      float remap_Panel_depth_nx_ny = remap_Panel_depth_2_nx_ny + 0.82000;
      float remap_Panel_depth_1_nx = smoothstep_Panel_lines_nx - 0.00000;
      float remap_Panel_depth_2_nx = remap_Panel_depth_1_nx * 0.18000;
      float remap_Panel_depth_nx = remap_Panel_depth_2_nx + 0.82000;
      float remap_Panel_depth_1_ny = smoothstep_Panel_lines_ny - 0.00000;
      float remap_Panel_depth_2_ny = remap_Panel_depth_1_ny * 0.18000;
      float remap_Panel_depth_ny = remap_Panel_depth_2_ny + 0.82000;
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((remap_Panel_depth_nx - remap_Panel_depth) * bump_Relief_x + (remap_Panel_depth_ny - remap_Panel_depth) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0300 * bump_Relief_slope);
      float remap_Panel_tone_1 = voronoi_Panels.z - 0.00000;
      float remap_Panel_tone_2 = remap_Panel_tone_1 * 1.70000;
      float remap_Panel_tone = remap_Panel_tone_2 + 0.30000;
      vec4 mul_Panel_color = vec4_Armor_Paint_color * remap_Panel_tone;
      out_normal = bump_Relief;
      out_albedo = mul_Panel_color.xyz;
}


void material_Energy(out vec3 out_albedo, out vec3 out_emission) {
      vec4 vec4_Dark = vec4(0.020,0.020,0.020, 1.0);
      vec3 mul_Sized_position = v_local_pos * float_Energy_Size;
      float mul_Flow_time = u_time * float_Energy_Speed;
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
      float mul_Energy = remap_Plasma_strength * remap_Pulse;
      float float_Heat_in1 = 1.350;
      float float_Heat_in0 = 0.500;
      float smoothstep_Heat = smoothstep(float_Heat_in0,float_Heat_in1,mul_Energy);
      float mul_Light_amount = mul_Energy * float_Energy_Brightness;
      vec4 mix_Plasma_color = mix(vec4_Energy_Glow_color,vec4_Energy_Hot_color,smoothstep_Heat);
      vec4 mul_Light = mix_Plasma_color * mul_Light_amount;
      out_albedo = vec4_Dark.xyz;
      out_emission = mul_Light.xyz;
}

void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      float float_Ring_number_inB = 5.000;
      float mul_Ring_number_ny = v_local_pos_ny.y * float_Ring_number_inB;
      float mul_Ring_number = v_local_pos.y * float_Ring_number_inB;
      float mul_Ring_number_nx = v_local_pos_nx.y * float_Ring_number_inB;
      float mul_Ring_number_nx_ny = v_local_pos_nx_ny.y * float_Ring_number_inB;
      float fract_Ring_nx_ny = fract(mul_Ring_number_nx_ny);
      float fract_Ring = fract(mul_Ring_number);
      float fract_Ring_nx = fract(mul_Ring_number_nx);
      float fract_Ring_ny = fract(mul_Ring_number_ny);
      float float_From_the_middle_inB = 0.500;
      float sub_From_the_middle_nx = fract_Ring_nx - float_From_the_middle_inB;
      float sub_From_the_middle = fract_Ring - float_From_the_middle_inB;
      float sub_From_the_middle_nx_ny = fract_Ring_nx_ny - float_From_the_middle_inB;
      float sub_From_the_middle_ny = fract_Ring_ny - float_From_the_middle_inB;
      float abs_To_the_ring_ny = abs(sub_From_the_middle_ny);
      float abs_To_the_ring = abs(sub_From_the_middle);
      float abs_To_the_ring_nx = abs(sub_From_the_middle_nx);
      float abs_To_the_ring_nx_ny = abs(sub_From_the_middle_nx_ny);
      float float_Plate_mask_in1 = 0.110;
      float float_Plate_mask_in0 = 0.080;
      float smoothstep_Plate_mask = smoothstep(float_Plate_mask_in0,float_Plate_mask_in1,abs_To_the_ring);
      float smoothstep_Plate_mask_nx = smoothstep(float_Plate_mask_in0,float_Plate_mask_in1,abs_To_the_ring_nx);
      float smoothstep_Plate_mask_ny = smoothstep(float_Plate_mask_in0,float_Plate_mask_in1,abs_To_the_ring_ny);
      float smoothstep_Plate_mask_nx_ny = smoothstep(float_Plate_mask_in0,float_Plate_mask_in1,abs_To_the_ring_nx_ny);
      vec3 normal_of_Armor;
      vec3 albedo_of_Armor;
      material_Armor(normal, normal_of_Armor, albedo_of_Armor);
      vec3 bump_Plate_relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Plate_relief_y = cross(normal, dFdx(v_pos));
      float bump_Plate_relief_det = dot(dFdx(v_pos), bump_Plate_relief_x);
      vec3 bump_Plate_relief_slope = sign(bump_Plate_relief_det) * ((smoothstep_Plate_mask_nx - smoothstep_Plate_mask) * bump_Plate_relief_x + (smoothstep_Plate_mask_ny - smoothstep_Plate_mask) * bump_Plate_relief_y);
      vec3 bump_Plate_relief = normalize(abs(bump_Plate_relief_det) * normal - 0.0400 * bump_Plate_relief_slope);
      vec3 pixel_normal_ws = normal;
      float normalblend_All_the_relief_1 = dot(bump_Plate_relief,pixel_normal_ws);
      float normalblend_All_the_relief_2 = max(normalblend_All_the_relief_1,0.05);
      vec3 normalblend_All_the_relief_3 = bump_Plate_relief / normalblend_All_the_relief_2;
      float normalblend_All_the_relief_4 = dot(normal_of_Armor,pixel_normal_ws);
      float normalblend_All_the_relief_5 = max(normalblend_All_the_relief_4,0.05);
      vec3 normalblend_All_the_relief_6 = normal_of_Armor / normalblend_All_the_relief_5;
      vec3 normalblend_All_the_relief_7 = normalblend_All_the_relief_3 + normalblend_All_the_relief_6;
      vec3 normalblend_All_the_relief_8 = normalblend_All_the_relief_7 - pixel_normal_ws;
      vec3 normalblend_All_the_relief = normalize(normalblend_All_the_relief_8);
      normal = normalize(normalblend_All_the_relief.xyz);
      float gradient_value_Glow_shape_1 = abs_To_the_ring - 0.08000;
      float gradient_value_Glow_shape_2 = gradient_value_Glow_shape_1 / 0.03000;
      float gradient_value_Glow_shape_3 = clamp(gradient_value_Glow_shape_2,0.0,1.0);
      float gradient_value_Glow_shape_4 = mix(1.00000,0.25100,gradient_value_Glow_shape_3);
      float gradient_value_Glow_shape_5 = abs_To_the_ring - 0.11000;
      float gradient_value_Glow_shape_6 = gradient_value_Glow_shape_5 / 0.09000;
      float gradient_value_Glow_shape_7 = clamp(gradient_value_Glow_shape_6,0.0,1.0);
      float gradient_value_Glow_shape_8 = mix(gradient_value_Glow_shape_4,0.07800,gradient_value_Glow_shape_7);
      float gradient_value_Glow_shape_9 = abs_To_the_ring - 0.20000;
      float gradient_value_Glow_shape_10 = gradient_value_Glow_shape_9 / 0.14000;
      float gradient_value_Glow_shape_11 = clamp(gradient_value_Glow_shape_10,0.0,1.0);
      float gradient_value_Glow_shape = mix(gradient_value_Glow_shape_8,0.00000,gradient_value_Glow_shape_11);
      vec3 albedo_of_Energy;
      vec3 emission_of_Energy;
      material_Energy(albedo_of_Energy, emission_of_Energy);
      vec3 mix_1038 = mix(albedo_of_Energy,albedo_of_Armor,smoothstep_Plate_mask);
      vec3 mul_Glow = emission_of_Energy * gradient_value_Glow_shape;
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = mix_1038.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mul_Glow.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}