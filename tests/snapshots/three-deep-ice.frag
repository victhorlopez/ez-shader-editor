precision highp float;
out vec4 frag_color;
in vec3 v_normal;
in vec3 v_pos;
in vec3 v_local_pos;
in vec3 v_local_normal;
uniform vec3 cameraPosition;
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
uniform mat4 modelMatrix;
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - cameraPosition);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      float noise_Uneven_nx = fractalNoise(v_local_pos_nx * 9.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Uneven = fractalNoise(v_local_pos * 9.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Uneven_nx_ny = fractalNoise(v_local_pos_nx_ny * 9.000 + vec3(0.0, 0.0, 0.0), 2.0);
      float noise_Uneven_ny = fractalNoise(v_local_pos_ny * 9.000 + vec3(0.0, 0.0, 0.0), 2.0);
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((noise_Uneven_nx - noise_Uneven) * bump_Relief_x + (noise_Uneven_ny - noise_Uneven) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0300 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      vec3 inside_Near_1 = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
      vec3 inside_Near_2 = v_local_pos - inside_Near_1;
      vec3 inside_Near_3 = normalize(inside_Near_2);
      vec3 inside_Near_4 = normalize(v_local_normal);
      vec3 inside_Near_5 = refract(inside_Near_3,inside_Near_4,0.76336);
      float inside_Near_6 = dot(inside_Near_5,inside_Near_4);
      float inside_Near_7 = 0.0 - inside_Near_6;
      float inside_Near_8 = max(inside_Near_7,0.1);
      float inside_Near_9 = 0.03000 / inside_Near_8;
      vec3 inside_Near_10 = inside_Near_5 * inside_Near_9;
      vec3 inside_Near = v_local_pos + inside_Near_10;
      vec3 inside_Middle_1 = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
      vec3 inside_Middle_2 = v_local_pos - inside_Middle_1;
      vec3 inside_Middle_3 = normalize(inside_Middle_2);
      vec3 inside_Middle_4 = normalize(v_local_normal);
      vec3 inside_Middle_5 = refract(inside_Middle_3,inside_Middle_4,0.76336);
      float inside_Middle_6 = dot(inside_Middle_5,inside_Middle_4);
      float inside_Middle_7 = 0.0 - inside_Middle_6;
      float inside_Middle_8 = max(inside_Middle_7,0.1);
      float inside_Middle_9 = 0.07000 / inside_Middle_8;
      vec3 inside_Middle_10 = inside_Middle_5 * inside_Middle_9;
      vec3 inside_Middle = v_local_pos + inside_Middle_10;
      vec3 inside_Deep_1 = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
      vec3 inside_Deep_2 = v_local_pos - inside_Deep_1;
      vec3 inside_Deep_3 = normalize(inside_Deep_2);
      vec3 inside_Deep_4 = normalize(v_local_normal);
      vec3 inside_Deep_5 = refract(inside_Deep_3,inside_Deep_4,0.76336);
      float inside_Deep_6 = dot(inside_Deep_5,inside_Deep_4);
      float inside_Deep_7 = 0.0 - inside_Deep_6;
      float inside_Deep_8 = max(inside_Deep_7,0.1);
      float inside_Deep_9 = 0.14000 / inside_Deep_8;
      vec3 inside_Deep_10 = inside_Deep_5 * inside_Deep_9;
      vec3 inside_Deep = v_local_pos + inside_Deep_10;
      vec4 vec4_White = vec4(0.933,0.980,1.000, 1.0);
      float noise_Near_noise = ridgedNoise(inside_Near * 4.000 + vec3(0.0, 0.0, 0.0), 4.0);
      vec3 voronoi_Bubble_cells = voronoi3(inside_Middle * 20.000, 0.0, 1.000);
      float noise_Deep_noise = ridgedNoise(inside_Deep * 6.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Clouds = fractalNoise(inside_Deep * 3.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float float_Near_cracks_in0 = 0.700;
      float float_Near_cracks_in1 = 0.950;
      float float_Bubble_size_in1 = 0.160;
      float smoothstep_Near_cracks = smoothstep(float_Near_cracks_in0,float_Near_cracks_in1,noise_Near_noise);
      float float_Bubble_size_in0 = 0.080;
      float float_Deep_mask_in0 = 0.600;
      float float_Deep_mask_in1 = 0.900;
      float smoothstep_Bubble_size = smoothstep(float_Bubble_size_in0,float_Bubble_size_in1,voronoi_Bubble_cells.x);
      float smoothstep_Deep_mask = smoothstep(float_Deep_mask_in0,float_Deep_mask_in1,noise_Deep_noise);
      float gradient_Ice_color_1 = noise_Clouds - 0.32000;
      float gradient_Ice_color_2 = gradient_Ice_color_1 / 0.18000;
      float gradient_Ice_color_3 = clamp(gradient_Ice_color_2,0.0,1.0);
      vec4 gradient_Ice_color_4 = mix(vec4(0.012,0.102,0.18, 1.0),vec4(0.075,0.416,0.588, 1.0),gradient_Ice_color_3);
      float gradient_Ice_color_5 = noise_Clouds - 0.50000;
      float gradient_Ice_color_6 = gradient_Ice_color_5 / 0.22000;
      float gradient_Ice_color_7 = clamp(gradient_Ice_color_6,0.0,1.0);
      vec4 gradient_Ice_color = mix(gradient_Ice_color_4,vec4(0.561,0.847,0.933, 1.0),gradient_Ice_color_7);
      float float_Deep_cracks_inB = 0.500;
      float oneminus_Bubble = 1.0 - smoothstep_Bubble_size;
      float float_Inner_light_inB = 0.150;
      float mul_Deep_cracks = smoothstep_Deep_mask * float_Deep_cracks_inB;
      vec4 mul_Inner_light = gradient_Ice_color * float_Inner_light_inB;
      float float_Bubbles_inB = 0.600;
      float mul_Bubbles = oneminus_Bubble * float_Bubbles_inB;
      float max_Cracks = max(smoothstep_Near_cracks,mul_Deep_cracks);
      float max_White_parts = max(max_Cracks,mul_Bubbles);
      vec4 mix_Surface = mix(gradient_Ice_color,vec4_White,max_White_parts);
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = mix_Surface.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mul_Inner_light.xyz;
      frag_color = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}