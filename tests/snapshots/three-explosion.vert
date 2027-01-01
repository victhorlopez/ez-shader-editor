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
      v_coord = uv;
      v_normal = (modelMatrix * vec4(normal, 0.0)).xyz;
      vec3 pos = position;
      float float_20 = 0.000;
      float float_22 = 0.000;
      float float_B2 = 0.400;
      float mul_2 = u_time * float_B2;
      float float_B3 = 1.200;
      float mod_3 = mod(mul_2,float_B3);
      float float_B7 = 6.283;
      float mul_7 = v_coord.x * float_B7;
      float float_B8 = 3.142;
      float mul_8 = v_coord.y * float_B8;
      float float_B4 = 0.500;
      float pow_4 = pow(mod_3,float_B4);
      float cos_10 = cos(mul_7);
      float sin_14 = sin(mul_7);
      float sin_9 = sin(mul_8);
      float cos_12 = cos(mul_8);
      float float_B17 = 0.800;
      float mul_17 = pow_4 * float_B17;
      float float_B21 = 4.000;
      float mul_21 = pow_4 * float_B21;
      float float_B29 = 8.000;
      float mul_29 = pow_4 * float_B29;
      float mul_32 = pow_4 * v_coord.y;
      float mul_11 = cos_10 * sin_9;
      float float_B13 = -1.000;
      float mul_15 = sin_14 * sin_9;
      float mul_13 = cos_12 * float_B13;
      float float_B18 = 0.500;
      float add_18 = mul_17 + float_B18;
      float float_B30 = 2.000;
      vec3 vec3_23 = vec3(float_20,mul_21,float_22);
      float float_B33 = 3.000;
      float sub_30 = mul_29 - float_B30;
      float mul_33 = mul_32 * float_B33;
      vec3 vec3_16 = vec3(mul_11,mul_13,mul_15);
      vec3 mul_19 = vec3_16 * add_18;
      vec3 add_24 = mul_19 + vec3_23;
      float float_A26 = 1.000;
      vec3 voronoi_25 = voronoi3(add_24 * 1.000, 0.0, 1.000);
      float sub_26 = float_A26 - voronoi_25.x;
      float float_B27 = 0.000;
      float max_27 = max(sub_26,float_B27);
      float float_B28 = 0.500;
      float pow_28 = pow(max_27,float_B28);
      float mul_31 = pow_28 * sub_30;
      float add_34 = mul_31 + mul_33;
      float float_B35 = 1.800;
      float add_35 = add_34 + float_B35;
      float float_B36 = 0.060;
      float mul_36 = add_35 * float_B36;
      float float_B57 = 0.500;
      float sub_57 = mul_36 - float_B57;
      pos += normal * sub_57;
      v_pos = (modelMatrix * vec4(pos,1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos,1.0);
}
