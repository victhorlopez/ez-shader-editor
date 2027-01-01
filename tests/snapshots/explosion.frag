#extension GL_OES_standard_derivatives : enable
precision mediump float;
varying vec3 v_normal;
varying vec3 v_pos;
varying vec3 v_local_normal;
uniform float u_time;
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
      float number = 0.0;
      for (int z = -1; z <= 1; z++)
      for (int y = -1; y <= 1; y++)
      for (int x = -1; x <= 1; x++) {
            vec3 g = vec3(float(x), float(y), float(z));
            vec3 hash = voronoi3Hash(cell + g);
            float d = length(g + 0.5 + 0.5 * jitter * sin(time + 6.2831853 * hash) - f);
            if (d < nearest) {
                  second = nearest;
                  nearest = d;
                  number = fract(hash.x + hash.y + hash.z);
            } else {
                  second = min(second, d);
            }
      }
      return vec3(nearest, 0.5 * (second - nearest), number);
}
uniform samplerCube u_cube_default_texture;
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      float float_30 = 0.000;
      float float_B2 = 0.400;
      float mul_2 = u_time * float_B2;
      float float_B3 = 1.200;
      float mod_3 = mod(mul_2,float_B3);
      float float_B4 = 0.500;
      float pow_4 = pow(mod_3,float_B4);
      float remap_6_1 = pow_4 - 0.00000;
      float remap_6_2 = remap_6_1 * 0.60000;
      float remap_6 = remap_6_2 + 0.90000;
      float float_B8 = 3.000;
      float mul_8 = pow_4 * float_B8;
      float oneminus_20 = 1.0 - pow_4;
      float float_260 = 0.800;
      float float_261 = 1.000;
      float smoothstep_26 = smoothstep(float_260,float_261,pow_4);
      vec3 mul_7 = v_local_normal * remap_6;
      vec3 voronoi_9 = voronoi3(mul_7 * 1.000, mul_8, 1.000);
      float oneminus_10 = 1.0 - voronoi_9.x;
      float mul_21 = oneminus_20 * voronoi_9.x;
      float float_B11 = 0.000;
      float max_11 = max(oneminus_10,float_B11);
      float sub_22 = pow_4 - mul_21;
      float sub_27 = max_11 - smoothstep_26;
      float gradient_23_1 = sub_22 - 0.00000;
      float gradient_23_2 = gradient_23_1 / 0.26500;
      float gradient_23_3 = clamp(gradient_23_2,0.0,1.0);
      vec4 gradient_23_4 = mix(vec4(1,1,1, 1.0),vec4(1,0.741,0, 1.0),gradient_23_3);
      float gradient_23_5 = sub_22 - 0.26500;
      float gradient_23_6 = gradient_23_5 / 0.22500;
      float gradient_23_7 = clamp(gradient_23_6,0.0,1.0);
      vec4 gradient_23_8 = mix(gradient_23_4,vec4(1,0.188,0, 1.0),gradient_23_7);
      float gradient_23_9 = sub_22 - 0.49000;
      float gradient_23_10 = gradient_23_9 / 0.40000;
      float gradient_23_11 = clamp(gradient_23_10,0.0,1.0);
      vec4 gradient_23 = mix(gradient_23_8,vec4(0.188,0.188,0.188, 1.0),gradient_23_11);
      float float_B28 = 0.500;
      float add_28 = sub_27 + float_B28;
      vec4 remap_24_1 = gradient_23 - 0.50000;
      vec4 remap_24_2 = remap_24_1 * 5.00000;
      vec4 remap_24_3 = remap_24_2 + 0.00000;
      vec4 remap_24 = clamp(remap_24_3,0.00000,2.50000);
      vec4 add_25 = gradient_23 + remap_24;
       if (add_28 < u_alpha_threshold)
      {
           discard;
      }
      float specular_intensity = float_30;
      float gloss = 1.0;
      vec3 diffuse_color = add_25.xyz;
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