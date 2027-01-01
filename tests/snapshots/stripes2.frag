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
uniform sampler2D u_ocean_waves_normal2_texture;
uniform samplerCube u_violentdays_large_texture;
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
      vec3 view_dir = normalize(v_pos - u_eye);
      vec3 light_dir = normalize(u_light_dir);
      vec3 half_dir = normalize(view_dir + light_dir);
      mat3 TBN = computeTBN();
      vec2 panner_39 = v_coord;
      panner_39.x += -0.142 * u_time;
      panner_39.y += 0.086 * u_time;
      float float_B41 = 0.500;
      vec2 fract_40 = fract(panner_39);
      vec2 sub_41 = fract_40 - float_B41;
      float float_Stripes_inB = 2.000;
      vec2 abs_42 = abs(sub_41);
      vec2 mul_Stripes = abs_42 * float_Stripes_inB;
      vec2 vec2_44 = vec2(mul_Stripes);
      vec4 color_Waves_normals = texture2D(u_ocean_waves_normal2_texture, vec2_44);
      color_Waves_normals = (2.0 * color_Waves_normals )-1.0;
      color_Waves_normals = vec4(TBN * color_Waves_normals.xyz, 1.0);
      normal = normalize(color_Waves_normals.xyz);
      float float_Specular = 0.000;
      vec3 pixel_normal_ws = normal;
      vec3 reflected_vector = reflect(view_dir,pixel_normal_ws);
      vec4 color_Second_sky = textureCube(u_violentdays_large_texture, reflected_vector);
      vec4 color_First_sky = textureCube(u_cube_default_texture, reflected_vector);
      float float_44 = mul_Stripes.x;
      vec4 mix_47 = mix(color_First_sky,color_Second_sky,float_44);
      float specular_intensity = float_Specular;
      float gloss = 1.0;
      vec3 diffuse_color = mix_47.xyz;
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