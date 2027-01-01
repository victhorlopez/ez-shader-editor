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
uniform sampler2D u_grass_texture;
uniform sampler2D u_ancientbrick_height_texture;
uniform sampler2D u_ancientbrick_albedo_texture;
uniform vec4 vec4_Bricks_tint;
uniform samplerCube u_cube_default_texture;
uniform sampler2D u_perlin_noise_texture;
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
      vec4 color_Bricks_normals = texture2D(u_ancientbrick_normal_texture, v_coord);
      color_Bricks_normals = (2.0 * color_Bricks_normals )-1.0;
      color_Bricks_normals = vec4(TBN * color_Bricks_normals.xyz, 1.0);
      normal = normalize(color_Bricks_normals.xyz);
      vec4 color_Bricks = texture2D(u_ancientbrick_albedo_texture, v_coord);
      vec4 color_Bricks_height = texture2D(u_ancientbrick_height_texture, v_coord);
      float float_Specular_strength = 0.399;
      vec4 color_Clouds = texture2D(u_perlin_noise_texture, v_coord);
      vec2 uvs_57 = v_coord * vec2(3.500,3.500);
      float float_Gloss_inB = 32.000;
      float mul_Gloss = color_Bricks_height.r * float_Gloss_inB;
      float float_Grass_mask_in0 = 0.320;
      float float_Grass_mask_in1 = 0.580;
      float mul_Specular = float_Specular_strength * color_Bricks_height.r;
      float smoothstep_Grass_mask = smoothstep(float_Grass_mask_in0,float_Grass_mask_in1,color_Clouds.r);
      vec4 add_50 = vec4_Bricks_tint + color_Bricks;
      float float_B51 = 0.280;
      vec4 color_Grass = texture2D(u_grass_texture, uvs_57);
      vec4 mul_51 = color_Grass * float_B51;
      vec4 mix_52 = mix(add_50,mul_51,smoothstep_Grass_mask);
      float specular_intensity = mul_Specular;
      float gloss = mul_Gloss;
      vec3 diffuse_color = mix_52.xyz;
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