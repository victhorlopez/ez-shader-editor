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
float turbulentNoise(vec3 p, float octaves) {
      float sum = 0.0;
      float total = 0.0;
      float amplitude = 1.0;
      for (int i = 0; i < 6; i++) {
            if (float(i) >= octaves) break;
            sum += amplitude * abs(gradientNoise(p));
            total += amplitude;
            amplitude *= 0.5;
            p = p * 2.0 + 17.3;
      }
      return clamp(2.2 * sum / total, 0.0, 1.0);
}
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      float noise_Mounds_nx = fractalNoise(v_local_pos_nx * 3.200 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Mounds = fractalNoise(v_local_pos * 3.200 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Mounds_nx_ny = fractalNoise(v_local_pos_nx_ny * 3.200 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Mounds_ny = fractalNoise(v_local_pos_ny * 3.200 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Lumps = turbulentNoise(v_local_pos * 13.000 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Lumps_ny = turbulentNoise(v_local_pos_ny * 13.000 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Lumps_nx = turbulentNoise(v_local_pos_nx * 13.000 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Lumps_nx_ny = turbulentNoise(v_local_pos_nx_ny * 13.000 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Dust_nx = fractalNoise(v_local_pos_nx * 55.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Dust_nx_ny = fractalNoise(v_local_pos_nx_ny * 55.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Dust = fractalNoise(v_local_pos * 55.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Dust_ny = fractalNoise(v_local_pos_ny * 55.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Bend_x_nx_ny = fractalNoise(v_local_pos_nx_ny * 16.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x = fractalNoise(v_local_pos * 16.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_nx = fractalNoise(v_local_pos_nx * 16.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_ny = fractalNoise(v_local_pos_ny * 16.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y = fractalNoise(v_local_pos * 18.720 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx = fractalNoise(v_local_pos_nx * 18.720 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx_ny = fractalNoise(v_local_pos_nx_ny * 18.720 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_ny = fractalNoise(v_local_pos_ny * 18.720 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_ny = fractalNoise(v_local_pos_ny * 21.280 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_nx = fractalNoise(v_local_pos_nx * 21.280 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z = fractalNoise(v_local_pos * 21.280 + vec3(0.0, 0.0, 0.0), 2.0);
      float float_Mound_height_inB = 1.900;
      float noise_Bend_z_nx_ny = fractalNoise(v_local_pos_nx_ny * 21.280 + vec3(0.0, 0.0, 0.0), 2.0);
      float mul_Mound_height = noise_Mounds * float_Mound_height_inB;
      float mul_Mound_height_nx_ny = noise_Mounds_nx_ny * float_Mound_height_inB;
      float mul_Mound_height_nx = noise_Mounds_nx * float_Mound_height_inB;
      float mul_Mound_height_ny = noise_Mounds_ny * float_Mound_height_inB;
      float float_Lump_height_inB = 0.500;
      float mul_Lump_height = noise_Lumps * float_Lump_height_inB;
      float mul_Lump_height_ny = noise_Lumps_ny * float_Lump_height_inB;
      float mul_Lump_height_nx = noise_Lumps_nx * float_Lump_height_inB;
      float mul_Lump_height_nx_ny = noise_Lumps_nx_ny * float_Lump_height_inB;
      float float_Dust_height_inB = 0.160;
      float mul_Dust_height_nx_ny = noise_Dust_nx_ny * float_Dust_height_inB;
      float mul_Dust_height_nx = noise_Dust_nx * float_Dust_height_inB;
      float mul_Dust_height_ny = noise_Dust_ny * float_Dust_height_inB;
      float mul_Dust_height = noise_Dust * float_Dust_height_inB;
      vec3 vec3_Bend_id19_nx_ny = vec3(noise_Bend_x_nx_ny,noise_Bend_y_nx_ny,noise_Bend_z_nx_ny);
      vec3 vec3_Bend_id19_nx = vec3(noise_Bend_x_nx,noise_Bend_y_nx,noise_Bend_z_nx);
      vec3 vec3_Bend_id19 = vec3(noise_Bend_x,noise_Bend_y,noise_Bend_z);
      vec3 vec3_Bend_id19_ny = vec3(noise_Bend_x_ny,noise_Bend_y_ny,noise_Bend_z_ny);
      float add_Ground_nx = mul_Mound_height_nx + mul_Lump_height_nx;
      float add_Ground = mul_Mound_height + mul_Lump_height;
      float add_Ground_nx_ny = mul_Mound_height_nx_ny + mul_Lump_height_nx_ny;
      float add_Ground_ny = mul_Mound_height_ny + mul_Lump_height_ny;
      float float_Small_bend_inB = 0.050;
      vec3 mul_Small_bend = vec3_Bend_id19 * float_Small_bend_inB;
      vec3 mul_Small_bend_nx = vec3_Bend_id19_nx * float_Small_bend_inB;
      vec3 mul_Small_bend_ny = vec3_Bend_id19_ny * float_Small_bend_inB;
      vec3 mul_Small_bend_nx_ny = vec3_Bend_id19_nx_ny * float_Small_bend_inB;
      float add_Earth_height = add_Ground + mul_Dust_height;
      float add_Earth_height_ny = add_Ground_ny + mul_Dust_height_ny;
      float add_Earth_height_nx = add_Ground_nx + mul_Dust_height_nx;
      float add_Earth_height_nx_ny = add_Ground_nx_ny + mul_Dust_height_nx_ny;
      vec3 add_Stone_coordinates = v_local_pos + mul_Small_bend;
      vec3 add_Stone_coordinates_nx = v_local_pos_nx + mul_Small_bend_nx;
      vec3 add_Stone_coordinates_ny = v_local_pos_ny + mul_Small_bend_ny;
      vec3 add_Stone_coordinates_nx_ny = v_local_pos_nx_ny + mul_Small_bend_nx_ny;
      vec3 voronoi_Stones_nx_ny = voronoi3(add_Stone_coordinates_nx_ny * 7.500, 0.0, 1.000);
      vec3 voronoi_Stones = voronoi3(add_Stone_coordinates * 7.500, 0.0, 1.000);
      vec3 voronoi_Stones_nx = voronoi3(add_Stone_coordinates_nx * 7.500, 0.0, 1.000);
      vec3 voronoi_Stones_ny = voronoi3(add_Stone_coordinates_ny * 7.500, 0.0, 1.000);
      float float_Chosen_stones_in1 = 0.620;
      vec3 voronoi_Pebbles = voronoi3(add_Stone_coordinates * 24.000, 0.0, 1.000);
      vec3 voronoi_Pebbles_nx = voronoi3(add_Stone_coordinates_nx * 24.000, 0.0, 1.000);
      float float_Chosen_stones_in0 = 0.600;
      vec3 voronoi_Pebbles_ny = voronoi3(add_Stone_coordinates_ny * 24.000, 0.0, 1.000);
      vec3 voronoi_Pebbles_nx_ny = voronoi3(add_Stone_coordinates_nx_ny * 24.000, 0.0, 1.000);
      float smoothstep_Chosen_stones_nx_ny = smoothstep(float_Chosen_stones_in0,float_Chosen_stones_in1,voronoi_Stones_nx_ny.z);
      float float_Stone_size_inB = 0.340;
      float smoothstep_Chosen_stones = smoothstep(float_Chosen_stones_in0,float_Chosen_stones_in1,voronoi_Stones.z);
      float smoothstep_Chosen_stones_nx = smoothstep(float_Chosen_stones_in0,float_Chosen_stones_in1,voronoi_Stones_nx.z);
      float smoothstep_Chosen_stones_ny = smoothstep(float_Chosen_stones_in0,float_Chosen_stones_in1,voronoi_Stones_ny.z);
      float mul_Stone_size = voronoi_Stones.z * float_Stone_size_inB;
      float mul_Stone_size_nx = voronoi_Stones_nx.z * float_Stone_size_inB;
      float mul_Stone_size_ny = voronoi_Stones_ny.z * float_Stone_size_inB;
      float mul_Stone_size_nx_ny = voronoi_Stones_nx_ny.z * float_Stone_size_inB;
      float float_Chosen_pebbles_in1 = 0.760;
      float remap_Inside_pebble_1_nx = voronoi_Pebbles_nx.x - 0.12000;
      float remap_Inside_pebble_2_nx = remap_Inside_pebble_1_nx * -5.55556;
      float remap_Inside_pebble_3_nx = remap_Inside_pebble_2_nx + 1.00000;
      float remap_Inside_pebble_nx = clamp(remap_Inside_pebble_3_nx,0.00000,1.00000);
      float remap_Inside_pebble_1_ny = voronoi_Pebbles_ny.x - 0.12000;
      float remap_Inside_pebble_2_ny = remap_Inside_pebble_1_ny * -5.55556;
      float remap_Inside_pebble_3_ny = remap_Inside_pebble_2_ny + 1.00000;
      float remap_Inside_pebble_ny = clamp(remap_Inside_pebble_3_ny,0.00000,1.00000);
      float remap_Inside_pebble_1 = voronoi_Pebbles.x - 0.12000;
      float remap_Inside_pebble_2 = remap_Inside_pebble_1 * -5.55556;
      float remap_Inside_pebble_3 = remap_Inside_pebble_2 + 1.00000;
      float remap_Inside_pebble = clamp(remap_Inside_pebble_3,0.00000,1.00000);
      float float_Chosen_pebbles_in0 = 0.740;
      float remap_Inside_pebble_1_nx_ny = voronoi_Pebbles_nx_ny.x - 0.12000;
      float remap_Inside_pebble_2_nx_ny = remap_Inside_pebble_1_nx_ny * -5.55556;
      float remap_Inside_pebble_3_nx_ny = remap_Inside_pebble_2_nx_ny + 1.00000;
      float remap_Inside_pebble_nx_ny = clamp(remap_Inside_pebble_3_nx_ny,0.00000,1.00000);
      float smoothstep_Chosen_pebbles_nx = smoothstep(float_Chosen_pebbles_in0,float_Chosen_pebbles_in1,voronoi_Pebbles_nx.z);
      float smoothstep_Chosen_pebbles = smoothstep(float_Chosen_pebbles_in0,float_Chosen_pebbles_in1,voronoi_Pebbles.z);
      float smoothstep_Chosen_pebbles_nx_ny = smoothstep(float_Chosen_pebbles_in0,float_Chosen_pebbles_in1,voronoi_Pebbles_nx_ny.z);
      float smoothstep_Chosen_pebbles_ny = smoothstep(float_Chosen_pebbles_in0,float_Chosen_pebbles_in1,voronoi_Pebbles_ny.z);
      float sub_Inside_stone_nx_ny = mul_Stone_size_nx_ny - voronoi_Stones_nx_ny.x;
      float sub_Inside_stone = mul_Stone_size - voronoi_Stones.x;
      float sub_Inside_stone_nx = mul_Stone_size_nx - voronoi_Stones_nx.x;
      float sub_Inside_stone_ny = mul_Stone_size_ny - voronoi_Stones_ny.x;
      float mul_Pebble_mask = remap_Inside_pebble * smoothstep_Chosen_pebbles;
      float float_Stone_shape_in0 = 0.000;
      float float_Stone_shape_in1 = 0.025;
      float mul_Pebble_mask_nx = remap_Inside_pebble_nx * smoothstep_Chosen_pebbles_nx;
      float mul_Pebble_mask_ny = remap_Inside_pebble_ny * smoothstep_Chosen_pebbles_ny;
      float mul_Pebble_mask_nx_ny = remap_Inside_pebble_nx_ny * smoothstep_Chosen_pebbles_nx_ny;
      float smoothstep_Stone_shape_nx_ny = smoothstep(float_Stone_shape_in0,float_Stone_shape_in1,sub_Inside_stone_nx_ny);
      float smoothstep_Stone_shape_ny = smoothstep(float_Stone_shape_in0,float_Stone_shape_in1,sub_Inside_stone_ny);
      float smoothstep_Stone_shape = smoothstep(float_Stone_shape_in0,float_Stone_shape_in1,sub_Inside_stone);
      float smoothstep_Stone_shape_nx = smoothstep(float_Stone_shape_in0,float_Stone_shape_in1,sub_Inside_stone_nx);
      float remap_Stone_dome_1 = sub_Inside_stone - 0.00000;
      float remap_Stone_dome_2 = remap_Stone_dome_1 * 5.00000;
      float remap_Stone_dome_3 = remap_Stone_dome_2 + 0.15000;
      float remap_Stone_dome = clamp(remap_Stone_dome_3,0.15000,0.95000);
      float remap_Stone_dome_1_nx = sub_Inside_stone_nx - 0.00000;
      float remap_Stone_dome_2_nx = remap_Stone_dome_1_nx * 5.00000;
      float remap_Stone_dome_3_nx = remap_Stone_dome_2_nx + 0.15000;
      float remap_Stone_dome_nx = clamp(remap_Stone_dome_3_nx,0.15000,0.95000);
      float remap_Stone_dome_1_nx_ny = sub_Inside_stone_nx_ny - 0.00000;
      float remap_Stone_dome_2_nx_ny = remap_Stone_dome_1_nx_ny * 5.00000;
      float remap_Stone_dome_3_nx_ny = remap_Stone_dome_2_nx_ny + 0.15000;
      float remap_Stone_dome_nx_ny = clamp(remap_Stone_dome_3_nx_ny,0.15000,0.95000);
      float float_Pebble_height_inB = 0.280;
      float remap_Stone_dome_1_ny = sub_Inside_stone_ny - 0.00000;
      float remap_Stone_dome_2_ny = remap_Stone_dome_1_ny * 5.00000;
      float remap_Stone_dome_3_ny = remap_Stone_dome_2_ny + 0.15000;
      float remap_Stone_dome_ny = clamp(remap_Stone_dome_3_ny,0.15000,0.95000);
      float mul_Pebble_height_nx_ny = mul_Pebble_mask_nx_ny * float_Pebble_height_inB;
      float mul_Pebble_height_nx = mul_Pebble_mask_nx * float_Pebble_height_inB;
      float mul_Pebble_height_ny = mul_Pebble_mask_ny * float_Pebble_height_inB;
      float mul_Pebble_height = mul_Pebble_mask * float_Pebble_height_inB;
      float mul_Stone_mask = smoothstep_Stone_shape * smoothstep_Chosen_stones;
      float mul_Stone_mask_nx = smoothstep_Stone_shape_nx * smoothstep_Chosen_stones_nx;
      float mul_Stone_mask_ny = smoothstep_Stone_shape_ny * smoothstep_Chosen_stones_ny;
      float mul_Stone_mask_nx_ny = smoothstep_Stone_shape_nx_ny * smoothstep_Chosen_stones_nx_ny;
      float mul_Stone_height = remap_Stone_dome * mul_Stone_mask;
      float mul_Stone_height_ny = remap_Stone_dome_ny * mul_Stone_mask_ny;
      float mul_Stone_height_nx = remap_Stone_dome_nx * mul_Stone_mask_nx;
      float mul_Stone_height_nx_ny = remap_Stone_dome_nx_ny * mul_Stone_mask_nx_ny;
      float add_With_stones_ny = add_Earth_height_ny + mul_Stone_height_ny;
      float add_With_stones_nx = add_Earth_height_nx + mul_Stone_height_nx;
      float add_With_stones = add_Earth_height + mul_Stone_height;
      float add_With_stones_nx_ny = add_Earth_height_nx_ny + mul_Stone_height_nx_ny;
      float add_Height_nx = add_With_stones_nx + mul_Pebble_height_nx;
      float add_Height = add_With_stones + mul_Pebble_height;
      float add_Height_nx_ny = add_With_stones_nx_ny + mul_Pebble_height_nx_ny;
      float add_Height_ny = add_With_stones_ny + mul_Pebble_height_ny;
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((add_Height_nx - add_Height) * bump_Relief_x + (add_Height_ny - add_Height) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0300 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      float float_Mound_tone_inB = 0.550;
      float mul_Mound_tone = noise_Mounds * float_Mound_tone_inB;
      float float_Lump_tone_inB = 0.500;
      float mul_Lump_tone = noise_Lumps * float_Lump_tone_inB;
      float add_Earth_tone = mul_Mound_tone + mul_Lump_tone;
      float gradient_Earth_color_1 = add_Earth_tone - 0.20000;
      float gradient_Earth_color_2 = gradient_Earth_color_1 / 0.16000;
      float gradient_Earth_color_3 = clamp(gradient_Earth_color_2,0.0,1.0);
      vec4 gradient_Earth_color_4 = mix(vec4(0.42,0.267,0.133, 1.0),vec4(0.604,0.412,0.208, 1.0),gradient_Earth_color_3);
      float gradient_Earth_color_5 = add_Earth_tone - 0.36000;
      float gradient_Earth_color_6 = gradient_Earth_color_5 / 0.16000;
      float gradient_Earth_color_7 = clamp(gradient_Earth_color_6,0.0,1.0);
      vec4 gradient_Earth_color_8 = mix(gradient_Earth_color_4,vec4(0.741,0.533,0.286, 1.0),gradient_Earth_color_7);
      float gradient_Earth_color_9 = add_Earth_tone - 0.52000;
      float gradient_Earth_color_10 = gradient_Earth_color_9 / 0.20000;
      float gradient_Earth_color_11 = clamp(gradient_Earth_color_10,0.0,1.0);
      vec4 gradient_Earth_color = mix(gradient_Earth_color_8,vec4(0.839,0.663,0.408, 1.0),gradient_Earth_color_11);
      float gradient_Stone_color_1 = voronoi_Stones.z - 0.62000;
      float gradient_Stone_color_2 = gradient_Stone_color_1 / 0.18000;
      float gradient_Stone_color_3 = clamp(gradient_Stone_color_2,0.0,1.0);
      vec4 gradient_Stone_color_4 = mix(vec4(0.416,0.396,0.373, 1.0),vec4(0.553,0.533,0.502, 1.0),gradient_Stone_color_3);
      float gradient_Stone_color_5 = voronoi_Stones.z - 0.80000;
      float gradient_Stone_color_6 = gradient_Stone_color_5 / 0.20000;
      float gradient_Stone_color_7 = clamp(gradient_Stone_color_6,0.0,1.0);
      vec4 gradient_Stone_color = mix(gradient_Stone_color_4,vec4(0.435,0.373,0.322, 1.0),gradient_Stone_color_7);
      float float_Dusty_stone = 0.220;
      vec4 mix_Dusty_stone = mix(gradient_Stone_color,gradient_Earth_color,float_Dusty_stone);
      float max_All_stones = max(mul_Stone_mask,mul_Pebble_mask);
      vec4 mix_Surface_color = mix(gradient_Earth_color,mix_Dusty_stone,max_All_stones);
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