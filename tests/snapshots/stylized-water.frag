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
      vec3 vec3_Wave_1 = vec3(5.000,15.000,1.700);
      vec3 vec3_Wave_2 = vec3(-13.000,20.000,2.100);
      vec3 vec3_Wave_3 = vec3(24.000,23.000,2.500);
      vec3 vec3_Wave_heights = vec3(0.300,0.200,0.110);
      float float_Slow_time_inB = 0.250;
      float mul_Slow_time = u_time * float_Slow_time_inB;
      float noise_Warp_nx_ny = fractalNoise(vec3(v_coord_nx_ny * 2.200, mul_Slow_time), 2.0);
      float noise_Warp = fractalNoise(vec3(v_coord * 2.200, mul_Slow_time), 2.0);
      float noise_Warp_nx = fractalNoise(vec3(v_coord_nx * 2.200, mul_Slow_time), 2.0);
      float noise_Warp_ny = fractalNoise(vec3(v_coord_ny * 2.200, mul_Slow_time), 2.0);
      float float_Warp_size_inB = 0.160;
      float mul_Warp_size_nx = noise_Warp_nx * float_Warp_size_inB;
      float mul_Warp_size_ny = noise_Warp_ny * float_Warp_size_inB;
      float mul_Warp_size_nx_ny = noise_Warp_nx_ny * float_Warp_size_inB;
      float mul_Warp_size = noise_Warp * float_Warp_size_inB;
      vec2 add_Warped_UV_ny = v_coord_ny + mul_Warp_size_ny;
      vec2 add_Warped_UV_nx = v_coord_nx + mul_Warp_size_nx;
      vec2 add_Warped_UV = v_coord + mul_Warp_size;
      vec2 add_Warped_UV_nx_ny = v_coord_nx_ny + mul_Warp_size_nx_ny;
      vec2 panner_Drift_1_ny = add_Warped_UV_ny;
      panner_Drift_1_ny.x += 0.025 * u_time;
      panner_Drift_1_ny.y += 0.040 * u_time;
      vec2 panner_Drift_1_nx = add_Warped_UV_nx;
      panner_Drift_1_nx.x += 0.025 * u_time;
      panner_Drift_1_nx.y += 0.040 * u_time;
      vec2 panner_Drift_1 = add_Warped_UV;
      panner_Drift_1.x += 0.025 * u_time;
      panner_Drift_1.y += 0.040 * u_time;
      vec2 panner_Drift_1_nx_ny = add_Warped_UV_nx_ny;
      panner_Drift_1_nx_ny.x += 0.025 * u_time;
      panner_Drift_1_nx_ny.y += 0.040 * u_time;
      vec2 panner_Drift_2_nx_ny = add_Warped_UV_nx_ny;
      panner_Drift_2_nx_ny.x += -0.035 * u_time;
      panner_Drift_2_nx_ny.y += 0.018 * u_time;
      vec2 panner_Drift_2 = add_Warped_UV;
      panner_Drift_2.x += -0.035 * u_time;
      panner_Drift_2.y += 0.018 * u_time;
      vec2 panner_Drift_2_nx = add_Warped_UV_nx;
      panner_Drift_2_nx.x += -0.035 * u_time;
      panner_Drift_2_nx.y += 0.018 * u_time;
      vec2 panner_Drift_2_ny = add_Warped_UV_ny;
      panner_Drift_2_ny.x += -0.035 * u_time;
      panner_Drift_2_ny.y += 0.018 * u_time;
      vec3 vec3_Place_and_time_ny = vec3(add_Warped_UV_ny.x,add_Warped_UV_ny.y,u_time);
      vec3 vec3_Place_and_time_nx_ny = vec3(add_Warped_UV_nx_ny.x,add_Warped_UV_nx_ny.y,u_time);
      vec3 vec3_Place_and_time = vec3(add_Warped_UV.x,add_Warped_UV.y,u_time);
      vec3 vec3_Place_and_time_nx = vec3(add_Warped_UV_nx.x,add_Warped_UV_nx.y,u_time);
      float noise_Ripples_1_nx = fractalNoise(vec3(panner_Drift_1_nx * 11.000, u_time), 2.0);
      float noise_Ripples_1 = fractalNoise(vec3(panner_Drift_1 * 11.000, u_time), 2.0);
      float noise_Ripples_1_nx_ny = fractalNoise(vec3(panner_Drift_1_nx_ny * 11.000, u_time), 2.0);
      float noise_Ripples_1_ny = fractalNoise(vec3(panner_Drift_1_ny * 11.000, u_time), 2.0);
      float noise_Ripples_2_ny = fractalNoise(vec3(panner_Drift_2_ny * 24.000, u_time), 2.0);
      float noise_Ripples_2_nx_ny = fractalNoise(vec3(panner_Drift_2_nx_ny * 24.000, u_time), 2.0);
      float noise_Ripples_2 = fractalNoise(vec3(panner_Drift_2 * 24.000, u_time), 2.0);
      float noise_Ripples_2_nx = fractalNoise(vec3(panner_Drift_2_nx * 24.000, u_time), 2.0);
      float dot_Wave_1_phase_ny = dot(vec3_Place_and_time_ny,vec3_Wave_1);
      float dot_Wave_1_phase = dot(vec3_Place_and_time,vec3_Wave_1);
      float dot_Wave_1_phase_nx = dot(vec3_Place_and_time_nx,vec3_Wave_1);
      float dot_Wave_1_phase_nx_ny = dot(vec3_Place_and_time_nx_ny,vec3_Wave_1);
      float dot_Wave_2_phase_ny = dot(vec3_Place_and_time_ny,vec3_Wave_2);
      float dot_Wave_2_phase = dot(vec3_Place_and_time,vec3_Wave_2);
      float dot_Wave_2_phase_nx = dot(vec3_Place_and_time_nx,vec3_Wave_2);
      float dot_Wave_2_phase_nx_ny = dot(vec3_Place_and_time_nx_ny,vec3_Wave_2);
      float float_Small_ripples_inB = 0.350;
      float dot_Wave_3_phase_ny = dot(vec3_Place_and_time_ny,vec3_Wave_3);
      float dot_Wave_3_phase = dot(vec3_Place_and_time,vec3_Wave_3);
      float dot_Wave_3_phase_nx = dot(vec3_Place_and_time_nx,vec3_Wave_3);
      float dot_Wave_3_phase_nx_ny = dot(vec3_Place_and_time_nx_ny,vec3_Wave_3);
      float mul_Small_ripples_nx = noise_Ripples_2_nx * float_Small_ripples_inB;
      float mul_Small_ripples = noise_Ripples_2 * float_Small_ripples_inB;
      float mul_Small_ripples_nx_ny = noise_Ripples_2_nx_ny * float_Small_ripples_inB;
      float mul_Small_ripples_ny = noise_Ripples_2_ny * float_Small_ripples_inB;
      vec3 vec3_Phases_nx_ny = vec3(dot_Wave_1_phase_nx_ny,dot_Wave_2_phase_nx_ny,dot_Wave_3_phase_nx_ny);
      vec3 vec3_Phases_ny = vec3(dot_Wave_1_phase_ny,dot_Wave_2_phase_ny,dot_Wave_3_phase_ny);
      vec3 vec3_Phases = vec3(dot_Wave_1_phase,dot_Wave_2_phase,dot_Wave_3_phase);
      vec3 vec3_Phases_nx = vec3(dot_Wave_1_phase_nx,dot_Wave_2_phase_nx,dot_Wave_3_phase_nx);
      float add_Ripples_ny = noise_Ripples_1_ny + mul_Small_ripples_ny;
      float add_Ripples_nx_ny = noise_Ripples_1_nx_ny + mul_Small_ripples_nx_ny;
      float add_Ripples = noise_Ripples_1 + mul_Small_ripples;
      float add_Ripples_nx = noise_Ripples_1_nx + mul_Small_ripples_nx;
      vec3 sin_Sines_nx = sin(vec3_Phases_nx);
      vec3 sin_Sines = sin(vec3_Phases);
      vec3 sin_Sines_nx_ny = sin(vec3_Phases_nx_ny);
      vec3 sin_Sines_ny = sin(vec3_Phases_ny);
      vec3 bump_Ripple_normal_x = cross(dFdy(v_pos), normal);
      vec3 bump_Ripple_normal_y = cross(normal, dFdx(v_pos));
      float bump_Ripple_normal_det = dot(dFdx(v_pos), bump_Ripple_normal_x);
      vec3 bump_Ripple_normal_slope = sign(bump_Ripple_normal_det) * ((add_Ripples_nx - add_Ripples) * bump_Ripple_normal_x + (add_Ripples_ny - add_Ripples) * bump_Ripple_normal_y);
      vec3 bump_Ripple_normal = normalize(abs(bump_Ripple_normal_det) * normal - 0.0280 * bump_Ripple_normal_slope);
      vec3 exp2_Sharp_crests = exp2(sin_Sines);
      vec3 exp2_Sharp_crests_nx = exp2(sin_Sines_nx);
      vec3 exp2_Sharp_crests_ny = exp2(sin_Sines_ny);
      vec3 exp2_Sharp_crests_nx_ny = exp2(sin_Sines_nx_ny);
      float dot_Swell_nx = dot(exp2_Sharp_crests_nx,vec3_Wave_heights);
      float dot_Swell = dot(exp2_Sharp_crests,vec3_Wave_heights);
      float dot_Swell_nx_ny = dot(exp2_Sharp_crests_nx_ny,vec3_Wave_heights);
      float dot_Swell_ny = dot(exp2_Sharp_crests_ny,vec3_Wave_heights);
      float float_Centered_swell_inB = 0.700;
      float sub_Centered_swell_nx = dot_Swell_nx - float_Centered_swell_inB;
      float sub_Centered_swell = dot_Swell - float_Centered_swell_inB;
      float sub_Centered_swell_nx_ny = dot_Swell_nx_ny - float_Centered_swell_inB;
      float sub_Centered_swell_ny = dot_Swell_ny - float_Centered_swell_inB;
      vec3 bump_Wave_normal_x = cross(dFdy(v_pos), normal);
      vec3 bump_Wave_normal_y = cross(normal, dFdx(v_pos));
      float bump_Wave_normal_det = dot(dFdx(v_pos), bump_Wave_normal_x);
      vec3 bump_Wave_normal_slope = sign(bump_Wave_normal_det) * ((sub_Centered_swell_nx - sub_Centered_swell) * bump_Wave_normal_x + (sub_Centered_swell_ny - sub_Centered_swell) * bump_Wave_normal_y);
      vec3 bump_Wave_normal = normalize(abs(bump_Wave_normal_det) * normal - 0.0450 * bump_Wave_normal_slope);
      vec3 pixel_normal_ws = normal;
      float normalblend_Water_normal_1 = dot(bump_Wave_normal,pixel_normal_ws);
      float normalblend_Water_normal_2 = max(normalblend_Water_normal_1,0.05);
      vec3 normalblend_Water_normal_3 = bump_Wave_normal / normalblend_Water_normal_2;
      float normalblend_Water_normal_4 = dot(bump_Ripple_normal,pixel_normal_ws);
      float normalblend_Water_normal_5 = max(normalblend_Water_normal_4,0.05);
      vec3 normalblend_Water_normal_6 = bump_Ripple_normal / normalblend_Water_normal_5;
      vec3 normalblend_Water_normal_7 = normalblend_Water_normal_3 + normalblend_Water_normal_6;
      vec3 normalblend_Water_normal_8 = normalblend_Water_normal_7 - pixel_normal_ws;
      vec3 normalblend_Water_normal = normalize(normalblend_Water_normal_8);
      normal = normalize(normalblend_Water_normal.xyz);
      float scene_depth_Water_depth = 1000.0;
      vec3 vec3_Absorption = vec3(-3.200,-0.680,-0.140);
      vec4 vec4_Foam_color = vec4(0.902,0.933,0.933, 1.0);
      float float_Water_index = 1.333;
      float float_Murk_inB = -0.900;
      float mul_Murk = scene_depth_Water_depth * float_Murk_inB;
      float float_Light_fade_in0 = 0.020;
      float float_Light_fade_in1 = 0.300;
      float smoothstep_Light_fade = smoothstep(float_Light_fade_in0,float_Light_fade_in1,scene_depth_Water_depth);
      float remap_Shore_1 = scene_depth_Water_depth - 0.00000;
      float remap_Shore_2 = remap_Shore_1 * -5.75000;
      float remap_Shore_3 = remap_Shore_2 + 0.62000;
      float remap_Shore = clamp(remap_Shore_3,-0.30000,0.62000);
      vec3 mul_Absorbed = vec3_Absorption * scene_depth_Water_depth;
      vec3 normalize_View_direction = normalize(view_dir);
      vec3 vec3_Foam_rgb = vec4_Foam_color.xyz;
      float exp2_Clearness = exp2(mul_Murk);
      vec3 exp2_Water_tint = exp2(mul_Absorbed);
      vec3 mul_To_the_bottom = normalize_View_direction * scene_depth_Water_depth;
      vec3 add_Bottom = v_pos + mul_To_the_bottom;
      vec2 vec2_Bottom_place = vec2(add_Bottom.x,add_Bottom.z);
      vec3 voronoi_Foam_cells = voronoi(panner_Drift_1 * 38.000, u_time, 1.000);
      float noise_Foam_patches = fractalNoise(vec3(panner_Drift_2 * 13.000, mul_Slow_time), 4.0);
      float noise_Light_warp = fractalNoise(vec3(vec2_Bottom_place * 3.000, u_time), 2.0);
      float mul_Lace = voronoi_Foam_cells.x * noise_Foam_patches;
      float float_Light_warp_size_inB = 0.220;
      float mul_Light_warp_size = noise_Light_warp * float_Light_warp_size_inB;
      float remap_Light_patches_1 = noise_Light_warp - 0.30000;
      float remap_Light_patches_2 = remap_Light_patches_1 * 60.00000;
      float remap_Light_patches_3 = remap_Light_patches_2 + 6.00000;
      float remap_Light_patches = clamp(remap_Light_patches_3,6.00000,30.00000);
      float add_Foam_amount = mul_Lace + remap_Shore;
      vec2 add_Warped_bottom = vec2_Bottom_place + mul_Light_warp_size;
      float float_Foam_mask_in0 = 0.580;
      float float_Foam_mask_in1 = 0.850;
      float smoothstep_Foam_mask = smoothstep(float_Foam_mask_in0,float_Foam_mask_in1,add_Foam_amount);
      vec3 voronoi_Light_cells_1 = voronoi(add_Warped_bottom * 5.200, u_time, 1.000);
      vec3 voronoi_Light_cells_2 = voronoi(add_Warped_bottom * 7.300, u_time, 1.000);
      float min_Focused_light = min(voronoi_Light_cells_1.x,voronoi_Light_cells_2.x);
      float float_Thin_light_inB = 5.000;
      float pow_Thin_light = pow(min_Focused_light,float_Thin_light_inB);
      float mul_Fading_light = pow_Thin_light * smoothstep_Light_fade;
      float mul_Caustics = mul_Fading_light * exp2_Clearness;
      float mul_Strong_caustics = mul_Caustics * remap_Light_patches;
      float float_Weaker_caustics_inB = 0.450;
      float float_Rolloff_inB = 1.000;
      float mul_Weaker_caustics = mul_Strong_caustics * float_Weaker_caustics_inB;
      float add_Rolloff = mul_Weaker_caustics + float_Rolloff_inB;
      float div_Soft_caustics = mul_Strong_caustics / add_Rolloff;
      float float_Light_inB = 0.780;
      float add_Light = div_Soft_caustics + float_Light_inB;
      vec3 mul_Lit_water = exp2_Water_tint * add_Light;
      vec3 mix_Color = mix(mul_Lit_water,vec3_Foam_rgb,smoothstep_Foam_mask);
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
      vec3 refraction_vec = refract(view_dir,normal, 1.0 / float_Water_index);
      vec3 refraction_color = textureCube(u_cube_default_texture, refraction_vec).xyz;
      vec3 emission = vec3(0.0);
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}