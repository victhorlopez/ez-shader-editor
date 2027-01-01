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
      float noise_Twist = fractalNoise(v_local_pos * 3.000 + vec3(0.0, 0.0, 0.0), 4.0);
      vec3 add_Twisted = v_local_pos + noise_Twist;
      float noise_Pattern = fractalNoise(add_Twisted * 2.500 + vec3(0.0, 0.0, 0.0), 4.0);
      float float_Centered_inB = 0.500;
      float sub_Centered = noise_Pattern - float_Centered_inB;
      float abs_Veins = abs(sub_Centered);
      float gradient_Stone_1 = abs_Veins - 0.00000;
      float gradient_Stone_2 = gradient_Stone_1 / 0.02000;
      float gradient_Stone_3 = clamp(gradient_Stone_2,0.0,1.0);
      vec4 gradient_Stone_4 = mix(vec4(0.294,0.31,0.345, 1.0),vec4(0.663,0.671,0.69, 1.0),gradient_Stone_3);
      float gradient_Stone_5 = abs_Veins - 0.02000;
      float gradient_Stone_6 = gradient_Stone_5 / 0.05000;
      float gradient_Stone_7 = clamp(gradient_Stone_6,0.0,1.0);
      vec4 gradient_Stone_8 = mix(gradient_Stone_4,vec4(0.894,0.886,0.867, 1.0),gradient_Stone_7);
      float gradient_Stone_9 = abs_Veins - 0.07000;
      float gradient_Stone_10 = gradient_Stone_9 / 0.13000;
      float gradient_Stone_11 = clamp(gradient_Stone_10,0.0,1.0);
      vec4 gradient_Stone = mix(gradient_Stone_8,vec4(0.957,0.949,0.933, 1.0),gradient_Stone_11);
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = gradient_Stone.xyz;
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