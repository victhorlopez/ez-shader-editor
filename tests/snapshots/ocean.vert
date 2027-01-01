precision mediump float;
attribute vec3 a_vertex;
attribute vec3 a_normal;
attribute vec2 a_coord;
varying vec3 v_normal;
varying vec3 v_pos;
varying vec3 v_local_pos;
uniform float u_time;
uniform vec3 u_eye;
uniform mat4 u_mvp;
uniform mat4 u_model;
uniform mat4 u_viewprojection;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
vec4 waves(vec2 p, float time, float count, float direction, float spread, float sharpness, float pull, float detail) {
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
            float phase = dot(dir, p) * frequency - time * sqrt(frequency) + float(i) * 2.4;
            float s = sin(phase);
            float c = cos(phase);
            float shape = weight * exp(sharpness * (s - 1.0));
            float bend = shape * (sharpness * c * c - s);
            vec2 slope = frequency * vec2(dot(dir, dp_dx), dot(dir, dp_dy));
            sum += vec4(shape, sharpness * c * shape * slope, -bend);
            p -= dir * pull * c * shape;
            dp_dx -= dir * pull * bend * slope.x;
            dp_dy -= dir * pull * bend * slope.y;
            total += weight;
            frequency *= 1.18;
            weight *= detail;
      }
      sum /= total;
      return vec4(sum.xyz, clamp(sum.w, 0.0, 1.0));
}
void main() {
      v_normal = (u_model * vec4(a_normal, 0.0)).xyz;
      vec3 pos = a_vertex;
      v_local_pos = pos;
      vec2 waves_Swell_1 = v_local_pos.xz * 4.18879;
      float waves_Swell_2 = u_time * 1.20000;
      vec4 waves_Swell = waves(waves_Swell_1,waves_Swell_2,22.0,1.04720,1.57080,1.30000,0.45000,0.83000);
      float waves_offset_Swell_1 = waves_Swell.x - 0.5;
      float waves_offset_Swell_2 = waves_offset_Swell_1 * 0.30000;
      vec3 waves_offset_Swell = vec3(0.0,waves_offset_Swell_2,0.0);
      pos += waves_offset_Swell;
      v_local_pos = pos;
      v_pos = (u_model * vec4(pos,1.0)).xyz;
      gl_Position = u_mvp * vec4(pos,1.0);
}
