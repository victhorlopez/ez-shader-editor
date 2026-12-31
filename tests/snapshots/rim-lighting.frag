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
uniform vec4 vec4_27;
uniform samplerCube u_cube_default_texture;
uniform sampler2D u_lee_texture;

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
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      mat3 TBN = computeTBN();
      vec4 color_24 = texture2D(u_lee_normal_texture, v_coord);
      color_24 = (2.0 * color_24 )-1.0;
      normal = normalize(color_24.xyz);
      vec4 color_8 = texture2D(u_lee_spec_texture, v_coord);
      float float_13 = 3.400;
      vec4 color_14 = texture2D(u_lee_texture, v_coord);
      float float_15 = 4.000;
      vec4 vec4_11 = vec4(0.000,0.000,0.000, 1.0);
      float fresnel_fresnel_25 = dot(normal, -view_dir);
      float fresnel_25 = pow( 1.0 - clamp(fresnel_fresnel_25,0.0,1.0), float_13);
      vec4 mix_26 = mix(vec4_11,vec4_27,fresnel_25);
      float specular_intensity = color_8.r;
      float gloss = float_15;
      vec3 diffuse_color = color_14.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mix_26.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}