precision highp float;
out vec4 frag_color;
in vec2 v_coord;
in vec3 v_normal;
in vec3 v_pos;
uniform vec3 cameraPosition;
uniform vec4 u_color;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform sampler2D u_cobbles_spec_texture;
uniform vec4 vec4_Rim_color;
uniform sampler2D u_cobbles_texture;
uniform sampler2D u_cobbles_normal_texture;
uniform samplerCube u_cube_default_texture;

mat3 computeTBN(){
      vec3 dp1 = dFdx( v_pos );
      vec3 dp2 = dFdy( v_pos );
      vec2 duv1 = dFdx( v_coord );
      vec2 duv2 = dFdy( v_coord );
      vec3 dp2perp = cross( dp2, v_normal );
      vec3 dp1perp = cross( v_normal, dp1 );
      vec3 tangent = dp2perp * duv1.x + dp1perp * duv2.x;
      vec3 binormal = dp2perp * duv1.y + dp1perp * duv2.y;
      float invmax = inversesqrt( max( dot(tangent,tangent), dot(binormal,binormal) ) );
      return mat3( tangent * invmax, binormal * invmax, v_normal );
}

void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - cameraPosition);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      mat3 TBN = computeTBN();
      vec4 color_Cobbles_normals = texture(u_cobbles_normal_texture, v_coord);
      color_Cobbles_normals = (2.0 * color_Cobbles_normals )-1.0;
      color_Cobbles_normals = vec4(TBN * color_Cobbles_normals.xyz, 1.0);
      normal = normalize(color_Cobbles_normals.xyz);
      vec4 color_Cobbles_specular = texture(u_cobbles_spec_texture, v_coord);
      float float_Edge_sharpness = 3.400;
      vec4 color_Cobbles = texture(u_cobbles_texture, v_coord);
      float float_Gloss = 4.000;
      vec4 vec4_No_light = vec4(0.000,0.000,0.000, 1.0);
      float fresnel_fresnel_25 = dot(normal, -view_dir);
      float fresnel_25 = pow( 1.0 - clamp(fresnel_fresnel_25,0.0,1.0), float_Edge_sharpness);
      vec4 mix_Rim_light = mix(vec4_No_light,vec4_Rim_color,fresnel_25);
      float specular_intensity = color_Cobbles_specular.r;
      float gloss = float_Gloss;
      vec3 diffuse_color = color_Cobbles.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mix_Rim_light.xyz;
      frag_color = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}