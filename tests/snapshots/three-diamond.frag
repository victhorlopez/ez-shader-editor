precision highp float;
out vec4 frag_color;
in vec3 v_normal;
in vec3 v_pos;
in vec3 v_local_pos;
in vec3 v_local_normal;
uniform vec3 cameraPosition;
uniform vec4 u_color;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform samplerCube u_cube_default_texture;
uniform samplerCube u_studio_texture;
void lookGem(vec3 facet, float distance, vec3 place, vec3 inside, inout float near, inout vec3 side) {
      float speed = dot(facet, inside);
      float far = (distance - dot(facet, place)) / max(speed, 0.00001);
      if (speed > 0.00001 && far < near) {
            near = far;
            side = facet;
      }
}
vec2 turnGem(vec2 a, float x, float y) { return vec2(a.x * x - a.y * y, a.x * y + a.y * x); }
vec3 traceGem(vec3 start, vec3 ray, vec3 normal, float index, float bounces) {
      vec3 place = start;
      vec3 inside = refract(ray, normal, 1.0 / index);
      vec3 result = vec3(0.0);
      for (int j = 0; j < 12; j++) {
            if (float(j) >= bounces) break;
            float near = 10.0;
            vec3 side = vec3(0.0, 1.0, 0.0);
            lookGem(vec3(0.0, 1.0, 0.0), 0.291627, place, inside, near, side);
            vec2 around = vec2(1.0, 0.0);
            vec2 flat_side;
            for (int i = 0; i < 8; i++) {
                  flat_side = turnGem(around, 1.000000, 0.000000) * 0.566406;
                  lookGem(vec3(flat_side.x, 0.824126, flat_side.y), 0.415063, place, inside, near, side);
                  flat_side = turnGem(around, 0.923880, 0.382683) * 0.374607;
                  lookGem(vec3(flat_side.x, 0.927184, flat_side.y), 0.377155, place, inside, near, side);
                  flat_side = turnGem(around, 0.980785, 0.195090) * 0.656059;
                  lookGem(vec3(flat_side.x, 0.754710, flat_side.y), 0.443863, place, inside, near, side);
                  flat_side = turnGem(around, 0.831470, 0.555570) * 0.656059;
                  lookGem(vec3(flat_side.x, 0.754710, flat_side.y), 0.443863, place, inside, near, side);
                  flat_side = turnGem(around, 0.980785, 0.195090) * 1.000000;
                  lookGem(vec3(flat_side.x, 0.000000, flat_side.y), 0.487500, place, inside, near, side);
                  flat_side = turnGem(around, 0.831470, 0.555570) * 1.000000;
                  lookGem(vec3(flat_side.x, 0.000000, flat_side.y), 0.487500, place, inside, near, side);
                  flat_side = turnGem(around, 1.000000, 0.000000) * 0.653421;
                  lookGem(vec3(flat_side.x, -0.756995, flat_side.y), 0.220731, place, inside, near, side);
                  flat_side = turnGem(around, 0.980785, 0.195090) * 0.671721;
                  lookGem(vec3(flat_side.x, -0.740805, flat_side.y), 0.227110, place, inside, near, side);
                  flat_side = turnGem(around, 0.831470, 0.555570) * 0.671721;
                  lookGem(vec3(flat_side.x, -0.740805, flat_side.y), 0.227110, place, inside, near, side);
                  around = turnGem(around, 0.707107, 0.707107);
            }
            place += inside * near;
            result = refract(inside, -side, index);
            if (dot(result, result) > 0.0) break;
            inside = reflect(inside, side);
            result = inside;
      }
      return result;
}
uniform mat4 modelMatrix;
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - cameraPosition);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec3 gem_red_Light_paths_1 = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
      vec3 gem_red_Light_paths_2 = v_local_pos - gem_red_Light_paths_1;
      vec3 gem_red_Light_paths_3 = normalize(gem_red_Light_paths_2);
      vec3 gem_red_Light_paths_4 = normalize(v_local_normal);
      vec3 gem_red_Light_paths_5 = traceGem(v_local_pos,gem_red_Light_paths_3,gem_red_Light_paths_4,2.36000,5.0);
      vec3 gem_red_Light_paths = normalize((modelMatrix * vec4(gem_red_Light_paths_5, 0.0)).xyz);
      vec3 gem_green_Light_paths_1 = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
      vec3 gem_green_Light_paths_2 = v_local_pos - gem_green_Light_paths_1;
      vec3 gem_green_Light_paths_3 = normalize(gem_green_Light_paths_2);
      vec3 gem_green_Light_paths_4 = normalize(v_local_normal);
      vec3 gem_green_Light_paths_5 = traceGem(v_local_pos,gem_green_Light_paths_3,gem_green_Light_paths_4,2.42000,5.0);
      vec3 gem_green_Light_paths = normalize((modelMatrix * vec4(gem_green_Light_paths_5, 0.0)).xyz);
      vec3 gem_blue_Light_paths_1 = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
      vec3 gem_blue_Light_paths_2 = v_local_pos - gem_blue_Light_paths_1;
      vec3 gem_blue_Light_paths_3 = normalize(gem_blue_Light_paths_2);
      vec3 gem_blue_Light_paths_4 = normalize(v_local_normal);
      vec3 gem_blue_Light_paths_5 = traceGem(v_local_pos,gem_blue_Light_paths_3,gem_blue_Light_paths_4,2.48000,5.0);
      vec3 gem_blue_Light_paths = normalize((modelMatrix * vec4(gem_blue_Light_paths_5, 0.0)).xyz);
      vec4 vec4_Clear = vec4(0.020,0.020,0.020, 1.0);
      vec4 color_See_red = texture(u_studio_texture, gem_red_Light_paths);
      vec4 color_See_green = texture(u_studio_texture, gem_green_Light_paths);
      vec4 color_See_blue = texture(u_studio_texture, gem_blue_Light_paths);
      float float_Brightness_inB = 1.100;
      vec3 vec3_Fire = vec3(color_See_red.x,color_See_green.y,color_See_blue.z);
      vec3 mul_Brightness = vec3_Fire * float_Brightness_inB;
      float specular_intensity = 1.0;
      float gloss = 1.0;
      vec3 diffuse_color = vec4_Clear.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mul_Brightness.xyz;
      frag_color = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}