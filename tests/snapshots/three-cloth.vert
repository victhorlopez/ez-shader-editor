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
uniform float float_Wind;
uniform vec4 vec4_Cloth_color;
uniform float float_Folds;
void main() {
      v_coord = uv;
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      float mul_Gust = u_time * float_Wind;
      float float_Drift_U_inB = 2.200;
      float mul_Drift_U = v_coord.x * float_Drift_U_inB;
      float mul_Pleats = v_coord.x * float_Folds;
      float float_Side_inB = 0.500;
      float sub_Side = v_coord.x - float_Side_inB;
      float oneminus_Hang = 1.0 - v_coord.y;
      float float_Drift_V_inB = 1.300;
      float mul_Drift_V = oneminus_Hang * float_Drift_V_inB;
      float remap_Looseness_1 = oneminus_Hang - 0.00000;
      float remap_Looseness_2 = remap_Looseness_1 * 9.00000;
      float remap_Looseness_3 = remap_Looseness_2 + 3.00000;
      float remap_Looseness = clamp(remap_Looseness_3,3.00000,12.00000);
      float remap_Fold_depth_1 = oneminus_Hang - 0.00000;
      float remap_Fold_depth_2 = remap_Fold_depth_1 * 0.03200;
      float remap_Fold_depth_3 = remap_Fold_depth_2 + 0.01400;
      float remap_Fold_depth = clamp(remap_Fold_depth_3,0.01400,0.04600);
      float remap_Gather_1 = oneminus_Hang - 0.00000;
      float remap_Gather_2 = remap_Gather_1 * 0.30000;
      float remap_Gather_3 = remap_Gather_2 + -0.30000;
      float remap_Gather = clamp(remap_Gather_3,-0.30000,0.00000);
      float sub_Drift_fall = mul_Drift_V - mul_Gust;
      float mul_Gathered = sub_Side * remap_Gather;
      vec2 vec2_Drift_coordinates = vec2(mul_Drift_U,sub_Drift_fall);
      float noise_Drift = fractalNoise(vec3(vec2_Drift_coordinates * 1.000, 0.0), 2.0);
      float mul_Wander_angle = noise_Drift * remap_Looseness;
      float mul_Billow = noise_Drift * oneminus_Hang;
      float float_Billow_height_inB = 0.350;
      float add_Angle = mul_Pleats + mul_Wander_angle;
      float mul_Billow_height = mul_Billow * float_Billow_height_inB;
      float sin_Large_folds = sin(add_Angle);
      float float_Small_angle_inB = 2.300;
      float mul_Small_angle = add_Angle * float_Small_angle_inB;
      float sin_Small_folds = sin(mul_Small_angle);
      float float_Small_part_inB = 0.220;
      float mul_Small_part = sin_Small_folds * float_Small_part_inB;
      float add_Fold = sin_Large_folds + mul_Small_part;
      float mul_Fold_height = add_Fold * remap_Fold_depth;
      float add_Shape = mul_Fold_height + mul_Billow_height;
      vec3 vec3_Movement = vec3(mul_Gathered,0.0,add_Shape);
      pos += vec3_Movement;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
