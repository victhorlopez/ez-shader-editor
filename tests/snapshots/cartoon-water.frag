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
uniform vec4 vec4_Foam_color;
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
uniform float float_Speed;
uniform float float_Glow;
uniform vec4 vec4_Water_color;
uniform samplerCube u_cube_default_texture;
uniform float float_Size;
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
uniform vec4 vec4_Deep_color;
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      vec3 mul_Sized_position_nx = v_local_pos_nx * float_Size;
      vec3 mul_Sized_position_nx_ny = v_local_pos_nx_ny * float_Size;
      vec3 mul_Sized_position = v_local_pos * float_Size;
      vec3 mul_Sized_position_ny = v_local_pos_ny * float_Size;
      float mul_Flow_time = u_time * float_Speed;
      float noise_Warp_nx_ny = fractalNoise(mul_Sized_position_nx_ny * 0.700 + vec3(0.0, 0.0, mul_Flow_time), 2.0);
      float noise_Warp = fractalNoise(mul_Sized_position * 0.700 + vec3(0.0, 0.0, mul_Flow_time), 2.0);
      float noise_Warp_nx = fractalNoise(mul_Sized_position_nx * 0.700 + vec3(0.0, 0.0, mul_Flow_time), 2.0);
      float noise_Warp_ny = fractalNoise(mul_Sized_position_ny * 0.700 + vec3(0.0, 0.0, mul_Flow_time), 2.0);
      vec3 add_Warped_position_ny = mul_Sized_position_ny + noise_Warp_ny;
      vec3 add_Warped_position_nx = mul_Sized_position_nx + noise_Warp_nx;
      vec3 add_Warped_position = mul_Sized_position + noise_Warp;
      vec3 add_Warped_position_nx_ny = mul_Sized_position_nx_ny + noise_Warp_nx_ny;
      vec3 voronoi_Ripples_nx_ny = voronoi3(add_Warped_position_nx_ny * 1.000, mul_Flow_time, 1.000);
      vec3 voronoi_Ripples = voronoi3(add_Warped_position * 1.000, mul_Flow_time, 1.000);
      vec3 voronoi_Ripples_nx = voronoi3(add_Warped_position_nx * 1.000, mul_Flow_time, 1.000);
      vec3 voronoi_Ripples_ny = voronoi3(add_Warped_position_ny * 1.000, mul_Flow_time, 1.000);
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((voronoi_Ripples_nx.x - voronoi_Ripples.x) * bump_Relief_x + (voronoi_Ripples_ny.x - voronoi_Ripples.x) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0300 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      float float_Shallow_in0 = 0.150;
      float float_Shallow_in1 = 0.650;
      float smoothstep_Shallow = smoothstep(float_Shallow_in0,float_Shallow_in1,voronoi_Ripples.x);
      float float_Foam_lines_in1 = 0.035;
      float float_Foam_lines_in0 = 0.012;
      float smoothstep_Foam_lines = smoothstep(float_Foam_lines_in0,float_Foam_lines_in1,voronoi_Ripples.y);
      vec4 mix_Water_tone = mix(vec4_Deep_color,vec4_Water_color,smoothstep_Shallow);
      float oneminus_Foam = 1.0 - smoothstep_Foam_lines;
      vec4 mix_Color = mix(mix_Water_tone,vec4_Foam_color,oneminus_Foam);
      vec4 mul_Light = mix_Color * float_Glow;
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
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mul_Light.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}