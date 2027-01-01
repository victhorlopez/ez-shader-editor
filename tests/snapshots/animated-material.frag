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
      vec4 color_Bricks_normals = texture2D(u_ancientbrick_normal_texture, v_coord);
      color_Bricks_normals = (2.0 * color_Bricks_normals )-1.0;
      color_Bricks_normals = vec4(TBN * color_Bricks_normals.xyz, 1.0);
      normal = normalize(color_Bricks_normals.xyz);
      vec4 color_Bricks = texture2D(u_ancientbrick_albedo_texture, v_coord);
      float float_Specular_strength = 0.399;
      vec4 color_Bricks_height = texture2D(u_ancientbrick_height_texture, v_coord);
      vec4 vec4_Glow_color = vec4(0.176,0.000,1.000, 1.0);
      vec4 vec4_No_glow = vec4(0.000,0.000,0.000, 1.0);
      float float_Edge_sharpness = 3.500;
      float mul_Specular = float_Specular_strength * color_Bricks_height.r;
      float float_Gloss_inB = 32.000;
      float mul_Gloss = color_Bricks_height.r * float_Gloss_inB;
      float float_B63 = 2.200;
      float mul_63 = u_time * float_B63;
      float fresnel_fresnel_64 = dot(normal, -view_dir);
      float fresnel_64 = pow( 1.0 - clamp(fresnel_fresnel_64,0.0,1.0), float_Edge_sharpness);
      float sin_60 = sin(mul_63);
      float abs_Pulse = abs(sin_60);
      vec4 mix_69 = mix(vec4_No_glow,vec4_Glow_color,abs_Pulse);
      vec4 mix_Glow = mix(vec4_No_glow,mix_69,fresnel_64);
      float specular_intensity = mul_Specular;
      float gloss = mul_Gloss;
      vec3 diffuse_color = color_Bricks.xyz;
      float lambertian = max(dot(light_dir,normal), 0.0);
      vec3 diffuse_light = lambertian * vec3(1.0);
      float ambient_intensity = 0.2;
      vec3 ambient_light =  vec3(1.0) * ambient_intensity;
      vec3 reflect_dir = reflect(light_dir, normal);
      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);
      float specular_light = pow(spec_angle, gloss) * specular_intensity;
      vec3 specular_color = u_light_color.xyz * specular_light;
      vec3 refraction_color = vec3(0.0);
      vec3 emission = mix_Glow.xyz;
      gl_FragColor = vec4( emission + refraction_color + specular_color + (ambient_light + diffuse_light) * diffuse_color, 1.0 );
}