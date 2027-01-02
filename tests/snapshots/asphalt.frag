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
      float noise_Bend_x = fractalNoise(v_local_pos * 40.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_nx = fractalNoise(v_local_pos_nx * 40.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_ny = fractalNoise(v_local_pos_ny * 40.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_x_nx_ny = fractalNoise(v_local_pos_nx_ny * 40.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y = fractalNoise(v_local_pos * 46.800 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx = fractalNoise(v_local_pos_nx * 46.800 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_nx_ny = fractalNoise(v_local_pos_nx_ny * 46.800 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_y_ny = fractalNoise(v_local_pos_ny * 46.800 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_nx = fractalNoise(v_local_pos_nx * 53.200 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z = fractalNoise(v_local_pos * 53.200 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_nx_ny = fractalNoise(v_local_pos_nx_ny * 53.200 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Bend_z_ny = fractalNoise(v_local_pos_ny * 53.200 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Worn_places_nx_ny = fractalNoise(v_local_pos_nx_ny * 2.600 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Worn_places_ny = fractalNoise(v_local_pos_ny * 2.600 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Worn_places = fractalNoise(v_local_pos * 2.600 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Worn_places_nx = fractalNoise(v_local_pos_nx * 2.600 + vec3(0.0, 0.0, 0.0), 5.0);
      vec3 vec3_Bend_id11 = vec3(noise_Bend_x,noise_Bend_y,noise_Bend_z);
      float float_Worn_in0 = 0.380;
      vec3 vec3_Bend_id11_ny = vec3(noise_Bend_x_ny,noise_Bend_y_ny,noise_Bend_z_ny);
      vec3 vec3_Bend_id11_nx_ny = vec3(noise_Bend_x_nx_ny,noise_Bend_y_nx_ny,noise_Bend_z_nx_ny);
      float float_Worn_in1 = 0.660;
      vec3 vec3_Bend_id11_nx = vec3(noise_Bend_x_nx,noise_Bend_y_nx,noise_Bend_z_nx);
      float smoothstep_Worn_ny = smoothstep(float_Worn_in0,float_Worn_in1,noise_Worn_places_ny);
      float smoothstep_Worn = smoothstep(float_Worn_in0,float_Worn_in1,noise_Worn_places);
      float smoothstep_Worn_nx_ny = smoothstep(float_Worn_in0,float_Worn_in1,noise_Worn_places_nx_ny);
      float smoothstep_Worn_nx = smoothstep(float_Worn_in0,float_Worn_in1,noise_Worn_places_nx);
      float float_Small_bend_inB = 0.012;
      vec3 mul_Small_bend = vec3_Bend_id11 * float_Small_bend_inB;
      vec3 mul_Small_bend_nx = vec3_Bend_id11_nx * float_Small_bend_inB;
      vec3 mul_Small_bend_ny = vec3_Bend_id11_ny * float_Small_bend_inB;
      vec3 mul_Small_bend_nx_ny = vec3_Bend_id11_nx_ny * float_Small_bend_inB;
      float remap_Visible_from_1 = smoothstep_Worn - 0.00000;
      float remap_Visible_from_2 = remap_Visible_from_1 * -0.50000;
      float remap_Visible_from = remap_Visible_from_2 + 0.62000;
      float remap_Visible_from_1_nx_ny = smoothstep_Worn_nx_ny - 0.00000;
      float remap_Visible_from_2_nx_ny = remap_Visible_from_1_nx_ny * -0.50000;
      float remap_Visible_from_nx_ny = remap_Visible_from_2_nx_ny + 0.62000;
      float remap_Visible_from_1_nx = smoothstep_Worn_nx - 0.00000;
      float remap_Visible_from_2_nx = remap_Visible_from_1_nx * -0.50000;
      float remap_Visible_from_nx = remap_Visible_from_2_nx + 0.62000;
      float remap_Visible_from_1_ny = smoothstep_Worn_ny - 0.00000;
      float remap_Visible_from_2_ny = remap_Visible_from_1_ny * -0.50000;
      float remap_Visible_from_ny = remap_Visible_from_2_ny + 0.62000;
      vec3 add_Grit_coordinates_ny = v_local_pos_ny + mul_Small_bend_ny;
      vec3 add_Grit_coordinates = v_local_pos + mul_Small_bend;
      vec3 add_Grit_coordinates_nx = v_local_pos_nx + mul_Small_bend_nx;
      vec3 add_Grit_coordinates_nx_ny = v_local_pos_nx_ny + mul_Small_bend_nx_ny;
      vec3 voronoi_Stones_nx = voronoi3(add_Grit_coordinates_nx * 38.000, 0.0, 1.000);
      vec3 voronoi_Stones = voronoi3(add_Grit_coordinates * 38.000, 0.0, 1.000);
      vec3 voronoi_Stones_nx_ny = voronoi3(add_Grit_coordinates_nx_ny * 38.000, 0.0, 1.000);
      vec3 voronoi_Stones_ny = voronoi3(add_Grit_coordinates_ny * 38.000, 0.0, 1.000);
      vec3 voronoi_Small_stones_ny = voronoi3(add_Grit_coordinates_ny * 80.000, 0.0, 1.000);
      float float_Stone_top_in0 = 0.030;
      float float_Stone_top_in1 = 0.200;
      vec3 voronoi_Small_stones = voronoi3(add_Grit_coordinates * 80.000, 0.0, 1.000);
      vec3 voronoi_Small_stones_nx = voronoi3(add_Grit_coordinates_nx * 80.000, 0.0, 1.000);
      vec3 voronoi_Small_stones_nx_ny = voronoi3(add_Grit_coordinates_nx_ny * 80.000, 0.0, 1.000);
      float smoothstep_Stone_top = smoothstep(float_Stone_top_in0,float_Stone_top_in1,voronoi_Stones.y);
      float smoothstep_Stone_top_nx = smoothstep(float_Stone_top_in0,float_Stone_top_in1,voronoi_Stones_nx.y);
      float smoothstep_Stone_top_ny = smoothstep(float_Stone_top_in0,float_Stone_top_in1,voronoi_Stones_ny.y);
      float smoothstep_Stone_top_nx_ny = smoothstep(float_Stone_top_in0,float_Stone_top_in1,voronoi_Stones_nx_ny.y);
      float sub_Visible_ny = voronoi_Stones_ny.z - remap_Visible_from_ny;
      float float_Small_top_in1 = 0.250;
      float sub_Visible = voronoi_Stones.z - remap_Visible_from;
      float float_Small_top_in0 = 0.030;
      float sub_Visible_nx = voronoi_Stones_nx.z - remap_Visible_from_nx;
      float sub_Visible_nx_ny = voronoi_Stones_nx_ny.z - remap_Visible_from_nx_ny;
      float smoothstep_Small_top_nx = smoothstep(float_Small_top_in0,float_Small_top_in1,voronoi_Small_stones_nx.y);
      float smoothstep_Small_top_nx_ny = smoothstep(float_Small_top_in0,float_Small_top_in1,voronoi_Small_stones_nx_ny.y);
      float smoothstep_Small_top = smoothstep(float_Small_top_in0,float_Small_top_in1,voronoi_Small_stones.y);
      float smoothstep_Small_top_ny = smoothstep(float_Small_top_in0,float_Small_top_in1,voronoi_Small_stones_ny.y);
      float float_Visible_stones_in0 = 0.000;
      float float_Visible_stones_in1 = 0.120;
      float smoothstep_Visible_stones_ny = smoothstep(float_Visible_stones_in0,float_Visible_stones_in1,sub_Visible_ny);
      float smoothstep_Visible_stones = smoothstep(float_Visible_stones_in0,float_Visible_stones_in1,sub_Visible);
      float float_Small_height_inB = 0.120;
      float smoothstep_Visible_stones_nx = smoothstep(float_Visible_stones_in0,float_Visible_stones_in1,sub_Visible_nx);
      float smoothstep_Visible_stones_nx_ny = smoothstep(float_Visible_stones_in0,float_Visible_stones_in1,sub_Visible_nx_ny);
      float mul_Small_height = smoothstep_Small_top * float_Small_height_inB;
      float mul_Small_height_nx_ny = smoothstep_Small_top_nx_ny * float_Small_height_inB;
      float mul_Small_height_nx = smoothstep_Small_top_nx * float_Small_height_inB;
      float mul_Small_height_ny = smoothstep_Small_top_ny * float_Small_height_inB;
      float mul_Stone_mask_nx_ny = smoothstep_Visible_stones_nx_ny * smoothstep_Stone_top_nx_ny;
      float mul_Stone_mask_nx = smoothstep_Visible_stones_nx * smoothstep_Stone_top_nx;
      float mul_Stone_mask = smoothstep_Visible_stones * smoothstep_Stone_top;
      float mul_Stone_mask_ny = smoothstep_Visible_stones_ny * smoothstep_Stone_top_ny;
      float float_Stone_height_inB = 0.700;
      float mul_Stone_height_nx_ny = mul_Stone_mask_nx_ny * float_Stone_height_inB;
      float mul_Stone_height_nx = mul_Stone_mask_nx * float_Stone_height_inB;
      float mul_Stone_height = mul_Stone_mask * float_Stone_height_inB;
      float mul_Stone_height_ny = mul_Stone_mask_ny * float_Stone_height_inB;
      float add_Height = mul_Stone_height + mul_Small_height;
      float add_Height_nx = mul_Stone_height_nx + mul_Small_height_nx;
      float add_Height_ny = mul_Stone_height_ny + mul_Small_height_ny;
      float add_Height_nx_ny = mul_Stone_height_nx_ny + mul_Small_height_nx_ny;
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((add_Height_nx - add_Height) * bump_Relief_x + (add_Height_ny - add_Height) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0040 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      float noise_Tar_tone = fractalNoise(v_local_pos * 24.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Stains = fractalNoise(v_local_pos * 4.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float gradient_Tar_1 = noise_Tar_tone - 0.25000;
      float gradient_Tar_2 = gradient_Tar_1 / 0.25000;
      float gradient_Tar_3 = clamp(gradient_Tar_2,0.0,1.0);
      vec4 gradient_Tar_4 = mix(vec4(0.114,0.11,0.122, 1.0),vec4(0.196,0.188,0.2, 1.0),gradient_Tar_3);
      float gradient_Tar_5 = noise_Tar_tone - 0.50000;
      float gradient_Tar_6 = gradient_Tar_5 / 0.30000;
      float gradient_Tar_7 = clamp(gradient_Tar_6,0.0,1.0);
      vec4 gradient_Tar = mix(gradient_Tar_4,vec4(0.29,0.275,0.29, 1.0),gradient_Tar_7);
      float gradient_Stain_light_1 = noise_Stains - 0.30000;
      float gradient_Stain_light_2 = gradient_Stain_light_1 / 0.25000;
      float gradient_Stain_light_3 = clamp(gradient_Stain_light_2,0.0,1.0);
      vec4 gradient_Stain_light = mix(vec4(0.435,0.416,0.447, 1.0),vec4(1,1,1, 1.0),gradient_Stain_light_3);
      float gradient_Stone_color_1 = voronoi_Small_stones.z - 0.00000;
      float gradient_Stone_color_2 = gradient_Stone_color_1 / 0.30000;
      float gradient_Stone_color_3 = clamp(gradient_Stone_color_2,0.0,1.0);
      vec4 gradient_Stone_color_4 = mix(vec4(0.302,0.275,0.278, 1.0),vec4(0.486,0.416,0.4, 1.0),gradient_Stone_color_3);
      float gradient_Stone_color_5 = voronoi_Small_stones.z - 0.30000;
      float gradient_Stone_color_6 = gradient_Stone_color_5 / 0.25000;
      float gradient_Stone_color_7 = clamp(gradient_Stone_color_6,0.0,1.0);
      vec4 gradient_Stone_color_8 = mix(gradient_Stone_color_4,vec4(0.592,0.522,0.482, 1.0),gradient_Stone_color_7);
      float gradient_Stone_color_9 = voronoi_Small_stones.z - 0.55000;
      float gradient_Stone_color_10 = gradient_Stone_color_9 / 0.25000;
      float gradient_Stone_color_11 = clamp(gradient_Stone_color_10,0.0,1.0);
      vec4 gradient_Stone_color_12 = mix(gradient_Stone_color_8,vec4(0.545,0.561,0.58, 1.0),gradient_Stone_color_11);
      float gradient_Stone_color_13 = voronoi_Small_stones.z - 0.80000;
      float gradient_Stone_color_14 = gradient_Stone_color_13 / 0.20000;
      float gradient_Stone_color_15 = clamp(gradient_Stone_color_14,0.0,1.0);
      vec4 gradient_Stone_color = mix(gradient_Stone_color_12,vec4(0.725,0.69,0.643, 1.0),gradient_Stone_color_15);
      vec4 mix_Road = mix(gradient_Tar,gradient_Stone_color,mul_Stone_mask);
      vec4 mul_Surface_color = mix_Road * gradient_Stain_light;
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = mul_Surface_color.xyz;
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