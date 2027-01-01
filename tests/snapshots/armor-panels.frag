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
uniform vec4 vec4_Paint_color;
uniform float float_Panel_size;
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
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      vec3 mul_Sized_position_nx_ny = v_local_pos_nx_ny * float_Panel_size;
      vec3 mul_Sized_position_nx = v_local_pos_nx * float_Panel_size;
      vec3 mul_Sized_position = v_local_pos * float_Panel_size;
      vec3 mul_Sized_position_ny = v_local_pos_ny * float_Panel_size;
      float float_Panel_lines_in1 = 0.040;
      vec3 voronoi_Panels_ny = voronoi3(mul_Sized_position_ny * 1.000, 0.0, 0.700);
      vec3 voronoi_Panels = voronoi3(mul_Sized_position * 1.000, 0.0, 0.700);
      float float_Panel_lines_in0 = 0.010;
      vec3 voronoi_Panels_nx = voronoi3(mul_Sized_position_nx * 1.000, 0.0, 0.700);
      vec3 voronoi_Panels_nx_ny = voronoi3(mul_Sized_position_nx_ny * 1.000, 0.0, 0.700);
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
      normal = normalize(bump_Relief.xyz);
      float remap_Panel_tone_1 = voronoi_Panels.z - 0.00000;
      float remap_Panel_tone_2 = remap_Panel_tone_1 * 1.70000;
      float remap_Panel_tone = remap_Panel_tone_2 + 0.30000;
      vec4 mul_Panel_color = vec4_Paint_color * remap_Panel_tone;
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = mul_Panel_color.xyz;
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