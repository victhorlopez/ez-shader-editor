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
      float float_20 = 0.000;
      float float_22 = 0.000;
      vec4 vec4_40 = vec4(1.000,1.000,1.000, 1.0);
      vec4 vec4_41 = vec4(1.000,0.741,0.000, 1.0);
      vec4 vec4_44 = vec4(1.000,0.188,0.000, 1.0);
      vec4 vec4_47 = vec4(0.188,0.188,0.188, 1.0);
      float float_59 = 0.000;
      float float_B2 = 0.400;
      float mul_2 = u_time * float_B2;
      float float_B3 = 1.200;
      float mod_3 = mod(mul_2,float_B3);
      float float_B7 = 6.283;
      float mul_7 = v_coord.x * float_B7;
      float float_B8 = 3.142;
      float float_B4 = 0.500;
      float mul_8 = v_coord.y * float_B8;
      float pow_4 = pow(mod_3,float_B4);
      float cos_10 = cos(mul_7);
      float sin_14 = sin(mul_7);
      float sin_9 = sin(mul_8);
      float cos_12 = cos(mul_8);
      float float_B17 = 0.800;
      float mul_17 = pow_4 * float_B17;
      float float_B21 = 4.000;
      float mul_21 = pow_4 * float_B21;
      float float_A37 = 1.000;
      float sub_37 = float_A37 - pow_4;
      float float_541 = 1.000;
      float float_540 = 0.800;
      float smoothstep_54 = smoothstep(float_540,float_541,pow_4);
      float mul_11 = cos_10 * sin_9;
      float float_B13 = -1.000;
      float mul_15 = sin_14 * sin_9;
      float mul_13 = cos_12 * float_B13;
      float float_B18 = 0.500;
      float add_18 = mul_17 + float_B18;
      vec3 vec3_23 = vec3(float_20,mul_21,float_22);
      vec3 vec3_16 = vec3(mul_11,mul_13,mul_15);
      vec3 mul_19 = vec3_16 * add_18;
      vec3 add_24 = mul_19 + vec3_23;
      float float_A26 = 1.000;
      vec3 voronoi_25 = voronoi3(add_24 * 1.000, 0.0, 1.000);
      float sub_26 = float_A26 - voronoi_25.x;
      float mul_38 = sub_37 * voronoi_25.x;
      float float_B27 = 0.000;
      float max_27 = max(sub_26,float_B27);
      float sub_39 = pow_4 - mul_38;
      float float_421 = 0.265;
      float sub_55 = max_27 - smoothstep_54;
      float float_420 = 0.000;
      float smoothstep_42 = smoothstep(float_420,float_421,sub_39);
      float float_451 = 0.490;
      float float_450 = 0.265;
      float smoothstep_45 = smoothstep(float_450,float_451,sub_39);
      float float_481 = 0.890;
      float float_480 = 0.490;
      float smoothstep_48 = smoothstep(float_480,float_481,sub_39);
      float float_B56 = 0.500;
      float add_56 = sub_55 + float_B56;
      vec4 mix_43 = mix(vec4_40,vec4_41,smoothstep_42);
      vec4 mix_46 = mix(mix_43,vec4_44,smoothstep_45);
      vec4 mix_49 = mix(mix_46,vec4_47,smoothstep_48);
      float float_B50 = 0.500;
      vec4 sub_50 = mix_49 - float_B50;
      float float_B51 = 0.000;
      vec4 max_51 = max(sub_50,vec4(float_B51));
      float float_B52 = 5.000;
      vec4 mul_52 = max_51 * float_B52;
      vec4 add_53 = mix_49 + mul_52;
       if (add_56 < u_alpha_threshold)
      {
           discard;
      }
      float specular_intensity = float_59;
      float gloss = 1.0;
      vec3 diffuse_color = add_53.xyz;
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