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
      float noise_Bend_x = fractalNoise(v_local_pos * 6.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_nx_ny = fractalNoise(v_local_pos_nx_ny * 6.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_nx = fractalNoise(v_local_pos_nx * 6.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_ny = fractalNoise(v_local_pos_ny * 6.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y = fractalNoise(v_local_pos * 7.020 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx = fractalNoise(v_local_pos_nx * 7.020 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_ny = fractalNoise(v_local_pos_ny * 7.020 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx_ny = fractalNoise(v_local_pos_nx_ny * 7.020 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z = fractalNoise(v_local_pos * 7.980 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_nx = fractalNoise(v_local_pos_nx * 7.980 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_ny = fractalNoise(v_local_pos_ny * 7.980 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_nx_ny = fractalNoise(v_local_pos_nx_ny * 7.980 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Wind_marks = fractalNoise(v_local_pos * 9.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Wind_marks_nx = fractalNoise(v_local_pos_nx * 9.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Wind_marks_ny = fractalNoise(v_local_pos_ny * 9.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Wind_marks_nx_ny = fractalNoise(v_local_pos_nx_ny * 9.000 + vec3(0.0, 0.0, 0.0), 3.0);
      vec3 vec3_Bend_id11 = vec3(noise_Bend_x,noise_Bend_y,noise_Bend_z);
      vec3 vec3_Bend_id11_ny = vec3(noise_Bend_x_ny,noise_Bend_y_ny,noise_Bend_z_ny);
      vec3 vec3_Bend_id11_nx_ny = vec3(noise_Bend_x_nx_ny,noise_Bend_y_nx_ny,noise_Bend_z_nx_ny);
      float float_Wind_height_inB = 0.300;
      vec3 vec3_Bend_id11_nx = vec3(noise_Bend_x_nx,noise_Bend_y_nx,noise_Bend_z_nx);
      float mul_Wind_height = noise_Wind_marks * float_Wind_height_inB;
      float mul_Wind_height_nx = noise_Wind_marks_nx * float_Wind_height_inB;
      float mul_Wind_height_ny = noise_Wind_marks_ny * float_Wind_height_inB;
      float mul_Wind_height_nx_ny = noise_Wind_marks_nx_ny * float_Wind_height_inB;
      float float_Small_bend_inB = 0.130;
      vec3 mul_Small_bend = vec3_Bend_id11 * float_Small_bend_inB;
      vec3 mul_Small_bend_nx = vec3_Bend_id11_nx * float_Small_bend_inB;
      vec3 mul_Small_bend_ny = vec3_Bend_id11_ny * float_Small_bend_inB;
      vec3 mul_Small_bend_nx_ny = vec3_Bend_id11_nx_ny * float_Small_bend_inB;
      vec3 add_Broken_coordinates_nx = v_local_pos_nx + mul_Small_bend_nx;
      vec3 add_Broken_coordinates_nx_ny = v_local_pos_nx_ny + mul_Small_bend_nx_ny;
      vec3 add_Broken_coordinates = v_local_pos + mul_Small_bend;
      vec3 add_Broken_coordinates_ny = v_local_pos_ny + mul_Small_bend_ny;
      vec3 voronoi_Plates_ny = voronoi3(add_Broken_coordinates_ny * 3.400, 0.0, 1.000);
      vec3 voronoi_Plates_nx_ny = voronoi3(add_Broken_coordinates_nx_ny * 3.400, 0.0, 1.000);
      vec3 voronoi_Plates = voronoi3(add_Broken_coordinates * 3.400, 0.0, 1.000);
      vec3 voronoi_Plates_nx = voronoi3(add_Broken_coordinates_nx * 3.400, 0.0, 1.000);
      vec3 voronoi_Shards_nx_ny = voronoi3(add_Broken_coordinates_nx_ny * 8.500, 0.0, 1.000);
      vec3 voronoi_Shards_nx = voronoi3(add_Broken_coordinates_nx * 8.500, 0.0, 1.000);
      vec3 voronoi_Shards = voronoi3(add_Broken_coordinates * 8.500, 0.0, 1.000);
      vec3 voronoi_Shards_ny = voronoi3(add_Broken_coordinates_ny * 8.500, 0.0, 1.000);
      float float_Crack_in1 = 0.030;
      float float_Crack_in0 = 0.008;
      float smoothstep_Crack_nx_ny = smoothstep(float_Crack_in0,float_Crack_in1,voronoi_Plates_nx_ny.y);
      float float_Away_from_edge_in0 = 0.030;
      float smoothstep_Crack = smoothstep(float_Crack_in0,float_Crack_in1,voronoi_Plates.y);
      float float_Away_from_edge_in1 = 0.140;
      float smoothstep_Crack_nx = smoothstep(float_Crack_in0,float_Crack_in1,voronoi_Plates_nx.y);
      float smoothstep_Crack_ny = smoothstep(float_Crack_in0,float_Crack_in1,voronoi_Plates_ny.y);
      float smoothstep_Away_from_edge_nx = smoothstep(float_Away_from_edge_in0,float_Away_from_edge_in1,voronoi_Plates_nx.y);
      float float_Broken_plates_in0 = 0.680;
      float smoothstep_Away_from_edge = smoothstep(float_Away_from_edge_in0,float_Away_from_edge_in1,voronoi_Plates.y);
      float float_Broken_plates_in1 = 0.720;
      float smoothstep_Away_from_edge_nx_ny = smoothstep(float_Away_from_edge_in0,float_Away_from_edge_in1,voronoi_Plates_nx_ny.y);
      float smoothstep_Away_from_edge_ny = smoothstep(float_Away_from_edge_in0,float_Away_from_edge_in1,voronoi_Plates_ny.y);
      float smoothstep_Broken_plates = smoothstep(float_Broken_plates_in0,float_Broken_plates_in1,voronoi_Plates.z);
      float float_Plate_step_inB = 0.800;
      float smoothstep_Broken_plates_nx = smoothstep(float_Broken_plates_in0,float_Broken_plates_in1,voronoi_Plates_nx.z);
      float smoothstep_Broken_plates_ny = smoothstep(float_Broken_plates_in0,float_Broken_plates_in1,voronoi_Plates_ny.z);
      float smoothstep_Broken_plates_nx_ny = smoothstep(float_Broken_plates_in0,float_Broken_plates_in1,voronoi_Plates_nx_ny.z);
      float mul_Plate_step_nx = voronoi_Plates_nx.z * float_Plate_step_inB;
      float mul_Plate_step = voronoi_Plates.z * float_Plate_step_inB;
      float mul_Plate_step_nx_ny = voronoi_Plates_nx_ny.z * float_Plate_step_inB;
      float mul_Plate_step_ny = voronoi_Plates_ny.z * float_Plate_step_inB;
      float float_Away_from_shard_in0 = 0.004;
      float float_Away_from_shard_in1 = 0.030;
      float smoothstep_Away_from_shard_nx_ny = smoothstep(float_Away_from_shard_in0,float_Away_from_shard_in1,voronoi_Shards_nx_ny.y);
      float smoothstep_Away_from_shard_ny = smoothstep(float_Away_from_shard_in0,float_Away_from_shard_in1,voronoi_Shards_ny.y);
      float smoothstep_Away_from_shard = smoothstep(float_Away_from_shard_in0,float_Away_from_shard_in1,voronoi_Shards.y);
      float smoothstep_Away_from_shard_nx = smoothstep(float_Away_from_shard_in0,float_Away_from_shard_in1,voronoi_Shards_nx.y);
      float float_Crack_height_inB = 0.500;
      float mul_Crack_height = smoothstep_Crack * float_Crack_height_inB;
      float mul_Crack_height_nx_ny = smoothstep_Crack_nx_ny * float_Crack_height_inB;
      float mul_Crack_height_nx = smoothstep_Crack_nx * float_Crack_height_inB;
      float mul_Crack_height_ny = smoothstep_Crack_ny * float_Crack_height_inB;
      float oneminus_Near_edge = 1.0 - smoothstep_Away_from_edge;
      float oneminus_Near_edge_nx = 1.0 - smoothstep_Away_from_edge_nx;
      float oneminus_Near_edge_ny = 1.0 - smoothstep_Away_from_edge_ny;
      float oneminus_Near_edge_nx_ny = 1.0 - smoothstep_Away_from_edge_nx_ny;
      float float_Raised_edge_inB = 0.550;
      float oneminus_Shard_line_nx = 1.0 - smoothstep_Away_from_shard_nx;
      float oneminus_Shard_line_nx_ny = 1.0 - smoothstep_Away_from_shard_nx_ny;
      float oneminus_Shard_line = 1.0 - smoothstep_Away_from_shard;
      float oneminus_Shard_line_ny = 1.0 - smoothstep_Away_from_shard_ny;
      float mul_Raised_edge_nx_ny = oneminus_Near_edge_nx_ny * float_Raised_edge_inB;
      float mul_Raised_edge_nx = oneminus_Near_edge_nx * float_Raised_edge_inB;
      float mul_Raised_edge = oneminus_Near_edge * float_Raised_edge_inB;
      float mul_Raised_edge_ny = oneminus_Near_edge_ny * float_Raised_edge_inB;
      float mul_Thin_cracks = oneminus_Shard_line * smoothstep_Broken_plates;
      float mul_Thin_cracks_nx_ny = oneminus_Shard_line_nx_ny * smoothstep_Broken_plates_nx_ny;
      float mul_Thin_cracks_nx = oneminus_Shard_line_nx * smoothstep_Broken_plates_nx;
      float mul_Thin_cracks_ny = oneminus_Shard_line_ny * smoothstep_Broken_plates_ny;
      float add_Plate_height_ny = mul_Plate_step_ny + mul_Raised_edge_ny;
      float add_Plate_height_nx_ny = mul_Plate_step_nx_ny + mul_Raised_edge_nx_ny;
      float add_Plate_height_nx = mul_Plate_step_nx + mul_Raised_edge_nx;
      float add_Plate_height = mul_Plate_step + mul_Raised_edge;
      float float_Thin_depth_inB = 0.250;
      float mul_Thin_depth_nx_ny = mul_Thin_cracks_nx_ny * float_Thin_depth_inB;
      float mul_Thin_depth_ny = mul_Thin_cracks_ny * float_Thin_depth_inB;
      float mul_Thin_depth = mul_Thin_cracks * float_Thin_depth_inB;
      float mul_Thin_depth_nx = mul_Thin_cracks_nx * float_Thin_depth_inB;
      float add_With_cracks = add_Plate_height + mul_Crack_height;
      float add_With_cracks_nx = add_Plate_height_nx + mul_Crack_height_nx;
      float add_With_cracks_ny = add_Plate_height_ny + mul_Crack_height_ny;
      float add_With_cracks_nx_ny = add_Plate_height_nx_ny + mul_Crack_height_nx_ny;
      float sub_With_thin_cracks = add_With_cracks - mul_Thin_depth;
      float sub_With_thin_cracks_nx = add_With_cracks_nx - mul_Thin_depth_nx;
      float sub_With_thin_cracks_ny = add_With_cracks_ny - mul_Thin_depth_ny;
      float sub_With_thin_cracks_nx_ny = add_With_cracks_nx_ny - mul_Thin_depth_nx_ny;
      float add_Height = sub_With_thin_cracks + mul_Wind_height;
      float add_Height_nx = sub_With_thin_cracks_nx + mul_Wind_height_nx;
      float add_Height_ny = sub_With_thin_cracks_ny + mul_Wind_height_ny;
      float add_Height_nx_ny = sub_With_thin_cracks_nx_ny + mul_Wind_height_nx_ny;
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((add_Height_nx - add_Height) * bump_Relief_x + (add_Height_ny - add_Height) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0220 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      vec4 vec4_Snow = vec4(0.933,0.976,0.988, 1.0);
      vec4 vec4_Deep_water = vec4(0.051,0.290,0.471, 1.0);
      float noise_Depth = fractalNoise(v_local_pos * 3.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float float_Cloud_tone_inB = 0.700;
      float mul_Cloud_tone = noise_Depth * float_Cloud_tone_inB;
      float noise_Frost_places = ridgedNoise(add_Broken_coordinates * 13.000 + vec3(0.0, 0.0, 0.0), 5.0);
      float float_Cell_tone_inB = 0.380;
      float mul_Cell_tone = voronoi_Plates.z * float_Cell_tone_inB;
      float float_Frost_in1 = 0.950;
      float float_Frost_in0 = 0.550;
      float smoothstep_Frost = smoothstep(float_Frost_in0,float_Frost_in1,noise_Frost_places);
      float add_Tone = mul_Cell_tone + mul_Cloud_tone;
      float mul_Edge_frost = oneminus_Near_edge * smoothstep_Frost;
      float gradient_Ice_1 = add_Tone - 0.20000;
      float gradient_Ice_2 = gradient_Ice_1 / 0.25000;
      float gradient_Ice_3 = clamp(gradient_Ice_2,0.0,1.0);
      vec4 gradient_Ice_4 = mix(vec4(0.102,0.416,0.612, 1.0),vec4(0.184,0.576,0.741, 1.0),gradient_Ice_3);
      float gradient_Ice_5 = add_Tone - 0.45000;
      float gradient_Ice_6 = gradient_Ice_5 / 0.25000;
      float gradient_Ice_7 = clamp(gradient_Ice_6,0.0,1.0);
      vec4 gradient_Ice_8 = mix(gradient_Ice_4,vec4(0.333,0.71,0.812, 1.0),gradient_Ice_7);
      float gradient_Ice_9 = add_Tone - 0.70000;
      float gradient_Ice_10 = gradient_Ice_9 / 0.25000;
      float gradient_Ice_11 = clamp(gradient_Ice_10,0.0,1.0);
      vec4 gradient_Ice = mix(gradient_Ice_8,vec4(0.525,0.816,0.863, 1.0),gradient_Ice_11);
      float max_White_mask = max(mul_Edge_frost,mul_Thin_cracks);
      float float_White_amount_inB = 0.650;
      float mul_White_amount = max_White_mask * float_White_amount_inB;
      vec4 mix_Frosted_ice = mix(gradient_Ice,vec4_Snow,mul_White_amount);
      vec4 mix_Surface_color = mix(vec4_Deep_water,mix_Frosted_ice,smoothstep_Crack);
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