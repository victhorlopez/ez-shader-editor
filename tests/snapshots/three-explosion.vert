precision highp float;
in vec3 position;
in vec3 normal;
in vec2 uv;
out vec3 v_normal;
out vec3 v_pos;
out vec3 v_local_normal;
uniform float u_time;
uniform vec3 cameraPosition;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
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
void main() {
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      v_local_normal = normal;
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
      float remap_13_1 = pow_4 - 0.00000;
      float remap_13_2 = remap_13_1 * 0.48000;
      float remap_13 = remap_13_2 + -0.12000;
      float mul_16 = v_local_normal.y * pow_4;
      vec3 mul_7 = v_local_normal * remap_6;
      float float_B17 = 0.090;
      float mul_17 = mul_16 * float_B17;
      vec3 voronoi_9 = voronoi3(mul_7 * 1.000, mul_8, 1.000);
      float oneminus_10 = 1.0 - voronoi_9.x;
      float float_B11 = 0.000;
      float max_11 = max(oneminus_10,float_B11);
      float float_B12 = 0.500;
      float pow_12 = pow(max_11,float_B12);
      float mul_14 = pow_12 * remap_13;
      float add_18 = mul_14 + mul_17;
      float float_B19 = -0.350;
      float add_19 = add_18 + float_B19;
      pos += normal * add_19;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
