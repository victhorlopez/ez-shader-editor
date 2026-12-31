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
uniform sampler2D u_CobblesDiffuse_texture;
uniform samplerCube u_cube_default_texture;
uniform sampler2D u_Cobbles_DISP_texture;
uniform sampler2D u_grass1_texture;
uniform sampler2D u_CobblesNormal_texture;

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
      vec4 color_31 = texture2D(u_CobblesNormal_texture, v_coord);
      color_31 = (2.0 * color_31 )-1.0;
      color_31 = vec4(TBN * color_31.xyz, 1.0);
      normal = normalize(color_31.xyz);
      vec4 color_28 = texture2D(u_grass1_texture, v_coord);
      vec4 color_32 = texture2D(u_Cobbles_DISP_texture, v_coord);
      float float_36 = 0.100;
      vec4 color_27 = texture2D(u_CobblesDiffuse_texture, v_coord);
      float float_B29 = 0.290;
      vec4 mul_29 = color_28 * float_B29;
      float float_B34 = 40.000;
      float float_371 = 0.710;
      float float_370 = 0.400;
      float mul_34 = color_32.r * float_B34;
      float smoothstep_37 = smoothstep(float_370,float_371,color_32.r);
      float mix_35 = mix(color_32.r,float_36,color_32.r);
      vec4 mix_30 = mix(color_27,mul_29,smoothstep_37);
      float specular_intensity = mix_35;
      float gloss = mul_34;
      vec3 diffuse_color = mix_30.xyz;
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