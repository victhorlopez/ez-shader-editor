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
float ridgedNoise(vec3 p, float octaves) {
      float sum = 0.0;
      float total = 0.0;
      float amplitude = 1.0;
      for (int i = 0; i < 6; i++) {
            if (float(i) >= octaves) break;
            sum += amplitude * pow(1.0 - min(abs(gradientNoise(p)) * 2.5, 1.0), 2.0);
            total += amplitude;
            amplitude *= 0.5;
            p = p * 2.0 + 17.3;
      }
      return sum / total;
}
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      float float_Saturation = 0.950;
      float float_Lightness = 0.500;
      float noise_Bend = fractalNoise(v_local_pos * 7.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float noise_Clouds = fractalNoise(v_local_pos * 3.000 + vec3(0.0, 0.0, 0.0), 3.0);
      float float_Near_depth_inB = 0.050;
      float float_Deep_depth_inB = 0.160;
      vec3 mul_Near_depth = view_dir * float_Near_depth_inB;
      vec3 mul_Deep_depth = view_dir * float_Deep_depth_inB;
      float float_Bend_size_inB = 0.160;
      float float_Color_drift_inB = 0.500;
      float mul_Bend_size = noise_Bend * float_Bend_size_inB;
      float float_Where_there_is_fire_in0 = 0.280;
      float mul_Color_drift = noise_Bend * float_Color_drift_inB;
      float float_Where_there_is_fire_in1 = 0.550;
      float smoothstep_Where_there_is_fire = smoothstep(float_Where_there_is_fire_in0,float_Where_there_is_fire_in1,noise_Clouds);
      float gradient_Stone_1 = noise_Clouds - 0.30000;
      float gradient_Stone_2 = gradient_Stone_1 / 0.25000;
      float gradient_Stone_3 = clamp(gradient_Stone_2,0.0,1.0);
      vec4 gradient_Stone_4 = mix(vec4(0.024,0.027,0.051, 1.0),vec4(0.055,0.09,0.188, 1.0),gradient_Stone_3);
      float gradient_Stone_5 = noise_Clouds - 0.55000;
      float gradient_Stone_6 = gradient_Stone_5 / 0.20000;
      float gradient_Stone_7 = clamp(gradient_Stone_6,0.0,1.0);
      vec4 gradient_Stone = mix(gradient_Stone_4,vec4(0.102,0.165,0.29, 1.0),gradient_Stone_7);
      vec3 add_Bent_position = v_local_pos + mul_Bend_size;
      vec3 add_Near_position = add_Bent_position + mul_Near_depth;
      vec3 add_Deep_position = add_Bent_position + mul_Deep_depth;
      float noise_Fine = ridgedNoise(add_Near_position * 22.000 + vec3(0.0, 0.0, 0.0), 3.0);
      vec3 voronoi_Near_flecks = voronoi3(add_Near_position * 8.000, 0.0, 1.000);
      vec3 voronoi_Deep_flecks = voronoi3(add_Deep_position * 17.000, 0.0, 1.000);
      float float_Near_border_in0 = 0.000;
      float remap_Stripes_1 = noise_Fine - 0.20000;
      float remap_Stripes_2 = remap_Stripes_1 * 2.08333;
      float remap_Stripes_3 = remap_Stripes_2 + 0.25000;
      float remap_Stripes = clamp(remap_Stripes_3,0.25000,1.50000);
      float float_Near_border_in1 = 0.120;
      float smoothstep_Near_border = smoothstep(float_Near_border_in0,float_Near_border_in1,voronoi_Near_flecks.y);
      float random_Near_x_1 = voronoi_Near_flecks.z + 53.11000;
      float random_Near_x_2 = random_Near_x_1 * 0.1031;
      float random_Near_x_3 = fract(random_Near_x_2);
      float random_Near_x_4 = random_Near_x_3 + 33.33;
      float random_Near_x_5 = random_Near_x_3 * random_Near_x_4;
      float random_Near_x_6 = random_Near_x_5 + random_Near_x_5;
      float random_Near_x_7 = random_Near_x_5 * random_Near_x_6;
      float random_Near_x = fract(random_Near_x_7);
      float random_Near_y_1 = voronoi_Near_flecks.z + 70.48000;
      float random_Near_y_2 = random_Near_y_1 * 0.1031;
      float random_Near_y_3 = fract(random_Near_y_2);
      float random_Near_y_4 = random_Near_y_3 + 33.33;
      float random_Near_y_5 = random_Near_y_3 * random_Near_y_4;
      float random_Near_y_6 = random_Near_y_5 + random_Near_y_5;
      float random_Near_y_7 = random_Near_y_5 * random_Near_y_6;
      float random_Near_y = fract(random_Near_y_7);
      float float_Deep_border_in0 = 0.000;
      float random_Near_z_1 = voronoi_Near_flecks.z + 87.85000;
      float random_Near_z_2 = random_Near_z_1 * 0.1031;
      float random_Near_z_3 = fract(random_Near_z_2);
      float random_Near_z_4 = random_Near_z_3 + 33.33;
      float random_Near_z_5 = random_Near_z_3 * random_Near_z_4;
      float random_Near_z_6 = random_Near_z_5 + random_Near_z_5;
      float random_Near_z_7 = random_Near_z_5 * random_Near_z_6;
      float random_Near_z = fract(random_Near_z_7);
      float float_Deep_border_in1 = 0.120;
      float smoothstep_Deep_border = smoothstep(float_Deep_border_in0,float_Deep_border_in1,voronoi_Deep_flecks.y);
      float random_Deep_x_1 = voronoi_Deep_flecks.z + 296.29000;
      float random_Deep_x_2 = random_Deep_x_1 * 0.1031;
      float random_Deep_x_3 = fract(random_Deep_x_2);
      float random_Deep_x_4 = random_Deep_x_3 + 33.33;
      float random_Deep_x_5 = random_Deep_x_3 * random_Deep_x_4;
      float random_Deep_x_6 = random_Deep_x_5 + random_Deep_x_5;
      float random_Deep_x_7 = random_Deep_x_5 * random_Deep_x_6;
      float random_Deep_x = fract(random_Deep_x_7);
      float random_Deep_y_1 = voronoi_Deep_flecks.z + 313.66000;
      float random_Deep_y_2 = random_Deep_y_1 * 0.1031;
      float random_Deep_y_3 = fract(random_Deep_y_2);
      float random_Deep_y_4 = random_Deep_y_3 + 33.33;
      float random_Deep_y_5 = random_Deep_y_3 * random_Deep_y_4;
      float random_Deep_y_6 = random_Deep_y_5 + random_Deep_y_5;
      float random_Deep_y_7 = random_Deep_y_5 * random_Deep_y_6;
      float random_Deep_y = fract(random_Deep_y_7);
      float random_Deep_z_1 = voronoi_Deep_flecks.z + 331.03000;
      float random_Deep_z_2 = random_Deep_z_1 * 0.1031;
      float random_Deep_z_3 = fract(random_Deep_z_2);
      float random_Deep_z_4 = random_Deep_z_3 + 33.33;
      float random_Deep_z_5 = random_Deep_z_3 * random_Deep_z_4;
      float random_Deep_z_6 = random_Deep_z_5 + random_Deep_z_5;
      float random_Deep_z_7 = random_Deep_z_5 * random_Deep_z_6;
      float random_Deep_z = fract(random_Deep_z_7);
      vec3 vec3_Near_random = vec3(random_Near_x,random_Near_y,random_Near_z);
      vec3 vec3_Deep_random = vec3(random_Deep_x,random_Deep_y,random_Deep_z);
      float float_Near_centered_inB = 0.500;
      vec3 sub_Near_centered = vec3_Near_random - float_Near_centered_inB;
      float float_Deep_centered_inB = 0.500;
      vec3 sub_Deep_centered = vec3_Deep_random - float_Deep_centered_inB;
      vec3 normalize_Near_facing = normalize(sub_Near_centered);
      vec3 normalize_Deep_facing = normalize(sub_Deep_centered);
      float dot_Near_angle = dot(normalize_Near_facing,view_dir);
      float float_Near_flash_in1 = 0.850;
      float float_Near_flash_in0 = -0.150;
      float dot_Deep_angle = dot(normalize_Deep_facing,view_dir);
      float float_Near_hue_shift_inB = 0.550;
      float smoothstep_Near_flash = smoothstep(float_Near_flash_in0,float_Near_flash_in1,dot_Near_angle);
      float mul_Near_hue_shift = dot_Near_angle * float_Near_hue_shift_inB;
      float float_Deep_flash_in0 = -0.150;
      float float_Deep_flash_in1 = 0.850;
      float float_Deep_hue_shift_inB = 0.550;
      float smoothstep_Deep_flash = smoothstep(float_Deep_flash_in0,float_Deep_flash_in1,dot_Deep_angle);
      float mul_Deep_hue_shift = dot_Deep_angle * float_Deep_hue_shift_inB;
      float mul_Near_light = smoothstep_Near_flash * smoothstep_Near_border;
      float add_Near_hue = mul_Near_hue_shift + voronoi_Near_flecks.z;
      float mul_Deep_light = smoothstep_Deep_flash * smoothstep_Deep_border;
      float add_Deep_hue = mul_Deep_hue_shift + voronoi_Deep_flecks.z;
      float mul_Near_shimmer = mul_Near_light * remap_Stripes;
      float add_Near_hue_bent = add_Near_hue + mul_Color_drift;
      float mul_Deep_shimmer = mul_Deep_light * remap_Stripes;
      float add_Deep_hue_bent = add_Deep_hue + mul_Color_drift;
      float fract_Near_hue_turn = fract(add_Near_hue_bent);
      float fract_Deep_hue_turn = fract(add_Deep_hue_bent);
      vec3 vec3_Near_hsl = vec3(fract_Near_hue_turn,float_Saturation,float_Lightness);
      vec3 vec3_Deep_hsl = vec3(fract_Deep_hue_turn,float_Saturation,float_Lightness);
      vec3 hsltorgb_Near_color_1 = vec3_Near_hsl;
      float hsltorgb_Near_color_2 = hsltorgb_Near_color_1.x * 6.0;
      vec3 hsltorgb_Near_color_3 = vec3(hsltorgb_Near_color_2,hsltorgb_Near_color_2,hsltorgb_Near_color_2) + vec3(0.0,4.0,2.0);
      vec3 hsltorgb_Near_color_4 = mod(hsltorgb_Near_color_3,6.0);
      vec3 hsltorgb_Near_color_5 = hsltorgb_Near_color_4 - 3.0;
      vec3 hsltorgb_Near_color_6 = abs(hsltorgb_Near_color_5);
      vec3 hsltorgb_Near_color_7 = hsltorgb_Near_color_6 - 1.0;
      vec3 hsltorgb_Near_color_8 = clamp(hsltorgb_Near_color_7,0.0,1.0);
      float hsltorgb_Near_color_9 = hsltorgb_Near_color_1.z * 2.0;
      float hsltorgb_Near_color_10 = hsltorgb_Near_color_9 - 1.0;
      float hsltorgb_Near_color_11 = abs(hsltorgb_Near_color_10);
      float hsltorgb_Near_color_12 = 1.0 - hsltorgb_Near_color_11;
      float hsltorgb_Near_color_13 = hsltorgb_Near_color_12 * hsltorgb_Near_color_1.y;
      vec3 hsltorgb_Near_color_14 = hsltorgb_Near_color_8 - 0.5;
      vec3 hsltorgb_Near_color_15 = hsltorgb_Near_color_14 * hsltorgb_Near_color_13;
      vec3 hsltorgb_Near_color = hsltorgb_Near_color_15 + hsltorgb_Near_color_1.z;
      vec3 hsltorgb_Deep_color_1 = vec3_Deep_hsl;
      float hsltorgb_Deep_color_2 = hsltorgb_Deep_color_1.x * 6.0;
      vec3 hsltorgb_Deep_color_3 = vec3(hsltorgb_Deep_color_2,hsltorgb_Deep_color_2,hsltorgb_Deep_color_2) + vec3(0.0,4.0,2.0);
      vec3 hsltorgb_Deep_color_4 = mod(hsltorgb_Deep_color_3,6.0);
      vec3 hsltorgb_Deep_color_5 = hsltorgb_Deep_color_4 - 3.0;
      vec3 hsltorgb_Deep_color_6 = abs(hsltorgb_Deep_color_5);
      vec3 hsltorgb_Deep_color_7 = hsltorgb_Deep_color_6 - 1.0;
      vec3 hsltorgb_Deep_color_8 = clamp(hsltorgb_Deep_color_7,0.0,1.0);
      float hsltorgb_Deep_color_9 = hsltorgb_Deep_color_1.z * 2.0;
      float hsltorgb_Deep_color_10 = hsltorgb_Deep_color_9 - 1.0;
      float hsltorgb_Deep_color_11 = abs(hsltorgb_Deep_color_10);
      float hsltorgb_Deep_color_12 = 1.0 - hsltorgb_Deep_color_11;
      float hsltorgb_Deep_color_13 = hsltorgb_Deep_color_12 * hsltorgb_Deep_color_1.y;
      vec3 hsltorgb_Deep_color_14 = hsltorgb_Deep_color_8 - 0.5;
      vec3 hsltorgb_Deep_color_15 = hsltorgb_Deep_color_14 * hsltorgb_Deep_color_13;
      vec3 hsltorgb_Deep_color = hsltorgb_Deep_color_15 + hsltorgb_Deep_color_1.z;
      vec3 mul_Near_fire = hsltorgb_Near_color * mul_Near_shimmer;
      vec3 mul_Deep_fire = hsltorgb_Deep_color * mul_Deep_shimmer;
      float float_Deep_fire_weaker_inB = 0.550;
      vec3 mul_Deep_fire_weaker = mul_Deep_fire * float_Deep_fire_weaker_inB;
      vec3 add_All_the_fire = mul_Near_fire + mul_Deep_fire_weaker;
      vec3 mul_Fire = add_All_the_fire * smoothstep_Where_there_is_fire;
      float float_Fire_strength_inB = 1.300;
      vec3 mul_Fire_strength = mul_Fire * float_Fire_strength_inB;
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
      vec3 emission = mul_Fire_strength.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}