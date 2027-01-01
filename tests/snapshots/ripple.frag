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
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec2 v_coord_ny = v_coord + dFdy(v_coord);
      vec2 v_coord_nx = v_coord + dFdx(v_coord);
      vec2 v_coord_nx_ny = v_coord_ny + dFdx(v_coord_ny);
      float noise_9 = fractalNoise(vec3(v_coord * 20.000, 0.0), 4.0);
      float noise_9_nx = fractalNoise(vec3(v_coord_nx * 20.000, 0.0), 4.0);
      float noise_9_ny = fractalNoise(vec3(v_coord_ny * 20.000, 0.0), 4.0);
      float noise_9_nx_ny = fractalNoise(vec3(v_coord_nx_ny * 20.000, 0.0), 4.0);
      float float_B2 = 0.500;
      vec2 sub_2 = v_coord - float_B2;
      vec2 sub_2_nx_ny = v_coord_nx_ny - float_B2;
      vec2 sub_2_nx = v_coord_nx - float_B2;
      vec2 sub_2_ny = v_coord_ny - float_B2;
      float length_3 = length(sub_2);
      float length_3_nx_ny = length(sub_2_nx_ny);
      float length_3_ny = length(sub_2_ny);
      float float_B4 = 50.000;
      float length_3_nx = length(sub_2_nx);
      float mul_4_ny = length_3_ny * float_B4;
      float mul_4_nx = length_3_nx * float_B4;
      float mul_4 = length_3 * float_B4;
      float mul_4_nx_ny = length_3_nx_ny * float_B4;
      float add_6_nx_ny = mul_4_nx_ny + u_time;
      float add_6 = mul_4 + u_time;
      float add_6_nx = mul_4_nx + u_time;
      float add_6_ny = mul_4_ny + u_time;
      float sin_7_ny = sin(add_6_ny);
      float sin_7_nx_ny = sin(add_6_nx_ny);
      float sin_7_nx = sin(add_6_nx);
      float sin_7 = sin(add_6);
      float add_10 = sin_7 + noise_9;
      float add_10_nx_ny = sin_7_nx_ny + noise_9_nx_ny;
      float add_10_nx = sin_7_nx + noise_9_nx;
      float add_10_ny = sin_7_ny + noise_9_ny;
      vec3 bump_11_x = cross(dFdy(v_pos), normal);
      vec3 bump_11_y = cross(normal, dFdx(v_pos));
      float bump_11_det = dot(dFdx(v_pos), bump_11_x);
      vec3 bump_11_slope = sign(bump_11_det) * ((add_10_nx - add_10) * bump_11_x + (add_10_ny - add_10) * bump_11_y);
      vec3 bump_11 = normalize(abs(bump_11_det) * normal - 0.0300 * bump_11_slope);
      normal = normalize(bump_11.xyz);
      vec4 vec4_12 = vec4(1.000,1.000,1.000, 1.0);
      float float_16 = 0.000;
      float specular_intensity = float_16;
      float gloss = 1.0;
      vec3 diffuse_color = vec4_12.xyz;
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