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
      float float_Stretch_inB = 70.000;
      float mul_Stretch = v_local_pos.y * float_Stretch_inB;
      float mul_Stretch_nx = v_local_pos_nx.y * float_Stretch_inB;
      float mul_Stretch_ny = v_local_pos_ny.y * float_Stretch_inB;
      float mul_Stretch_nx_ny = v_local_pos_nx_ny.y * float_Stretch_inB;
      vec3 vec3_Coordinates_nx_ny = vec3(v_local_pos_nx_ny.x,mul_Stretch_nx_ny,v_local_pos_nx_ny.z);
      vec3 vec3_Coordinates_nx = vec3(v_local_pos_nx.x,mul_Stretch_nx,v_local_pos_nx.z);
      vec3 vec3_Coordinates = vec3(v_local_pos.x,mul_Stretch,v_local_pos.z);
      vec3 vec3_Coordinates_ny = vec3(v_local_pos_ny.x,mul_Stretch_ny,v_local_pos_ny.z);
      float noise_Scratches_ny = fractalNoise(vec3_Coordinates_ny * 2.500 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Scratches_nx = fractalNoise(vec3_Coordinates_nx * 2.500 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Scratches = fractalNoise(vec3_Coordinates * 2.500 + vec3(0.0, 0.0, 0.0), 4.0);
      float noise_Scratches_nx_ny = fractalNoise(vec3_Coordinates_nx_ny * 2.500 + vec3(0.0, 0.0, 0.0), 4.0);
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((noise_Scratches_nx - noise_Scratches) * bump_Relief_x + (noise_Scratches_ny - noise_Scratches) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0020 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      float gradient_Color_1 = noise_Scratches - 0.30000;
      float gradient_Color_2 = gradient_Color_1 / 0.40000;
      float gradient_Color_3 = clamp(gradient_Color_2,0.0,1.0);
      vec4 gradient_Color = mix(vec4(0.604,0.616,0.639, 1.0),vec4(0.835,0.847,0.867, 1.0),gradient_Color_3);
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = gradient_Color.xyz;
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