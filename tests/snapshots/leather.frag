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
      vec3 vec3_Stretch = vec3(0.800,2.400,0.800);
      float noise_Bend_x_nx = fractalNoise(v_local_pos_nx * 9.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x = fractalNoise(v_local_pos * 9.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_nx_ny = fractalNoise(v_local_pos_nx_ny * 9.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_ny = fractalNoise(v_local_pos_ny * 9.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx = fractalNoise(v_local_pos_nx * 10.700 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx_ny = fractalNoise(v_local_pos_nx_ny * 10.700 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y = fractalNoise(v_local_pos * 10.700 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_ny = fractalNoise(v_local_pos_ny * 10.700 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_ny = fractalNoise(v_local_pos_ny * 12.100 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z = fractalNoise(v_local_pos * 12.100 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_nx = fractalNoise(v_local_pos_nx * 12.100 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_nx_ny = fractalNoise(v_local_pos_nx_ny * 12.100 + vec3(0.0, 0.0, 0.0), 2.0);
      vec3 vec3_Bend_id11 = vec3(noise_Bend_x,noise_Bend_y,noise_Bend_z);
      vec3 vec3_Bend_id11_ny = vec3(noise_Bend_x_ny,noise_Bend_y_ny,noise_Bend_z_ny);
      vec3 vec3_Bend_id11_nx_ny = vec3(noise_Bend_x_nx_ny,noise_Bend_y_nx_ny,noise_Bend_z_nx_ny);
      vec3 vec3_Bend_id11_nx = vec3(noise_Bend_x_nx,noise_Bend_y_nx,noise_Bend_z_nx);
      float float_Small_bend_inB = 0.014;
      vec3 mul_Small_bend = vec3_Bend_id11 * float_Small_bend_inB;
      vec3 mul_Small_bend_nx = vec3_Bend_id11_nx * float_Small_bend_inB;
      vec3 mul_Small_bend_ny = vec3_Bend_id11_ny * float_Small_bend_inB;
      vec3 mul_Small_bend_nx_ny = vec3_Bend_id11_nx_ny * float_Small_bend_inB;
      vec3 add_Skin_coordinates_nx = v_local_pos_nx + mul_Small_bend_nx;
      vec3 add_Skin_coordinates_nx_ny = v_local_pos_nx_ny + mul_Small_bend_nx_ny;
      vec3 add_Skin_coordinates = v_local_pos + mul_Small_bend;
      vec3 add_Skin_coordinates_ny = v_local_pos_ny + mul_Small_bend_ny;
      vec3 voronoi_Large_cells = voronoi3(add_Skin_coordinates * 50.000, 0.0, 1.000);
      vec3 voronoi_Large_cells_ny = voronoi3(add_Skin_coordinates_ny * 50.000, 0.0, 1.000);
      vec3 voronoi_Large_cells_nx = voronoi3(add_Skin_coordinates_nx * 50.000, 0.0, 1.000);
      vec3 voronoi_Large_cells_nx_ny = voronoi3(add_Skin_coordinates_nx_ny * 50.000, 0.0, 1.000);
      vec3 voronoi_Small_cells_nx_ny = voronoi3(add_Skin_coordinates_nx_ny * 98.000, 0.0, 1.000);
      vec3 voronoi_Small_cells_ny = voronoi3(add_Skin_coordinates_ny * 98.000, 0.0, 1.000);
      vec3 voronoi_Small_cells = voronoi3(add_Skin_coordinates * 98.000, 0.0, 1.000);
      vec3 voronoi_Small_cells_nx = voronoi3(add_Skin_coordinates_nx * 98.000, 0.0, 1.000);
      float float_Large_pebbles_in0 = 0.000;
      vec3 mul_Stretched_position_ny = add_Skin_coordinates_ny * vec3_Stretch;
      vec3 mul_Stretched_position_nx_ny = add_Skin_coordinates_nx_ny * vec3_Stretch;
      float float_Large_pebbles_in1 = 0.220;
      vec3 mul_Stretched_position = add_Skin_coordinates * vec3_Stretch;
      vec3 mul_Stretched_position_nx = add_Skin_coordinates_nx * vec3_Stretch;
      float smoothstep_Large_pebbles = smoothstep(float_Large_pebbles_in0,float_Large_pebbles_in1,voronoi_Large_cells.y);
      float float_Small_pebbles_in0 = 0.000;
      float float_Small_pebbles_in1 = 0.250;
      float smoothstep_Large_pebbles_nx = smoothstep(float_Large_pebbles_in0,float_Large_pebbles_in1,voronoi_Large_cells_nx.y);
      float smoothstep_Large_pebbles_ny = smoothstep(float_Large_pebbles_in0,float_Large_pebbles_in1,voronoi_Large_cells_ny.y);
      float smoothstep_Large_pebbles_nx_ny = smoothstep(float_Large_pebbles_in0,float_Large_pebbles_in1,voronoi_Large_cells_nx_ny.y);
      float smoothstep_Small_pebbles = smoothstep(float_Small_pebbles_in0,float_Small_pebbles_in1,voronoi_Small_cells.y);
      float smoothstep_Small_pebbles_nx = smoothstep(float_Small_pebbles_in0,float_Small_pebbles_in1,voronoi_Small_cells_nx.y);
      float smoothstep_Small_pebbles_ny = smoothstep(float_Small_pebbles_in0,float_Small_pebbles_in1,voronoi_Small_cells_ny.y);
      float smoothstep_Small_pebbles_nx_ny = smoothstep(float_Small_pebbles_in0,float_Small_pebbles_in1,voronoi_Small_cells_nx_ny.y);
      float noise_Folds = fractalNoise(mul_Stretched_position * 2.200 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Folds_ny = fractalNoise(mul_Stretched_position_ny * 2.200 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Folds_nx = fractalNoise(mul_Stretched_position_nx * 2.200 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Folds_nx_ny = fractalNoise(mul_Stretched_position_nx_ny * 2.200 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Creases = ridgedNoise(mul_Stretched_position * 4.500 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Creases_nx_ny = ridgedNoise(mul_Stretched_position_nx_ny * 4.500 + vec3(0.0, 0.0, 0.0), 4.0);
      float float_Large_height_inB = 0.500;
      float noise_Creases_nx = ridgedNoise(mul_Stretched_position_nx * 4.500 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Creases_ny = ridgedNoise(mul_Stretched_position_ny * 4.500 + vec3(0.0, 0.0, 0.0), 4.0);
      float mul_Large_height_ny = smoothstep_Large_pebbles_ny * float_Large_height_inB;
      float mul_Large_height_nx_ny = smoothstep_Large_pebbles_nx_ny * float_Large_height_inB;
      float float_Small_height_inB = 0.280;
      float mul_Large_height = smoothstep_Large_pebbles * float_Large_height_inB;
      float mul_Large_height_nx = smoothstep_Large_pebbles_nx * float_Large_height_inB;
      float mul_Small_height_ny = smoothstep_Small_pebbles_ny * float_Small_height_inB;
      float mul_Small_height = smoothstep_Small_pebbles * float_Small_height_inB;
      float float_Fold_height_inB = 13.000;
      float mul_Small_height_nx = smoothstep_Small_pebbles_nx * float_Small_height_inB;
      float mul_Small_height_nx_ny = smoothstep_Small_pebbles_nx_ny * float_Small_height_inB;
      float mul_Fold_height_ny = noise_Folds_ny * float_Fold_height_inB;
      float mul_Fold_height_nx = noise_Folds_nx * float_Fold_height_inB;
      float mul_Fold_height_nx_ny = noise_Folds_nx_ny * float_Fold_height_inB;
      float mul_Fold_height = noise_Folds * float_Fold_height_inB;
      float float_Crease_mask_in1 = 0.900;
      float float_Crease_mask_in0 = 0.620;
      float smoothstep_Crease_mask = smoothstep(float_Crease_mask_in0,float_Crease_mask_in1,noise_Creases);
      float smoothstep_Crease_mask_nx = smoothstep(float_Crease_mask_in0,float_Crease_mask_in1,noise_Creases_nx);
      float smoothstep_Crease_mask_ny = smoothstep(float_Crease_mask_in0,float_Crease_mask_in1,noise_Creases_ny);
      float smoothstep_Crease_mask_nx_ny = smoothstep(float_Crease_mask_in0,float_Crease_mask_in1,noise_Creases_nx_ny);
      float add_Pebble_height_nx_ny = mul_Large_height_nx_ny + mul_Small_height_nx_ny;
      float add_Pebble_height_ny = mul_Large_height_ny + mul_Small_height_ny;
      float add_Pebble_height_nx = mul_Large_height_nx + mul_Small_height_nx;
      float add_Pebble_height = mul_Large_height + mul_Small_height;
      float float_Crease_depth_inB = 0.900;
      float mul_Crease_depth_nx_ny = smoothstep_Crease_mask_nx_ny * float_Crease_depth_inB;
      float mul_Crease_depth = smoothstep_Crease_mask * float_Crease_depth_inB;
      float mul_Crease_depth_nx = smoothstep_Crease_mask_nx * float_Crease_depth_inB;
      float mul_Crease_depth_ny = smoothstep_Crease_mask_ny * float_Crease_depth_inB;
      float sub_Folded_height = mul_Fold_height - mul_Crease_depth;
      float sub_Folded_height_ny = mul_Fold_height_ny - mul_Crease_depth_ny;
      float sub_Folded_height_nx_ny = mul_Fold_height_nx_ny - mul_Crease_depth_nx_ny;
      float sub_Folded_height_nx = mul_Fold_height_nx - mul_Crease_depth_nx;
      float add_Height_nx = add_Pebble_height_nx + sub_Folded_height_nx;
      float add_Height_ny = add_Pebble_height_ny + sub_Folded_height_ny;
      float add_Height = add_Pebble_height + sub_Folded_height;
      float add_Height_nx_ny = add_Pebble_height_nx_ny + sub_Folded_height_nx_ny;
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((add_Height_nx - add_Height) * bump_Relief_x + (add_Height_ny - add_Height) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0040 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      vec4 vec4_Worn_color = vec4(0.431,0.251,0.141, 1.0);
      vec4 vec4_Groove_color = vec4(0.071,0.031,0.024, 1.0);
      float noise_Dye = fractalNoise(v_local_pos * 3.400 + vec3(0.0, 0.0, 0.0), 5.0);
      float gradient_Dyed_skin_1 = noise_Dye - 0.25000;
      float gradient_Dyed_skin_2 = gradient_Dyed_skin_1 / 0.25000;
      float gradient_Dyed_skin_3 = clamp(gradient_Dyed_skin_2,0.0,1.0);
      vec4 gradient_Dyed_skin_4 = mix(vec4(0.11,0.051,0.031, 1.0),vec4(0.227,0.11,0.063, 1.0),gradient_Dyed_skin_3);
      float gradient_Dyed_skin_5 = noise_Dye - 0.50000;
      float gradient_Dyed_skin_6 = gradient_Dyed_skin_5 / 0.28000;
      float gradient_Dyed_skin_7 = clamp(gradient_Dyed_skin_6,0.0,1.0);
      vec4 gradient_Dyed_skin = mix(gradient_Dyed_skin_4,vec4(0.357,0.184,0.102, 1.0),gradient_Dyed_skin_7);
      float float_Worn_places_in1 = 0.850;
      float float_Worn_places_in0 = 0.500;
      float smoothstep_Worn_places = smoothstep(float_Worn_places_in0,float_Worn_places_in1,noise_Folds);
      float mul_Worn_pebbles = smoothstep_Worn_places * smoothstep_Large_pebbles;
      float remap_Groove_mask_1 = add_Pebble_height - 0.10000;
      float remap_Groove_mask_2 = remap_Groove_mask_1 * 1.66667;
      float remap_Groove_mask_3 = remap_Groove_mask_2 + 0.25000;
      float remap_Groove_mask = clamp(remap_Groove_mask_3,0.25000,1.00000);
      float float_Wear_inB = 0.400;
      float mul_Wear = mul_Worn_pebbles * float_Wear_inB;
      vec4 mix_Worn_skin = mix(gradient_Dyed_skin,vec4_Worn_color,mul_Wear);
      vec4 mix_Surface_color = mix(vec4_Groove_color,mix_Worn_skin,remap_Groove_mask);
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