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
uniform sampler2D u_grass_texture;
uniform sampler2D u_lava_texture;
uniform sampler2D u_ancientbrick_height_texture;
uniform vec4 vec4_Stones_Bricks_tint;
uniform sampler2D u_ancientbrick_albedo_texture;
uniform samplerCube u_cube_default_texture;
uniform sampler2D u_perlin_noise_texture;
uniform sampler2D u_cloud_texture;
uniform float float_Lava_Outer_speed;
uniform float float_Lava_Inner_speed;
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


void material_Stones(mat3 TBN, out vec3 out_normal, out vec3 out_albedo, out float out_specular, out float out_gloss) {
      vec4 color_Bricks_normals = texture2D(u_ancientbrick_normal_texture, v_coord);
      color_Bricks_normals = (2.0 * color_Bricks_normals )-1.0;
      color_Bricks_normals = vec4(TBN * color_Bricks_normals.xyz, 1.0);
      vec4 color_Bricks = texture2D(u_ancientbrick_albedo_texture, v_coord);
      vec4 color_Bricks_height = texture2D(u_ancientbrick_height_texture, v_coord);
      float float_Specular_strength = 0.399;
      vec4 color_Clouds = texture2D(u_perlin_noise_texture, v_coord);
      vec2 uvs_143 = v_coord * vec2(3.500,3.500);
      float float_Gloss_inB = 32.000;
      float mul_Gloss = color_Bricks_height.r * float_Gloss_inB;
      float mul_Specular_id135 = float_Specular_strength * color_Bricks_height.r;
      float float_Grass_mask_in0 = 0.320;
      float float_Grass_mask_in1 = 0.580;
      float smoothstep_Grass_mask = smoothstep(float_Grass_mask_in0,float_Grass_mask_in1,color_Clouds.r);
      vec4 add_141 = vec4_Stones_Bricks_tint + color_Bricks;
      vec4 color_Grass = texture2D(u_grass_texture, uvs_143);
      float float_B129 = 0.540;
      vec4 mul_129 = color_Grass * float_B129;
      vec4 mix_130 = mix(add_141,mul_129,smoothstep_Grass_mask);
      out_normal = color_Bricks_normals.xyz;
      out_albedo = mix_130.xyz;
      out_specular = mul_Specular_id135;
      out_gloss = mul_Gloss;
}


void material_Lava(out vec3 out_albedo, out float out_specular) {
      float float_Specular = 0.000;
      vec2 uvs_116 = v_coord * vec2(1.000,3.000);
      vec2 vec2_Distortion_size = vec2(-0.200,0.200);
      vec4 color_Distortion_clouds = texture2D(u_cloud_texture, uvs_116);
      float mul_107 = u_time * float_Lava_Inner_speed;
      float mul_126 = u_time * float_Lava_Outer_speed;
      float float_B114 = 2.000;
      vec4 mul_114 = color_Distortion_clouds * float_B114;
      vec2 vec2_122 = vec2(color_Distortion_clouds.g,color_Distortion_clouds.r);
      vec2 panner_Slow_flow = uvs_116;
      panner_Slow_flow.x += 1.000 * mul_107;
      panner_Slow_flow.y += 1.000 * mul_107;
      vec2 panner_Fast_flow = uvs_116;
      panner_Fast_flow.x += 1.500 * mul_126;
      panner_Fast_flow.y += -1.500 * mul_126;
      vec2 vec2_104 = mul_114.xy;
      vec2 mul_124 = vec2_122 * vec2_Distortion_size;
      vec2 add_102 = panner_Fast_flow + vec2_104;
      vec2 add_108 = panner_Slow_flow + mul_124;
      float float_B100 = 2.000;
      vec2 mul_100 = add_102 * float_B100;
      float float_B112 = 2.000;
      vec2 mul_112 = add_108 * float_B112;
      vec4 color_Heat_clouds = texture2D(u_cloud_texture, mul_100);
      float float_Heat_inB = 2.000;
      vec4 color_Lava = texture2D(u_lava_texture, mul_112);
      float mul_Heat = color_Heat_clouds.a * float_Heat_inB;
      vec4 mul_109 = color_Lava * color_Lava;
      vec4 mul_101 = mul_Heat * color_Lava;
      float float_B110 = -0.100;
      vec4 add_110 = mul_109 + float_B110;
      vec4 add_Hot_lava = mul_101 + add_110;
      float coloroverflow_125_1 = add_Hot_lava.x - 2.00000;
      float coloroverflow_125_2 = max(coloroverflow_125_1,0.0);
      float coloroverflow_125_3 = add_Hot_lava.y + coloroverflow_125_2;
      float coloroverflow_125_4 = add_Hot_lava.z + coloroverflow_125_2;
      float coloroverflow_125_5 = coloroverflow_125_3 - 1.00000;
      float coloroverflow_125_6 = max(coloroverflow_125_5,0.0);
      float coloroverflow_125_7 = add_Hot_lava.x + coloroverflow_125_6;
      float coloroverflow_125_8 = coloroverflow_125_4 + coloroverflow_125_6;
      float coloroverflow_125_9 = coloroverflow_125_8 - 1.00000;
      float coloroverflow_125_10 = max(coloroverflow_125_9,0.0);
      float coloroverflow_125_11 = coloroverflow_125_7 + coloroverflow_125_10;
      float coloroverflow_125_12 = coloroverflow_125_3 + coloroverflow_125_10;
      vec3 coloroverflow_125 = vec3(coloroverflow_125_11,coloroverflow_125_12,coloroverflow_125_8);
      out_albedo = coloroverflow_125;
      out_specular = float_Specular;
}

void main() {
      vec3 normal = normalize(v_normal);
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      mat3 TBN = computeTBN();
      vec4 color_Stones_height = texture2D(u_ancientbrick_height_texture, v_coord);
      float float_20 = 0.300;
      float float_21 = 0.550;
      float smoothstep_2 = smoothstep(float_20,float_21,color_Stones_height.r);
      float oneminus_Lava_mask = 1.0 - smoothstep_2;
      vec3 normal_of_Stones;
      vec3 albedo_of_Stones;
      float specular_of_Stones;
      float gloss_of_Stones;
      material_Stones(TBN, normal_of_Stones, albedo_of_Stones, specular_of_Stones, gloss_of_Stones);
      vec3 mix_147 = mix(normal_of_Stones,normal,oneminus_Lava_mask);
      normal = normalize(mix_147.xyz);
      float float_149 = 1.000;
      float mix_150 = mix(gloss_of_Stones,float_149,oneminus_Lava_mask);
      vec3 albedo_of_Lava;
      float specular_of_Lava;
      material_Lava(albedo_of_Lava, specular_of_Lava);
      vec3 mul_Glow = albedo_of_Lava * oneminus_Lava_mask;
      vec3 mix_145 = mix(albedo_of_Stones,albedo_of_Lava,oneminus_Lava_mask);
      float mix_148 = mix(specular_of_Stones,specular_of_Lava,oneminus_Lava_mask);
      float specular_intensity = mix_148;
      float gloss = mix_150;
      vec3 diffuse_color = mix_145.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mul_Glow.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}