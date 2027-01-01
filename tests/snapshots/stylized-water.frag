#extension GL_OES_standard_derivatives : enable
precision mediump float;
varying vec2 v_coord;
varying vec3 v_normal;
varying vec3 v_pos;
uniform float u_time;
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
vec3 voronoiHash(vec2 cell) {
      vec3 p = fract(cell.xyx * vec3(0.1031, 0.1030, 0.0973));
      p += dot(p, p.yzx + 33.33);
      return fract((p.xxy + p.yzz) * p.zyx);
}
vec2 voronoiPoint(vec2 cell, float time, float jitter) {
      return 0.5 + 0.5 * jitter * sin(time + 6.2831853 * voronoiHash(cell).xy);
}
vec3 voronoi(vec2 p, float time, float jitter) {
      vec2 cell = floor(p);
      vec2 f = fract(p);
      vec2 nearest = vec2(8.0);
      vec2 nearest_cell = vec2(0.0);
      for (int y = -1; y <= 1; y++)
      for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 r = g + voronoiPoint(cell + g, time, jitter) - f;
            if (dot(r, r) < dot(nearest, nearest)) {
                  nearest = r;
                  nearest_cell = g;
            }
      }
      // https://iquilezles.org/articles/voronoilines/
      float edge = 8.0;
      for (int y = -2; y <= 2; y++)
      for (int x = -2; x <= 2; x++) {
            vec2 g = nearest_cell + vec2(float(x), float(y));
            vec2 r = g + voronoiPoint(cell + g, time, jitter) - f;
            vec2 side = r - nearest;
            if (dot(side, side) > 0.00001)
                  edge = min(edge, dot(0.5 * (nearest + r), normalize(side)));
      }
      return vec3(length(nearest), edge, voronoiHash(cell + nearest_cell).z);
}
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec2 v_coord_ny = v_coord + dFdy(v_coord);
      vec2 v_coord_nx = v_coord + dFdx(v_coord);
      vec2 v_coord_nx_ny = v_coord_ny + dFdx(v_coord_ny);
      float float_B8 = 0.600;
      float mul_8 = u_time * float_B8;
      float noise_Small_ripples_nx = fractalNoise(vec3(v_coord_nx * 12.000, mul_8), 2.0);
      float noise_Small_ripples_ny = fractalNoise(vec3(v_coord_ny * 12.000, mul_8), 2.0);
      float noise_Small_ripples = fractalNoise(vec3(v_coord * 12.000, mul_8), 2.0);
      float noise_Small_ripples_nx_ny = fractalNoise(vec3(v_coord_nx_ny * 12.000, mul_8), 2.0);
      vec3 bump_32_x = cross(dFdy(v_pos), normal);
      vec3 bump_32_y = cross(normal, dFdx(v_pos));
      float bump_32_det = dot(dFdx(v_pos), bump_32_x);
      vec3 bump_32_slope = sign(bump_32_det) * ((noise_Small_ripples_nx - noise_Small_ripples) * bump_32_x + (noise_Small_ripples_ny - noise_Small_ripples) * bump_32_y);
      vec3 bump_32 = normalize(abs(bump_32_det) * normal - 0.0300 * bump_32_slope);
      normal = normalize(bump_32.xyz);
      float scene_depth_16 = 1000.0;
      float float_Border_foam = 1.000;
      vec4 vec4_Deep_color = vec4(0.016,0.345,0.561, 1.0);
      vec4 vec4_Shallow_color = vec4(0.769,0.957,0.984, 1.0);
      vec4 vec4_Foam_color = vec4(0.957,1.000,1.000, 1.0);
      float float_Gloss = 120.000;
      float float_Refraction_index = 1.330;
      float float_B21 = -1.800;
      float mul_21 = scene_depth_16 * float_B21;
      float noise_Waves = fractalNoise(vec3(v_coord * 7.000, mul_8), 2.0);
      float float_B11 = 0.130;
      float exp2_Clear_water = exp2(mul_21);
      float mul_11 = noise_Waves * float_B11;
      float float_B17 = 0.160;
      float mul_17 = noise_Waves * float_B17;
      vec4 mix_25 = mix(vec4_Deep_color,vec4_Shallow_color,exp2_Clear_water);
      vec2 add_12 = v_coord + mul_11;
      float float_Border_mask_in0 = 0.000;
      float smoothstep_Border_mask = smoothstep(float_Border_mask_in0,mul_17,scene_depth_16);
      vec3 voronoi_13 = voronoi(add_12 * 9.000, mul_8, 1.000);
      float float_140 = 0.660;
      float float_141 = 1.200;
      float smoothstep_14 = smoothstep(float_140,float_141,voronoi_13.x);
      float float_B15 = 0.600;
      float mul_15 = smoothstep_14 * float_B15;
      float mix_Foam = mix(float_Border_foam,mul_15,smoothstep_Border_mask);
      vec4 mix_27 = mix(mix_25,vec4_Foam_color,mix_Foam);
      float specular_intensity = 1.0;
      float gloss = float_Gloss;
      vec3 diffuse_color = mix_27.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_vec = refract(view_dir,normal, 1.0 / float_Refraction_index);
      vec3 refraction_color = textureCube(u_cube_default_texture, refraction_vec).xyz;
      vec3 emission = vec3(0.0);
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}