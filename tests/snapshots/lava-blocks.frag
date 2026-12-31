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
uniform float float_134;
uniform float float_135;
uniform sampler2D u_lava_texture;
uniform sampler2D u_ancientbrick_height_texture;
uniform sampler2D u_ancientbrick_albedo_texture;
uniform samplerCube u_cube_default_texture;
uniform sampler2D u_cloud_texture;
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
      vec4 color_142 = texture2D(u_ancientbrick_normal_texture, v_coord);
      color_142 = (2.0 * color_142 )-1.0;
      color_142 = vec4(TBN * color_142.xyz, 1.0);
      normal = normalize(color_142.xyz);
      vec2 vec2_7 = vec2(1.500,-1.500);
      vec2 vec2_11 = vec2(-0.500,2.000);
      float float_63 = 1.000;
      float float_68 = 1.000;
      float float_52 = 1.000;
      float float_49 = 0.000;
      vec4 color_136 = texture2D(u_ancientbrick_albedo_texture, v_coord);
      vec4 color_143 = texture2D(u_ancientbrick_height_texture, v_coord);
      vec2 mul_48 = vec2_7 * u_time;
      float mul_45 = u_time * float_134;
      vec3 vec3_141 = color_136.xyz;
      vec4 color_6 = texture2D(u_cloud_texture, v_coord);
      float float_A145 = 1.000;
      float sub_145 = float_A145 - color_143.r;
      vec2 mul_10 = mul_48 * float_135;
      float float_B130 = 0.200;
      vec2 add_104 = mul_45 + vec2_11;
      float float_B131 = 2.000;
      vec4 mul_130 = color_6 * float_B130;
      float float_1390 = 0.380;
      vec4 mul_131 = color_6 * float_B131;
      float float_1391 = 0.440;
      float smoothstep_139 = smoothstep(float_1390,float_1391,sub_145);
      vec2 add_101 = v_coord + mul_10;
      vec2 add_99 = add_104 + v_coord;
      float float_B31 = -1.000;
      vec2 vec2_112 = mul_131.xy;
      float mul_31 = mul_130.y * float_B31;
      vec2 add_102 = add_101 + vec2_112;
      float float_B34 = 2.000;
      vec2 vec2_110 = vec2(mul_31,mul_130.x);
      vec2 mul_34 = add_102 * float_B34;
      vec2 add_32 = add_99 + vec2_110;
      vec4 color_33 = texture2D(u_cloud_texture, mul_34);
      float float_B36 = 2.000;
      float float_B39 = 2.000;
      vec2 mul_36 = add_32 * float_B36;
      float mul_39 = color_33.a * float_B39;
      vec4 color_35 = texture2D(u_lava_texture, mul_36);
      vec4 mul_40 = color_35 * color_35;
      vec4 mul_43 = mul_39 * color_35;
      float float_B41 = -0.100;
      vec4 add_41 = mul_40 + float_B41;
      vec4 add_42 = mul_43 + add_41;
      vec3 if_113;
      if(add_42.x > float_52)
      {
         float float_B53 = -2.000;
         float float_551 = 0.000;
         float add_53 = add_42.x + float_B53;
         float float_552 = 100.000;
         float clamp_55 = clamp(add_53,float_551,float_552);
         float add_56 = add_42.y + clamp_55;
         float add_57 = add_42.z + clamp_55;
         vec3 vec3_114 = vec3(add_42.x,add_56,add_57);
         if_113 = vec3_114;
      } else if (add_42.x < float_52){
         vec3 vec3_115 = add_42.xyz;
         if_113 = vec3_115;
      } else {
         vec3 vec3_115 = add_42.xyz;
         if_113 = vec3_115;
      }
      vec3 if_116;
      if(if_113.y > float_63)
      {
         float float_B62 = -1.000;
         float add_62 = if_113.y + float_B62;
         float add_64 = if_113.x + add_62;
         float add_65 = add_62 + if_113.z;
         vec3 vec3_117 = vec3(add_64,if_113.y,add_65);
         if_116 = vec3_117;
      } else if (if_113.y < float_63){
         if_116 = if_113;
      } else {
         if_116 = if_113;
      }
      vec3 if_119;
      if(if_116.z > float_68)
      {
         float float_B69 = -1.000;
         float add_69 = if_116.z + float_B69;
         float add_71 = if_116.x + add_69;
         float add_72 = if_116.y + add_69;
         vec3 vec3_118 = vec3(add_71,add_72,if_116.z);
         if_119 = vec3_118;
      } else if (if_116.z < float_68){
         if_119 = if_116;
      } else {
         if_119 = if_116;
      }
      vec3 mix_137 = mix(vec3_141,if_119,smoothstep_139);
      float specular_intensity = float_49;
      float gloss = 1.0;
      vec3 diffuse_color = mix_137.xyz;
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