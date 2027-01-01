// Follows the light inside of a brilliant cut, until it leaves: gives its direction there. The sides are the ones of the mesh gem
const traceGem = (start, ray, normal, index, bounces) => Fn(() => {
    const place = vec3(start).toVar();
    const inside = refract(ray, normal, float(1.0).div(index)).toVar();
    const result = vec3(0.0).toVar();
    Loop({ start: int(0), end: int(bounces), type: 'int', condition: '<', name: 'j' }, () => {
        const near = float(10.0).toVar();
        const side = vec3(0.0, 1.0, 0.0).toVar();
        const look = (facet, distance) => {
            const speed = dot(facet, inside).toVar();
            const length = distance.sub(dot(facet, place)).div(max(speed, 0.00001)).toVar();
            If(speed.greaterThan(0.00001).and(length.lessThan(near)), () => {
                near.assign(length);
                side.assign(facet);
            });
        };
        look(vec3(0.0, 1.0, 0.0), float(0.291627));
        const around = vec2(1.0, 0.0).toVar();
        Loop({ start: int(0), end: int(8), type: 'int', condition: '<' }, () => {
            const turn = (x, y) => vec2(around.x.mul(x).sub(around.y.mul(y)), around.x.mul(y).add(around.y.mul(x)));
            const facet = (x, y, width, height, distance) => {
                const flat = turn(x, y).mul(width);
                look(vec3(flat.x, height, flat.y).toVar(), float(distance));
            };
            facet(1.000000, 0.000000, 0.566406, 0.824126, 0.415063);
            facet(0.923880, 0.382683, 0.374607, 0.927184, 0.377155);
            facet(0.980785, 0.195090, 0.656059, 0.754710, 0.443863);
            facet(0.831470, 0.555570, 0.656059, 0.754710, 0.443863);
            facet(0.980785, 0.195090, 1.000000, 0.000000, 0.487500);
            facet(0.831470, 0.555570, 1.000000, 0.000000, 0.487500);
            facet(1.000000, 0.000000, 0.653421, -0.756995, 0.220731);
            facet(0.980785, 0.195090, 0.671721, -0.740805, 0.227110);
            facet(0.831470, 0.555570, 0.671721, -0.740805, 0.227110);
            around.assign(turn(0.707107, 0.707107));
        });
        place.addAssign(inside.mul(near));
        result.assign(refract(inside, side.negate(), index));
        If(dot(result, result).greaterThan(0.0), () => { Break(); });
        inside.assign(reflect(inside, side));
        result.assign(inside); // the light that never leaves
    });
    return result;
})();
const material = new THREE.MeshPhysicalNodeMaterial();
const u_studio_texture = textures.u_studio_texture || new THREE.CubeTexture();
const v_local_pos = positionLocal;
const v_local_normal = normalLocal;
const local_eye = mul(modelWorldMatrixInverse, vec4(cameraPosition, 1.0)).xyz;
const gem_red_Light_paths_1 = local_eye;
const gem_red_Light_paths_2 = sub(v_local_pos, gem_red_Light_paths_1);
const gem_red_Light_paths_3 = normalize(gem_red_Light_paths_2);
const gem_red_Light_paths_4 = normalize(v_local_normal);
const gem_red_Light_paths_5 = traceGem(v_local_pos, gem_red_Light_paths_3, gem_red_Light_paths_4, 2.36000, 5.0);
const gem_red_Light_paths = negateOnBackSide(transformDirection(gem_red_Light_paths_5, modelWorldMatrix));
const gem_blue_Light_paths_1 = local_eye;
const gem_blue_Light_paths_2 = sub(v_local_pos, gem_blue_Light_paths_1);
const gem_blue_Light_paths_3 = normalize(gem_blue_Light_paths_2);
const gem_blue_Light_paths_4 = normalize(v_local_normal);
const gem_blue_Light_paths_5 = traceGem(v_local_pos, gem_blue_Light_paths_3, gem_blue_Light_paths_4, 2.48000, 5.0);
const gem_blue_Light_paths = negateOnBackSide(transformDirection(gem_blue_Light_paths_5, modelWorldMatrix));
const gem_green_Light_paths_1 = local_eye;
const gem_green_Light_paths_2 = sub(v_local_pos, gem_green_Light_paths_1);
const gem_green_Light_paths_3 = normalize(gem_green_Light_paths_2);
const gem_green_Light_paths_4 = normalize(v_local_normal);
const gem_green_Light_paths_5 = traceGem(v_local_pos, gem_green_Light_paths_3, gem_green_Light_paths_4, 2.42000, 5.0);
const gem_green_Light_paths = negateOnBackSide(transformDirection(gem_green_Light_paths_5, modelWorldMatrix));
const vec4_Clear = vec4(0.00155, 0.00155, 0.00155, 1.00000).toVar();
const float_Smooth = float(0.020).toVar();
const float_Polish = float(1.000).toVar();
const color_See_red = cubeTexture(u_studio_texture, gem_red_Light_paths, 0.0);
const color_See_green = cubeTexture(u_studio_texture, gem_green_Light_paths, 0.0);
const color_See_blue = cubeTexture(u_studio_texture, gem_blue_Light_paths, 0.0);
const float_Brightness_inB = float(1.100).toVar();
const vec3_Fire = vec3(color_See_red.x, color_See_green.y, color_See_blue.z);
const mul_Brightness = mul(vec3_Fire, float_Brightness_inB);
material.colorNode = vec4_Clear.xyz;
material.emissiveNode = mul_Brightness.xyz;
material.roughnessNode = float_Smooth;
material.clearcoatNode = float_Polish;