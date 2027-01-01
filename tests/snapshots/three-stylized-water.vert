precision highp float;
in vec3 position;
in vec3 normal;
in vec2 uv;
out vec2 v_coord;
out vec3 v_normal;
out vec3 v_pos;
uniform float u_time;
uniform vec3 cameraPosition;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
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
      v_coord = uv;
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      vec3 vec3_Wave_1 = vec3(5.000,15.000,1.700);
      vec3 vec3_Wave_2 = vec3(-13.000,20.000,2.100);
      vec3 vec3_Wave_3 = vec3(24.000,23.000,2.500);
      vec3 vec3_Wave_heights = vec3(0.300,0.200,0.110);
      float float_Slow_time_inB = 0.250;
      float float_Wave_clock_inB = 0.160;
      float mul_Slow_time = u_time * float_Slow_time_inB;
      float float_Same_rhythm_inB = 1.005;
      float mul_Wave_clock = u_time * float_Wave_clock_inB;
      float mul_Same_rhythm = u_time * float_Same_rhythm_inB;
      float float_After_the_wave_inB = 0.630;
      float noise_Warp = fractalNoise(vec3(v_coord * 2.200, mul_Slow_time), 2.0);
      float add_After_the_wave = mul_Same_rhythm + float_After_the_wave_inB;
      float float_Warp_size_inB = 0.160;
      float mul_Warp_size = noise_Warp * float_Warp_size_inB;
      float sin_Up_and_down_the_sand = sin(add_After_the_wave);
      vec2 add_Warped_UV = v_coord + mul_Warp_size;
      float float_Waves_at_once_inB = 2.000;
      vec3 vec3_Place_and_time = vec3(add_Warped_UV.x,add_Warped_UV.y,u_time);
      float float_Grows_near_the_shore_in0 = 0.150;
      float mul_Waves_at_once = add_Warped_UV.y * float_Waves_at_once_inB;
      float float_Grows_near_the_shore_in1 = 0.700;
      float float_Ends_in_the_sand_in0 = 0.780;
      float smoothstep_Grows_near_the_shore = smoothstep(float_Grows_near_the_shore_in0,float_Grows_near_the_shore_in1,add_Warped_UV.y);
      float float_Ends_in_the_sand_in1 = 0.980;
      float float_Only_at_the_shore_in1 = 0.950;
      float smoothstep_Ends_in_the_sand = smoothstep(float_Ends_in_the_sand_in0,float_Ends_in_the_sand_in1,add_Warped_UV.y);
      float float_Only_at_the_shore_in0 = 0.600;
      float smoothstep_Only_at_the_shore = smoothstep(float_Only_at_the_shore_in0,float_Only_at_the_shore_in1,add_Warped_UV.y);
      float dot_Wave_1_phase = dot(vec3_Place_and_time,vec3_Wave_1);
      float dot_Wave_2_phase = dot(vec3_Place_and_time,vec3_Wave_2);
      float dot_Wave_3_phase = dot(vec3_Place_and_time,vec3_Wave_3);
      float sub_To_the_shore = mul_Waves_at_once - mul_Wave_clock;
      float oneminus_Before_the_sand = 1.0 - smoothstep_Ends_in_the_sand;
      float mul_Wash = sin_Up_and_down_the_sand * smoothstep_Only_at_the_shore;
      vec3 vec3_Phases = vec3(dot_Wave_1_phase,dot_Wave_2_phase,dot_Wave_3_phase);
      float fract_Place_in_the_wave = fract(sub_To_the_shore);
      float mul_Where_there_are_waves = smoothstep_Grows_near_the_shore * oneminus_Before_the_sand;
      float float_Wash_height_inB = 1.300;
      float mul_Wash_height = mul_Wash * float_Wash_height_inB;
      float float_Long_back_in0 = 0.100;
      vec3 sin_Sines = sin(vec3_Phases);
      float float_Long_back_in1 = 0.760;
      float float_Steep_front_in0 = 0.760;
      float smoothstep_Long_back = smoothstep(float_Long_back_in0,float_Long_back_in1,fract_Place_in_the_wave);
      float float_Steep_front_in1 = 1.000;
      float smoothstep_Steep_front = smoothstep(float_Steep_front_in0,float_Steep_front_in1,fract_Place_in_the_wave);
      vec3 exp2_Sharp_crests = exp2(sin_Sines);
      float oneminus_Front = 1.0 - smoothstep_Steep_front;
      float dot_Swell = dot(exp2_Sharp_crests,vec3_Wave_heights);
      float mul_Crest = smoothstep_Long_back * oneminus_Front;
      float float_Centered_swell_inB = 0.700;
      float sub_Centered_swell = dot_Swell - float_Centered_swell_inB;
      float mul_Shore_wave = mul_Crest * mul_Where_there_are_waves;
      float float_Shore_wave_height_inB = 5.500;
      float mul_Shore_wave_height = mul_Shore_wave * float_Shore_wave_height_inB;
      float add_Waves_and_wash = mul_Shore_wave_height + mul_Wash_height;
      float add_All_the_waves = sub_Centered_swell + add_Waves_and_wash;
      float float_Wave_offset_inB = 0.036;
      float mul_Wave_offset = add_All_the_waves * float_Wave_offset_inB;
      pos += normal * mul_Wave_offset;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
