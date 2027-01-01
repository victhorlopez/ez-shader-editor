#extension GL_OES_standard_derivatives : enable
precision mediump float;
varying vec3 v_normal;
varying vec3 v_pos;
varying vec3 v_local_pos;
varying float v_instance;
uniform float u_time;
uniform vec3 u_eye;
uniform vec4 u_color;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
vec4 waves(vec2 p, float time, float count, float direction, float spread, float sharpness, float pull, float detail, float variation) {
      vec2 dp_dx = vec2(1.0, 0.0);
      vec2 dp_dy = vec2(0.0, 1.0);
      vec4 sum = vec4(0.0);
      float total = 0.0;
      float frequency = 1.0;
      float weight = 1.0;
      for (int i = 0; i < 32; i++) {
            if (float(i) >= count) break;
            float angle = direction + spread * (fract(float(i) * 0.618034 + 0.5) * 2.0 - 1.0);
            vec2 dir = vec2(cos(angle), sin(angle));
            vec2 side = vec2(cos(float(i) * 2.4), sin(float(i) * 2.4));
            vec2 across = vec2(-side.y, side.x) * 0.23 * frequency;
            side *= 0.17 * frequency;
            vec2 place = vec2(dot(side, p), dot(across, p)) + float(i) * vec2(5.3, 3.7);
            vec2 ps = sin(place);
            vec2 pc = cos(place);
            vec2 drift_x = vec2(dot(side, dp_dx), dot(across, dp_dx));
            vec2 drift_y = vec2(dot(side, dp_dy), dot(across, dp_dy));
            float size = 1.0 + 0.7 * variation * ps.x * ps.y;
            float phase = dot(dir, p) * frequency - time * sqrt(frequency) + float(i) * 2.4 + 2.0 * variation * (pc.x + pc.y);
            float s = sin(phase);
            float c = cos(phase);
            float shape = weight * size * exp(sharpness * (s - 1.0));
            float bend = shape * (sharpness * c * c - s);
            vec2 slope = frequency * vec2(dot(dir, dp_dx), dot(dir, dp_dy)) - 2.0 * variation * vec2(dot(ps, drift_x), dot(ps, drift_y));
            vec2 growth = shape / size * 0.7 * variation * vec2(dot(pc * ps.yx, drift_x), dot(pc * ps.yx, drift_y));
            sum += vec4(shape, sharpness * c * shape * slope + growth, -bend);
            p -= dir * pull * c * shape;
            dp_dx -= dir * pull * (bend * slope.x + c * growth.x);
            dp_dy -= dir * pull * (bend * slope.y + c * growth.y);
            total += weight;
            frequency *= 1.18;
            weight *= detail;
      }
      sum /= total;
      return vec4(sum.xyz, clamp(sum.w, 0.0, 1.0));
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
uniform mat4 u_model;
void main() {
      vec3 normal = normalize(v_normal);
      float depth = gl_FragCoord.z / gl_FragCoord.w;
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec3 v_local_pos_ny = v_local_pos + dFdy(v_local_pos);
      vec3 v_local_pos_nx = v_local_pos + dFdx(v_local_pos);
      vec3 vec3_Flat = vec3(0.000,1.000,0.000);
      vec3 v_local_pos_nx_ny = v_local_pos_ny + dFdx(v_local_pos_ny);
      float float_Ripple_speed_inB = 0.600;
      float mul_Ripple_speed = u_time * float_Ripple_speed_inB;
      vec2 waves_Swell_1 = v_local_pos.xz * 4.18879;
      float waves_Swell_2 = u_time * 1.20000;
      vec4 waves_Swell = waves(waves_Swell_1,waves_Swell_2,22.0,1.04720,1.57080,1.30000,0.45000,0.83000,1.00000);
      float float_Far_in1 = 60.000;
      float float_Far_in0 = 3.000;
      vec2 waves_normal_Swell_1 = waves_Swell.yz * -1.25664;
      vec3 waves_normal_Swell_2 = normalize(vec3(waves_normal_Swell_1.x,1.0,waves_normal_Swell_1.y));
      vec3 waves_normal_Swell = normalize((u_model * vec4(waves_normal_Swell_2, 0.0)).xyz);
      float smoothstep_Far = smoothstep(float_Far_in0,float_Far_in1,depth);
      float noise_Ripples = fractalNoise(v_local_pos * 14.000 + vec3(0.0, 0.0, mul_Ripple_speed), 4.0);
      float noise_Ripples_nx = fractalNoise(v_local_pos_nx * 14.000 + vec3(0.0, 0.0, mul_Ripple_speed), 4.0);
      float noise_Ripples_nx_ny = fractalNoise(v_local_pos_nx_ny * 14.000 + vec3(0.0, 0.0, mul_Ripple_speed), 4.0);
      float noise_Ripples_ny = fractalNoise(v_local_pos_ny * 14.000 + vec3(0.0, 0.0, mul_Ripple_speed), 4.0);
      vec3 bump_Ripple_relief_x = cross(dFdy(v_pos), normal);
      vec3 bump_Ripple_relief_y = cross(normal, dFdx(v_pos));
      float bump_Ripple_relief_det = dot(dFdx(v_pos), bump_Ripple_relief_x);
      vec3 bump_Ripple_relief_slope = sign(bump_Ripple_relief_det) * ((noise_Ripples_nx - noise_Ripples) * bump_Ripple_relief_x + (noise_Ripples_ny - noise_Ripples) * bump_Ripple_relief_y);
      vec3 bump_Ripple_relief = normalize(abs(bump_Ripple_relief_det) * normal - 0.0120 * bump_Ripple_relief_slope);
      vec3 pixel_normal_ws = normal;
      float normalblend_Surface_normal_1 = dot(waves_normal_Swell,pixel_normal_ws);
      float normalblend_Surface_normal_2 = max(normalblend_Surface_normal_1,0.05);
      vec3 normalblend_Surface_normal_3 = waves_normal_Swell / normalblend_Surface_normal_2;
      float normalblend_Surface_normal_4 = dot(bump_Ripple_relief,pixel_normal_ws);
      float normalblend_Surface_normal_5 = max(normalblend_Surface_normal_4,0.05);
      vec3 normalblend_Surface_normal_6 = bump_Ripple_relief / normalblend_Surface_normal_5;
      vec3 normalblend_Surface_normal_7 = normalblend_Surface_normal_3 + normalblend_Surface_normal_6;
      vec3 normalblend_Surface_normal_8 = normalblend_Surface_normal_7 - pixel_normal_ws;
      vec3 normalblend_Surface_normal = normalize(normalblend_Surface_normal_8);
      vec3 mix_Calm_far_away = mix(normalblend_Surface_normal,vec3_Flat,smoothstep_Far);
      normal = normalize(mix_Calm_far_away.xyz);
      vec4 vec4_Deep = vec4(0.024,0.157,0.227, 1.0);
      vec4 vec4_Crest_color = vec4(0.165,0.616,0.580, 1.0);
      vec4 vec4_Foam_color = vec4(0.933,0.965,0.961, 1.0);
      float noise_Foam_pattern = ridgedNoise(v_local_pos * 9.000 + vec3(0.0, 0.0, mul_Ripple_speed), 5.0);
      float float_Thin_water_in1 = 0.950;
      float float_Thin_water_in0 = 0.350;
      float smoothstep_Thin_water = smoothstep(float_Thin_water_in0,float_Thin_water_in1,waves_Swell.x);
      float mul_Foam_amount = waves_Swell.w * noise_Foam_pattern;
      vec4 mix_Water = mix(vec4_Deep,vec4_Crest_color,smoothstep_Thin_water);
      float float_Foam_in1 = 0.260;
      float float_Foam_in0 = 0.060;
      float smoothstep_Foam = smoothstep(float_Foam_in0,float_Foam_in1,mul_Foam_amount);
      vec4 mix_Color = mix(mix_Water,vec4_Foam_color,smoothstep_Foam);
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