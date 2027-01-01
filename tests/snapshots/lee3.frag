#extension GL_OES_standard_derivatives : enable
precision mediump float;
varying vec2 v_coord;
varying vec3 v_normal;
varying vec3 v_pos;
uniform vec3 u_eye;
uniform vec4 u_color;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform sampler2D u_lee_normal_texture;
uniform sampler2D u_lee_spec_texture;
uniform samplerCube u_cube_default_texture;
uniform sampler2D u_lee_texture;
void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      vec4 color_Skin_normals = texture2D(u_lee_normal_texture, v_coord);
      color_Skin_normals = (2.0 * color_Skin_normals )-1.0;
      normal = normalize(color_Skin_normals.xyz);
      vec4 color_Skin = texture2D(u_lee_texture, v_coord);
      vec4 color_Skin_specular = texture2D(u_lee_spec_texture, v_coord);
      float specular_intensity = color_Skin_specular.r;
      float gloss = 1.0;
      vec3 diffuse_color = color_Skin.xyz;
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