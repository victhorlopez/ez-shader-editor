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
      float number = 0.0;
      for (int z = -1; z <= 1; z++)
      for (int y = -1; y <= 1; y++)
      for (int x = -1; x <= 1; x++) {
            vec3 g = vec3(float(x), float(y), float(z));
            vec3 hash = voronoi3Hash(cell + g);
            float d = length(g + 0.5 + 0.5 * jitter * sin(time + 6.2831853 * hash) - f);
            if (d < nearest) {
                  second = nearest;
                  nearest = d;
                  number = fract(hash.x + hash.y + hash.z);
            } else {
                  second = min(second, d);
            }
      }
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
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      vec3 voronoi_Plates_ny = voronoi3(v_local_pos_ny * 3.500, 0.0, 0.850);
      vec3 voronoi_Plates_nx = voronoi3(v_local_pos_nx * 3.500, 0.0, 0.850);
      vec3 voronoi_Plates = voronoi3(v_local_pos * 3.500, 0.0, 0.850);
      vec3 voronoi_Plates_nx_ny = voronoi3(v_local_pos_nx_ny * 3.500, 0.0, 0.850);
      vec3 voronoi_Small_plates = voronoi3(v_local_pos * 9.000, 0.0, 0.700);
      vec3 voronoi_Small_plates_nx = voronoi3(v_local_pos_nx * 9.000, 0.0, 0.700);
      vec3 voronoi_Small_plates_ny = voronoi3(v_local_pos_ny * 9.000, 0.0, 0.700);
      vec3 voronoi_Small_plates_nx_ny = voronoi3(v_local_pos_nx_ny * 9.000, 0.0, 0.700);
      float float_Plate_mask_in1 = 0.035;
      float float_Plate_mask_in0 = 0.012;
      float smoothstep_Plate_mask = smoothstep(float_Plate_mask_in0,float_Plate_mask_in1,voronoi_Plates.y);
      float smoothstep_Plate_mask_nx = smoothstep(float_Plate_mask_in0,float_Plate_mask_in1,voronoi_Plates_nx.y);
      float smoothstep_Plate_mask_ny = smoothstep(float_Plate_mask_in0,float_Plate_mask_in1,voronoi_Plates_ny.y);
      float smoothstep_Plate_mask_nx_ny = smoothstep(float_Plate_mask_in0,float_Plate_mask_in1,voronoi_Plates_nx_ny.y);
      float float_Panel_lines_in1 = 0.040;
      float float_Panel_lines_in0 = 0.010;
      float smoothstep_Panel_lines_nx = smoothstep(float_Panel_lines_in0,float_Panel_lines_in1,voronoi_Small_plates_nx.y);
      float smoothstep_Panel_lines = smoothstep(float_Panel_lines_in0,float_Panel_lines_in1,voronoi_Small_plates.y);
      float smoothstep_Panel_lines_nx_ny = smoothstep(float_Panel_lines_in0,float_Panel_lines_in1,voronoi_Small_plates_nx_ny.y);
      float smoothstep_Panel_lines_ny = smoothstep(float_Panel_lines_in0,float_Panel_lines_in1,voronoi_Small_plates_ny.y);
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
      float mul_Height_ny = smoothstep_Plate_mask_ny * remap_Panel_depth_ny;
      float mul_Height_nx_ny = smoothstep_Plate_mask_nx_ny * remap_Panel_depth_nx_ny;
      float mul_Height = smoothstep_Plate_mask * remap_Panel_depth;
      float mul_Height_nx = smoothstep_Plate_mask_nx * remap_Panel_depth_nx;
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((mul_Height_nx - mul_Height) * bump_Relief_x + (mul_Height_ny - mul_Height) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0300 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      float float_Flow_time_inB = 0.500;
      float mul_Flow_time = u_time * float_Flow_time_inB;
      float float_Wave_speed_inB = 1.800;
      float mul_Wave_speed = u_time * float_Wave_speed_inB;
      float float_Halo_in0 = 0.000;
      float float_Halo_in1 = 0.160;
      float smoothstep_Halo = smoothstep(float_Halo_in0,float_Halo_in1,voronoi_Plates.y);
      float float_Plate_number = 0.500;
      float mix_Plate_number = mix(voronoi_Plates.z,voronoi_Small_plates.z,float_Plate_number);
      float float_Wave_place_inB = 7.000;
      float mul_Wave_place = v_local_pos.y * float_Wave_place_inB;
      float noise_Plasma = ridgedNoise(v_local_pos * 6.000 + vec3(0.0, 0.0, mul_Flow_time), 3.0);
      float oneminus_Crack = 1.0 - smoothstep_Plate_mask;
      float oneminus_Halo_turned = 1.0 - smoothstep_Halo;
      float gradient_Armor_1 = mix_Plate_number - 0.10000;
      float gradient_Armor_2 = gradient_Armor_1 / 0.40000;
      float gradient_Armor_3 = clamp(gradient_Armor_2,0.0,1.0);
      vec4 gradient_Armor_4 = mix(vec4(0.059,0.071,0.094, 1.0),vec4(0.149,0.173,0.212, 1.0),gradient_Armor_3);
      float gradient_Armor_5 = mix_Plate_number - 0.50000;
      float gradient_Armor_6 = gradient_Armor_5 / 0.40000;
      float gradient_Armor_7 = clamp(gradient_Armor_6,0.0,1.0);
      vec4 gradient_Armor = mix(gradient_Armor_4,vec4(0.29,0.325,0.384, 1.0),gradient_Armor_7);
      float sub_Wave_angle = mul_Wave_place - mul_Wave_speed;
      float remap_Plasma_strength_1 = noise_Plasma - 0.20000;
      float remap_Plasma_strength_2 = remap_Plasma_strength_1 * 1.21429;
      float remap_Plasma_strength_3 = remap_Plasma_strength_2 + 0.25000;
      float remap_Plasma_strength = clamp(remap_Plasma_strength_3,0.25000,1.10000);
      float float_Soft_halo_inB = 3.000;
      float pow_Soft_halo = pow(oneminus_Halo_turned,float_Soft_halo_inB);
      float float_Weak_halo_inB = 0.300;
      float sin_Wave = sin(sub_Wave_angle);
      float mul_Weak_halo = pow_Soft_halo * float_Weak_halo_inB;
      float remap_Pulse_1 = sin_Wave - -1.00000;
      float remap_Pulse_2 = remap_Pulse_1 * 0.35000;
      float remap_Pulse = remap_Pulse_2 + 0.45000;
      float max_Glow_shape = max(oneminus_Crack,mul_Weak_halo);
      float mul_Energy = remap_Plasma_strength * remap_Pulse;
      float mul_Light_amount = max_Glow_shape * mul_Energy;
      float float_Light_inB = 2.200;
      float gradient_Plasma_colors_1 = mul_Light_amount - 0.00000;
      float gradient_Plasma_colors_2 = gradient_Plasma_colors_1 / 0.15000;
      float gradient_Plasma_colors_3 = clamp(gradient_Plasma_colors_2,0.0,1.0);
      vec4 gradient_Plasma_colors_4 = mix(vec4(0,0,0, 1.0),vec4(0.039,0.165,0.612, 1.0),gradient_Plasma_colors_3);
      float gradient_Plasma_colors_5 = mul_Light_amount - 0.15000;
      float gradient_Plasma_colors_6 = gradient_Plasma_colors_5 / 0.30000;
      float gradient_Plasma_colors_7 = clamp(gradient_Plasma_colors_6,0.0,1.0);
      vec4 gradient_Plasma_colors_8 = mix(gradient_Plasma_colors_4,vec4(0.039,0.549,1, 1.0),gradient_Plasma_colors_7);
      float gradient_Plasma_colors_9 = mul_Light_amount - 0.45000;
      float gradient_Plasma_colors_10 = gradient_Plasma_colors_9 / 0.35000;
      float gradient_Plasma_colors_11 = clamp(gradient_Plasma_colors_10,0.0,1.0);
      vec4 gradient_Plasma_colors_12 = mix(gradient_Plasma_colors_8,vec4(0.373,0.949,1, 1.0),gradient_Plasma_colors_11);
      float gradient_Plasma_colors_13 = mul_Light_amount - 0.80000;
      float gradient_Plasma_colors_14 = gradient_Plasma_colors_13 / 0.30000;
      float gradient_Plasma_colors_15 = clamp(gradient_Plasma_colors_14,0.0,1.0);
      vec4 gradient_Plasma_colors = mix(gradient_Plasma_colors_12,vec4(0.949,1,1, 1.0),gradient_Plasma_colors_15);
      vec4 mul_Light = gradient_Plasma_colors * float_Light_inB;
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = gradient_Armor.xyz;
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