precision highp float;
in vec3 position;
in vec3 normal;
in vec2 uv;
out vec3 v_normal;
out vec3 v_pos;
out vec3 v_local_pos;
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
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      v_local_pos = pos;
      vec3 vec3_Axis_along = vec3(0.880,0.450,0.100);
      vec3 vec3_Axis_across = vec3(-0.950,1.950,0.600);
      vec3 vec3_Axis_deep = vec3(-0.200,-0.200,1.000);
      float noise_Bend = fractalNoise(v_local_pos * 3.000 + vec3(0.0, 0.0, 0.0), 4.0);
      float dot_Along = dot(v_local_pos,vec3_Axis_along);
      float dot_Across = dot(v_local_pos,vec3_Axis_across);
      float float_Bend_amount_inB = 0.450;
      float dot_Deep = dot(v_local_pos,vec3_Axis_deep);
      float mul_Bend_amount = noise_Bend * float_Bend_amount_inB;
      float add_Bent_across = dot_Across + mul_Bend_amount;
      vec3 vec3_Layer_coordinates = vec3(dot_Along,add_Bent_across,dot_Deep);
      float noise_Big_shape = fractalNoise(vec3_Layer_coordinates * 1.800 + vec3(0.0, 0.0, 0.0), 2.0);
      float remap_Move_vertices_1 = noise_Big_shape - 0.20000;
      float remap_Move_vertices_2 = remap_Move_vertices_1 * 0.20000;
      float remap_Move_vertices = remap_Move_vertices_2 + -0.06000;
      vec3 mul_Movement = v_local_pos * remap_Move_vertices;
      pos += mul_Movement;
      v_local_pos = pos;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
