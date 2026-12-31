#extension GL_OES_standard_derivatives : enable
precision mediump float;
varying vec2 v_coord;
varying vec3 v_normal;
varying vec3 v_pos;
uniform float u_time;
uniform vec3 u_eye;
uniform vec4 u_color;
uniform vec3 u_light_dir;
uniform vec4 u_light_color;
uniform float u_alpha_threshold;
uniform sampler2D u_ancientbrick_height_texture;
uniform sampler2D u_ancientbrick_albedo_texture;
uniform samplerCube u_cube_default_texture;
uniform sampler2D u_ancientbrick_normal_texture;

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
      vec4 color_31 = texture2D(u_ancientbrick_normal_texture, v_coord);
      color_31 = (2.0 * color_31 )-1.0;
      color_31 = vec4(TBN * color_31.xyz, 1.0);
      normal = normalize(color_31.xyz);
      vec4 color_27 = texture2D(u_ancientbrick_albedo_texture, v_coord);
      float float_36 = 0.399;
      vec4 color_32 = texture2D(u_ancientbrick_height_texture, v_coord);
      vec4 vec4_67 = vec4(0.176,0.000,1.000, 1.0);
      vec4 vec4_68 = vec4(0.000,0.000,0.000, 1.0);
      float float_65 = 3.500;
      float mul_54 = float_36 * color_32.r;
      float float_B55 = 32.000;
      float mul_55 = color_32.r * float_B55;
      float float_B63 = 2.200;
      float mul_63 = u_time * float_B63;
      float fresnel_fresnel_64 = dot(normal, -view_dir);
      float fresnel_64 = pow( 1.0 - clamp(fresnel_fresnel_64,0.0,1.0), float_65);
      float sin_60 = sin(mul_63);
      float abs_61 = abs(sin_60);
      vec4 mix_69 = mix(vec4_68,vec4_67,abs_61);
      vec4 mix_66 = mix(vec4_68,mix_69,fresnel_64);
      float specular_intensity = mul_54;
      float gloss = mul_55;
      vec3 diffuse_color = color_27.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mix_66.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}