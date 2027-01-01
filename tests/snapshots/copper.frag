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
      float noise_Stains_ny = fractalNoise(v_local_pos_ny * 5.000 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Stains_nx = fractalNoise(v_local_pos_nx * 5.000 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Stains = fractalNoise(v_local_pos * 5.000 + vec3(0.0, 0.0, 0.0), 5.0);
      float noise_Stains_nx_ny = fractalNoise(v_local_pos_nx_ny * 5.000 + vec3(0.0, 0.0, 0.0), 5.0);
      float float_Patina_mask_in0 = 0.530;
      float float_Patina_mask_in1 = 0.620;
      float smoothstep_Patina_mask_nx_ny = smoothstep(float_Patina_mask_in0,float_Patina_mask_in1,noise_Stains_nx_ny);
      float smoothstep_Patina_mask = smoothstep(float_Patina_mask_in0,float_Patina_mask_in1,noise_Stains);
      float smoothstep_Patina_mask_nx = smoothstep(float_Patina_mask_in0,float_Patina_mask_in1,noise_Stains_nx);
      float smoothstep_Patina_mask_ny = smoothstep(float_Patina_mask_in0,float_Patina_mask_in1,noise_Stains_ny);
      vec3 bump_Relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Relief_y = cross(normal, dFdx(v_pos));
      float bump_Relief_det = dot(dFdx(v_pos), bump_Relief_x);
      vec3 bump_Relief_slope = sign(bump_Relief_det) * ((smoothstep_Patina_mask_nx - smoothstep_Patina_mask) * bump_Relief_x + (smoothstep_Patina_mask_ny - smoothstep_Patina_mask) * bump_Relief_y);
      vec3 bump_Relief = normalize(abs(bump_Relief_det) * normal - 0.0060 * bump_Relief_slope);
      normal = normalize(bump_Relief.xyz);
      float noise_Tone = fractalNoise(v_local_pos * 9.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float gradient_Copper_1 = noise_Tone - 0.30000;
      float gradient_Copper_2 = gradient_Copper_1 / 0.40000;
      float gradient_Copper_3 = clamp(gradient_Copper_2,0.0,1.0);
      vec4 gradient_Copper = mix(vec4(0.71,0.396,0.247, 1.0),vec4(0.949,0.635,0.494, 1.0),gradient_Copper_3);
      float gradient_Patina_1 = noise_Tone - 0.30000;
      float gradient_Patina_2 = gradient_Patina_1 / 0.40000;
      float gradient_Patina_3 = clamp(gradient_Patina_2,0.0,1.0);
      vec4 gradient_Patina = mix(vec4(0.184,0.478,0.42, 1.0),vec4(0.486,0.769,0.671, 1.0),gradient_Patina_3);
      vec4 mix_Color = mix(gradient_Copper,gradient_Patina,smoothstep_Patina_mask);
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
      vec3 emission = vec3(0.0);
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}