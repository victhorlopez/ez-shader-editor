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
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      vec3 vec3_Stroke_direction = vec3(7.000,26.000,12.000);
      float noise_Bend_x_ny = fractalNoise(v_local_pos_ny * 7.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_nx = fractalNoise(v_local_pos_nx * 7.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x = fractalNoise(v_local_pos * 7.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_nx_ny = fractalNoise(v_local_pos_nx_ny * 7.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_ny = fractalNoise(v_local_pos_ny * 8.190 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx = fractalNoise(v_local_pos_nx * 8.190 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y = fractalNoise(v_local_pos * 8.190 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx_ny = fractalNoise(v_local_pos_nx_ny * 8.190 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_nx = fractalNoise(v_local_pos_nx * 9.310 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z = fractalNoise(v_local_pos * 9.310 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_nx_ny = fractalNoise(v_local_pos_nx_ny * 9.310 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_ny = fractalNoise(v_local_pos_ny * 9.310 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Chips_nx = fractalNoise(v_local_pos_nx * 17.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Chips_nx_ny = fractalNoise(v_local_pos_nx_ny * 17.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Chips = fractalNoise(v_local_pos * 17.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Chips_ny = fractalNoise(v_local_pos_ny * 17.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Moss_fluff_nx = fractalNoise(v_local_pos_nx * 38.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Moss_fluff_nx_ny = fractalNoise(v_local_pos_nx_ny * 38.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Moss_fluff = fractalNoise(v_local_pos * 38.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Moss_fluff_ny = fractalNoise(v_local_pos_ny * 38.000 + vec3(0.0, 0.0, 0.0), 3.0);
      vec3 vec3_Bend_id11 = vec3(noise_Bend_x,noise_Bend_y,noise_Bend_z);
      vec3 vec3_Bend_id11_ny = vec3(noise_Bend_x_ny,noise_Bend_y_ny,noise_Bend_z_ny);
      vec3 vec3_Bend_id11_nx_ny = vec3(noise_Bend_x_nx_ny,noise_Bend_y_nx_ny,noise_Bend_z_nx_ny);
      vec3 vec3_Bend_id11_nx = vec3(noise_Bend_x_nx,noise_Bend_y_nx,noise_Bend_z_nx);
      float remap_Chip_depth_1 = noise_Chips - 0.40000;
      float remap_Chip_depth_2 = remap_Chip_depth_1 * 0.12500;
      float remap_Chip_depth_3 = remap_Chip_depth_2 + 0.00000;
      float remap_Chip_depth = clamp(remap_Chip_depth_3,0.00000,0.05000);
      float remap_Chip_depth_1_ny = noise_Chips_ny - 0.40000;
      float remap_Chip_depth_2_ny = remap_Chip_depth_1_ny * 0.12500;
      float remap_Chip_depth_3_ny = remap_Chip_depth_2_ny + 0.00000;
      float remap_Chip_depth_ny = clamp(remap_Chip_depth_3_ny,0.00000,0.05000);
      float remap_Chip_depth_1_nx = noise_Chips_nx - 0.40000;
      float remap_Chip_depth_2_nx = remap_Chip_depth_1_nx * 0.12500;
      float remap_Chip_depth_3_nx = remap_Chip_depth_2_nx + 0.00000;
      float remap_Chip_depth_nx = clamp(remap_Chip_depth_3_nx,0.00000,0.05000);
      float remap_Chip_depth_1_nx_ny = noise_Chips_nx_ny - 0.40000;
      float remap_Chip_depth_2_nx_ny = remap_Chip_depth_1_nx_ny * 0.12500;
      float remap_Chip_depth_3_nx_ny = remap_Chip_depth_2_nx_ny + 0.00000;
      float remap_Chip_depth_nx_ny = clamp(remap_Chip_depth_3_nx_ny,0.00000,0.05000);
      float float_Fluff_inB = 0.300;
      float mul_Fluff_nx_ny = noise_Moss_fluff_nx_ny * float_Fluff_inB;
      float mul_Fluff = noise_Moss_fluff * float_Fluff_inB;
      float mul_Fluff_ny = noise_Moss_fluff_ny * float_Fluff_inB;
      float mul_Fluff_nx = noise_Moss_fluff_nx * float_Fluff_inB;
      float float_Small_bend_inB = 0.050;
      vec3 mul_Small_bend = vec3_Bend_id11 * float_Small_bend_inB;
      vec3 mul_Small_bend_nx = vec3_Bend_id11_nx * float_Small_bend_inB;
      vec3 mul_Small_bend_ny = vec3_Bend_id11_ny * float_Small_bend_inB;
      vec3 mul_Small_bend_nx_ny = vec3_Bend_id11_nx_ny * float_Small_bend_inB;
      vec3 add_Uneven_coordinates_ny = v_local_pos_ny + mul_Small_bend_ny;
      vec3 add_Uneven_coordinates_nx = v_local_pos_nx + mul_Small_bend_nx;
      vec3 add_Uneven_coordinates = v_local_pos + mul_Small_bend;
      vec3 add_Uneven_coordinates_nx_ny = v_local_pos_nx_ny + mul_Small_bend_nx_ny;
      vec3 voronoi_Stones_nx_ny = voronoi3(add_Uneven_coordinates_nx_ny * 5.000, 0.0, 0.750);
      vec3 voronoi_Stones = voronoi3(add_Uneven_coordinates * 5.000, 0.0, 0.750);
      vec3 voronoi_Stones_nx = voronoi3(add_Uneven_coordinates_nx * 5.000, 0.0, 0.750);
      vec3 voronoi_Stones_ny = voronoi3(add_Uneven_coordinates_ny * 5.000, 0.0, 0.750);
      vec3 mul_Stroke_position_nx = add_Uneven_coordinates_nx * vec3_Stroke_direction;
      vec3 mul_Stroke_position_nx_ny = add_Uneven_coordinates_nx_ny * vec3_Stroke_direction;
      vec3 mul_Stroke_position = add_Uneven_coordinates * vec3_Stroke_direction;
      vec3 mul_Stroke_position_ny = add_Uneven_coordinates_ny * vec3_Stroke_direction;
      vec3 voronoi_Flat_sides_nx = voronoi3(add_Uneven_coordinates_nx * 10.000, 0.0, 1.000);
      vec3 voronoi_Flat_sides_ny = voronoi3(add_Uneven_coordinates_ny * 10.000, 0.0, 1.000);
      vec3 voronoi_Flat_sides = voronoi3(add_Uneven_coordinates * 10.000, 0.0, 1.000);
      vec3 voronoi_Flat_sides_nx_ny = voronoi3(add_Uneven_coordinates_nx_ny * 10.000, 0.0, 1.000);
      float sub_Worn_edge_ny = voronoi_Stones_ny.y - remap_Chip_depth_ny;
      float sub_Worn_edge = voronoi_Stones.y - remap_Chip_depth;
      float sub_Worn_edge_nx = voronoi_Stones_nx.y - remap_Chip_depth_nx;
      float sub_Worn_edge_nx_ny = voronoi_Stones_nx_ny.y - remap_Chip_depth_nx_ny;
      float float_Side_height_inB = 0.300;
      float noise_Strokes_nx_ny = fractalNoise(mul_Stroke_position_nx_ny * 0.800 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Strokes = fractalNoise(mul_Stroke_position * 0.800 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Strokes_nx = fractalNoise(mul_Stroke_position_nx * 0.800 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Strokes_ny = fractalNoise(mul_Stroke_position_ny * 0.800 + vec3(0.0, 0.0, 0.0), 3.0);
      float mul_Side_height_ny = voronoi_Flat_sides_ny.x * float_Side_height_inB;
      float mul_Side_height = voronoi_Flat_sides.x * float_Side_height_inB;
      float mul_Side_height_nx_ny = voronoi_Flat_sides_nx_ny.x * float_Side_height_inB;
      float mul_Side_height_nx = voronoi_Flat_sides_nx.x * float_Side_height_inB;
      float float_Stone_mask_in1 = 0.045;
      float float_Stone_mask_in0 = 0.015;
      float smoothstep_Stone_mask_ny = smoothstep(float_Stone_mask_in0,float_Stone_mask_in1,sub_Worn_edge_ny);
      float smoothstep_Stone_mask = smoothstep(float_Stone_mask_in0,float_Stone_mask_in1,sub_Worn_edge);
      float smoothstep_Stone_mask_nx_ny = smoothstep(float_Stone_mask_in0,float_Stone_mask_in1,sub_Worn_edge_nx_ny);
      float float_Dome_in0 = 0.000;
      float float_Dome_in1 = 0.220;
      float smoothstep_Stone_mask_nx = smoothstep(float_Stone_mask_in0,float_Stone_mask_in1,sub_Worn_edge_nx);
      float smoothstep_Dome_ny = smoothstep(float_Dome_in0,float_Dome_in1,sub_Worn_edge_ny);
      float smoothstep_Dome_nx_ny = smoothstep(float_Dome_in0,float_Dome_in1,sub_Worn_edge_nx_ny);
      float smoothstep_Dome = smoothstep(float_Dome_in0,float_Dome_in1,sub_Worn_edge);
      float smoothstep_Dome_nx = smoothstep(float_Dome_in0,float_Dome_in1,sub_Worn_edge_nx);
      float float_Stroke_height_inB = 0.140;
      float mul_Stroke_height_nx = noise_Strokes_nx * float_Stroke_height_inB;
      float mul_Stroke_height = noise_Strokes * float_Stroke_height_inB;
      float mul_Stroke_height_nx_ny = noise_Strokes_nx_ny * float_Stroke_height_inB;
      float mul_Stroke_height_ny = noise_Strokes_ny * float_Stroke_height_inB;
      float add_Stone_relief_ny = mul_Side_height_ny + mul_Stroke_height_ny;
      float add_Stone_relief_nx_ny = mul_Side_height_nx_ny + mul_Stroke_height_nx_ny;
      float add_Stone_relief = mul_Side_height + mul_Stroke_height;
      float add_Stone_relief_nx = mul_Side_height_nx + mul_Stroke_height_nx;
      float add_Stone_height_ny = smoothstep_Dome_ny + add_Stone_relief_ny;
      float add_Stone_height = smoothstep_Dome + add_Stone_relief;
      float add_Stone_height_nx = smoothstep_Dome_nx + add_Stone_relief_nx;
      float add_Stone_height_nx_ny = smoothstep_Dome_nx_ny + add_Stone_relief_nx_ny;
      float mix_Height = mix(mul_Fluff,add_Stone_height,smoothstep_Stone_mask);
      float mix_Height_ny = mix(mul_Fluff_ny,add_Stone_height_ny,smoothstep_Stone_mask_ny);
      float mix_Height_nx = mix(mul_Fluff_nx,add_Stone_height_nx,smoothstep_Stone_mask_nx);
      float mix_Height_nx_ny = mix(mul_Fluff_nx_ny,add_Stone_height_nx_ny,smoothstep_Stone_mask_nx_ny);
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((mix_Height_nx - mix_Height) * bump_Relief_x + (mix_Height_ny - mix_Height) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0450 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      vec4 vec4_Light_stone = vec4(0.867,0.851,0.761, 1.0);
      vec4 vec4_Earth = vec4(0.184,0.165,0.125, 1.0);
      float noise_Damp_places = fractalNoise(v_local_pos * 3.500 + vec3(0.0, 0.0, 0.0), 3.0);
      float gradient_Moss_color_1 = noise_Moss_fluff - 0.25000;
      float gradient_Moss_color_2 = gradient_Moss_color_1 / 0.25000;
      float gradient_Moss_color_3 = clamp(gradient_Moss_color_2,0.0,1.0);
      vec4 gradient_Moss_color_4 = mix(vec4(0.141,0.2,0.063, 1.0),vec4(0.302,0.392,0.125, 1.0),gradient_Moss_color_3);
      float gradient_Moss_color_5 = noise_Moss_fluff - 0.50000;
      float gradient_Moss_color_6 = gradient_Moss_color_5 / 0.28000;
      float gradient_Moss_color_7 = clamp(gradient_Moss_color_6,0.0,1.0);
      vec4 gradient_Moss_color = mix(gradient_Moss_color_4,vec4(0.514,0.588,0.227, 1.0),gradient_Moss_color_7);
      float float_Damp_in0 = 0.420;
      float float_Damp_in1 = 0.620;
      float smoothstep_Damp = smoothstep(float_Damp_in0,float_Damp_in1,noise_Damp_places);
      vec4 mix_Joint_color = mix(vec4_Earth,gradient_Moss_color,smoothstep_Damp);
      float float_Stone_part_inB = 0.420;
      float mul_Stone_part = voronoi_Stones.z * float_Stone_part_inB;
      float float_Side_part_inB = 0.200;
      float mul_Side_part = voronoi_Flat_sides.z * float_Side_part_inB;
      float float_Edge_start_in0 = 0.045;
      float float_Edge_start_in1 = 0.070;
      float smoothstep_Edge_start = smoothstep(float_Edge_start_in0,float_Edge_start_in1,sub_Worn_edge);
      float float_Edge_end_in1 = 0.130;
      float float_Edge_end_in0 = 0.080;
      float smoothstep_Edge_end = smoothstep(float_Edge_end_in0,float_Edge_end_in1,sub_Worn_edge);
      float float_Stroke_part_inB = 0.420;
      float mul_Stroke_part = noise_Strokes * float_Stroke_part_inB;
      float add_Stone_and_sides = mul_Stone_part + mul_Side_part;
      float sub_Light_edge = smoothstep_Edge_start - smoothstep_Edge_end;
      float add_Stone_tone = add_Stone_and_sides + mul_Stroke_part;
      float float_Light_amount_inB = 0.450;
      float mul_Light_amount = sub_Light_edge * float_Light_amount_inB;
      float gradient_Stone_color_1 = add_Stone_tone - 0.20000;
      float gradient_Stone_color_2 = gradient_Stone_color_1 / 0.25000;
      float gradient_Stone_color_3 = clamp(gradient_Stone_color_2,0.0,1.0);
      vec4 gradient_Stone_color_4 = mix(vec4(0.247,0.29,0.314, 1.0),vec4(0.408,0.447,0.435, 1.0),gradient_Stone_color_3);
      float gradient_Stone_color_5 = add_Stone_tone - 0.45000;
      float gradient_Stone_color_6 = gradient_Stone_color_5 / 0.25000;
      float gradient_Stone_color_7 = clamp(gradient_Stone_color_6,0.0,1.0);
      vec4 gradient_Stone_color_8 = mix(gradient_Stone_color_4,vec4(0.588,0.6,0.541, 1.0),gradient_Stone_color_7);
      float gradient_Stone_color_9 = add_Stone_tone - 0.70000;
      float gradient_Stone_color_10 = gradient_Stone_color_9 / 0.25000;
      float gradient_Stone_color_11 = clamp(gradient_Stone_color_10,0.0,1.0);
      vec4 gradient_Stone_color = mix(gradient_Stone_color_8,vec4(0.769,0.749,0.651, 1.0),gradient_Stone_color_11);
      vec4 mix_Painted_stone = mix(gradient_Stone_color,vec4_Light_stone,mul_Light_amount);
      vec4 mix_Surface_color = mix(mix_Joint_color,mix_Painted_stone,smoothstep_Stone_mask);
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