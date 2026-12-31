// Generated from src/ of ez-node-shaderlib by its build.mjs. Do not edit.

/**
 * Core of ez-node-shaderlib: assembles the code of a shader from pieces. It knows nothing about litegraph,
 * the renderer or the page, so it also works in Node.
 */
var EZShaderLib = {};

EZShaderLib.CodeLib = {}; // pieces of the glsl functions and operators, by name
EZShaderLib.targets = {}; // languages the code can be written in, by id, see src/targets

// The target of the code that is being generated. Pieces and ShaderConstructor read it to write
// what changes from one target to another. Use withTarget to change it.
EZShaderLib.target = null;

EZShaderLib.withTarget = function(target, callback)
{
    var previous = EZShaderLib.target;
    EZShaderLib.target = target;
    try {
        return callback();
    } finally {
        EZShaderLib.target = previous;
    }
};

// Types of texture
EZShaderLib.COLOR_MAP = 0;
EZShaderLib.NORMAL_MAP = 1;
EZShaderLib.TANGENT_MAP = 2;
EZShaderLib.SPECULAR_MAP = 3;
EZShaderLib.BUMP_MAP = 4;

// The uniforms declared in the code of a shader, as {name: glsl type}
EZShaderLib.getUniforms = function(shader)
{
    var uniforms = {};
    (shader.vertex_code + "\n" + shader.fragment_code).replace(/^\s*uniform (\w+) (\S+);/gm, function(line, type, name){
        uniforms[name] = type;
    });
    return uniforms;
};

// Values of the uniforms that do not depend on the renderer, as {name: number or array}
EZShaderLib.getUniformValues = function(shader)
{
    var types = EZShaderLib.getUniforms(shader);
    var values = {};
    if(types.u_color)
        values.u_color = [1,1,1,1];
    ["u_time", "u_frame_time"].forEach(function(name){
        if(types[name])
            values[name] = 0;
    });
    for(var i in shader.globals){
        var global = shader.globals[i];
        if(types[global.name])
            values[global.name] = EZShaderLib.getGlobalValue(global);
    }
    return values;
};

// Current value of one of the globals of a shader. The colors and the panels give the numbers as text.
EZShaderLib.getGlobalValue = function(global)
{
    var value = global.getValue();
    return Array.isArray(value) ? value.map(Number) : Number(value);
};

// The code is indexed by this hash and written in its order, so changing it changes the generated shaders
function hashString(s)
{
    var hash = 0;
    for(var i = 0; i < s.length; i++){
        hash = ((hash << 5) - hash) + s.charCodeAt(i);
        hash |= 0; // Convert to 32bit integer
    }
    return hash;
}

/**
 * Created by vik on 26/01/2015.
 */


CodePiece.VERTEX = 1;
CodePiece.FRAGMENT = 2;
CodePiece.BOTH = 3;
CodePiece.ORDER_MODIFIER = 0;
function CodePiece(order)
{
    this.header = {}; // map for custom uniforms or variants
    this.body_hash = {}; // body hashmap
    //this.body_ids = []; // body ids sorted  by insert order
    this.includes = {}; // map for standard uniforms
    this.scope = "";
    this.order = typeof order !== 'undefined' ? order : Number.MAX_VALUE;
    this.order -= CodePiece.ORDER_MODIFIER;
}

//CodePiece.prototype.getBodyIds = function()
//{
//    return this.body_ids;
//};

CodePiece.prototype.getBody = function()
{
    return this.body_hash;
};


CodePiece.prototype.setPartialBody = function(s, other_order, id)
{
    s = s || "";
    if(s != ""){
        id = id || hashString(s);
        var new_order = typeof other_order !== 'undefined' ? other_order : this.order;
        if(this.body_hash[id] !== undefined) {
            if(this.body_hash[id].order > new_order){
                return [s, other_order];
            }
        }  else {
            return [s, other_order];
        }
    }
    return null;
};


CodePiece.prototype.setBody = function(s, other_order , id)
{
    var body_item;
    s = s || "";
    if(s !== ""){
        id = id || hashString(s);
        body_item = this.body_hash[id];
        other_order = typeof other_order !== 'undefined' ? other_order : this.order;
        if(body_item !== undefined){
            if(body_item.order > other_order){
                body_item.order = other_order;
            }
        }  else {
            this.body_hash[id] = {"str":s, order:other_order}; // we save the order
            //this.body_ids.unshift(id);
        }
       // console.log("str:"+ s + " new_order:"+this.body_hash[id].order+" old_order:"+old_order);
    }
};

CodePiece.prototype.getHeader = function()
{
    return this.header;
};

CodePiece.prototype.setHeaderFromHashMap = function(map)
{
    var objKeys = Object.keys(map);
    var id;
    for (var i = 0, l = objKeys.length; i < l; i++) {
        id = objKeys[i];
        this.header[id] = map[id];
    }
};

CodePiece.prototype.setHeaderFromMap = function(map)
{
    var objKeys = Object.keys(map);
    var s;
    for (var i = 0, l = objKeys.length; i < l; i++) {
        s = objKeys[i];
        this.header[hashString(s)] = s;
    }

};

CodePiece.prototype.addHeaderLine = function(s)
{
    var k = hashString(s);
    this.header[k] = s;
};


// format needs to be {a:smth , b: smth};
CodePiece.prototype.setIncludesFromHashMap = function(map)
{
    var objKeys = Object.keys(map);
    var id;
    for (var i = 0, l = objKeys.length; i < l; i++) {
        id = objKeys[i];
        this.includes[id] = map[id];
    }


};

// format needs to be {a:smth , b: smth};
CodePiece.prototype.setIncludesFromMap = function(map)
{
    var objKeys = Object.keys(map);
    var s;
    for (var i = 0, l = objKeys.length; i < l; i++) {
        s = objKeys[i];
        this.includes[hashString(s)] = s;
    }

};

CodePiece.prototype.isLineIncluded = function(s)
{
    var id = ""+hashString(s);
    return this.includes.hasOwnProperty(id);
};

// fragment or vertex
CodePiece.prototype.setScope = function(scope)
{
   this.scope = scope;
};

CodePiece.prototype.merge = function (input_code)
{

    var body_hash = input_code.getBody();
    var objKeys = Object.keys(body_hash);
    var id;
    var order;
    for (var i = 0, l = objKeys.length; i < l; i++) {
        id = objKeys[i];
        order = body_hash[id].order;
        order = typeof order !== 'undefined' ? order : input_code.order;
        this.setBody( body_hash[id].str, order, id);
    }

    this.setHeaderFromHashMap(input_code.getHeader());
    this.setIncludesFromHashMap(input_code.includes);

};

CodePiece.prototype.partialMerge = function (input_code)
{
    //this.setBody( input_code.getBody().concat(this.body) );


    var body_hash = input_code.getBody();
    var map = {};
    var objKeys = Object.keys(body_hash);
    var id;
    var order;
    for (var i = 0, l = objKeys.length; i < l; i++) {
        id = objKeys[i];
        order = body_hash[id].order;
        order = typeof order !== 'undefined' ? order : input_code.order;
        var arr = this.setPartialBody(body_hash[id].str, order, id);
        if(arr !== null){
            map[arr[0]] = arr[1];
        }
    }

    this.setHeaderFromHashMap(input_code.getHeader());
    this.setIncludesFromHashMap(input_code.includes);

    return map;
};

CodePiece.prototype.clone = function()
{
//    var cloned = new CodePiece();
//    cloned.header = JSON.parse(JSON.stringify(this.header)); // map for custom uniforms or variants
//    cloned.body_hash = JSON.parse(JSON.stringify(this.body_hash)); // body hashmap
//    //cloned.body_ids =  this.body_ids.slice(0);; // body ids sorted  by insert order
//    cloned.includes = JSON.parse(JSON.stringify(this.includes)); // map for standard uniforms
//    cloned.scope = this.scope;
//    return cloned;
    return this;
};


CodePiece.prototype.isCodeUsed = function() {
    return Object.keys(this.getBody()).length  > 0 || Object.keys(this.getHeader()).length  > 0;
}

/**
 * Created by vik on 26/01/2015.
 */




function ShaderCode(vertex, fragment, out_var)
{
    this.vertex = vertex || new CodePiece();
    this.fragment = fragment || new CodePiece();
    this.output_var = out_var || "";
}

ShaderCode.prototype.getOutputVar = function()
{
    return this.output_var;
};

ShaderCode.prototype.setOrder = function(order)
{
    this.order = order;
    this.vertex.order = this.order;
    this.fragment.order = this.order;
};


ShaderCode.prototype.merge = function (other_code)
{
    if(other_code === EZShaderLib.EMPTY_CODE || this === EZShaderLib.EMPTY_CODE)
        return;
    this.vertex.merge(other_code.vertex);
    this.fragment.merge(other_code.fragment);

};

ShaderCode.prototype.partialMerge = function (other_code)
{
    if(other_code === EZShaderLib.EMPTY_CODE || this === EZShaderLib.EMPTY_CODE)
        return ["", ""];
    var vertex_remainder_map = this.vertex.partialMerge(other_code.vertex);
    var fragment_remainder_map = this.fragment.partialMerge(other_code.fragment);

    var vertex_str = this.getCodeStringFromMap(vertex_remainder_map);
    var frag_str = this.getCodeStringFromMap(fragment_remainder_map);
    return [vertex_str, frag_str];

};



ShaderCode.prototype.clone = function ()
{
    var vertex = this.vertex.clone();
    var fragment = this.fragment.clone();
    var cloned = new ShaderCode(vertex,fragment,this.output_var);
    cloned.order = this.order;
    return cloned;
};


ShaderCode.prototype.sortMapByValue = function (map)
{
    var tupleArray = [];
    for (var key in map) tupleArray.push([key, map[key]]);
    tupleArray.sort(function (a, b) { return a[1] - b[1] });
    return tupleArray;
}

ShaderCode.prototype.getCodeStringFromMap = function (map)
{
    var r = "";
    var sorted_map = this.sortMapByValue(map);
    for(var i in sorted_map)
        r += "         "+sorted_map[i][0];
    return r;
}


EZShaderLib.EMPTY_CODE = new ShaderCode();

var ShaderConstructor = {};

function sortMapByValue(map)
{
    var tupleArray = [];
    for (var key in map) tupleArray.push([key, map[key]]);
    tupleArray.sort(function (a, b) { return a[1].order - b[1].order });
    return tupleArray;
}

// codes it's [vertex, fragment]
ShaderConstructor.createShader = function (properties , albedo,normal,emission,specular,gloss,alpha,alphaclip, refraction, offset) {

    // the code of every input is gathered in albedo, and nothing can be merged into the shared EMPTY_CODE
    if(albedo === EZShaderLib.EMPTY_CODE)
        albedo = new ShaderCode();

    albedo.merge(normal);
    albedo.merge(emission);
    albedo.merge(specular);
    albedo.merge(gloss);
    albedo.merge(alpha);
    albedo.merge(alphaclip);
    albedo.merge(refraction);
    albedo.merge(offset);


    var vertex_code = this.createVertexCode(properties ,albedo,normal,emission,specular,gloss,alpha,alphaclip, refraction, offset);
    var fragment_code = this.createFragmentCode(properties ,albedo,normal,emission,specular,gloss,alpha,alphaclip, refraction, offset);

    var shader = {};
    shader.vertex_code = vertex_code;
    shader.fragment_code = fragment_code;
    return shader;
}

ShaderConstructor.createVertexCode = function (properties ,albedo,normal,emission,specular,gloss,alpha,alphaclip, refraction, offset) {

    var t = EZShaderLib.target;

    // header
    var r = t.vertex_header+
        t.attribute+" vec3 "+t.position+";\n"+
        t.attribute+" vec3 "+t.normal+";\n"+
        t.attribute+" vec2 "+t.uv+";\n";
    if (albedo.vertex.isLineIncluded("v_coord"))
        r += t.vertex_varying+" vec2 v_coord;\n";
    //if (includes["v_normal"] || normal != EZShaderLib.EMPTY_CODE)
        r += t.vertex_varying+" vec3 v_normal;\n";

    r += t.vertex_varying+" vec3 v_pos;\n";
    if (albedo.vertex.isLineIncluded("u_time"))
        r += "uniform float u_time;\n";
    if (albedo.vertex.isLineIncluded("u_frame_time"))
        r += "uniform float u_frame_time;\n";
    //if (includes["u_eye"])
        r += "uniform vec3 "+t.eye+";\n";
    r += t.matrices;
    r += "uniform vec3 u_light_dir;\n";
    r += "uniform vec4 u_light_color;\n";
    r += "uniform float u_alpha_threshold;\n";

    var h = albedo.vertex.getHeader();
    for(var id in h)
        r += h[id];


    // body
    r += "void main() {\n";
    if (albedo.vertex.isLineIncluded("v_coord"))
        r += "      v_coord = "+t.uv+";\n";
    r += "      v_normal = ("+t.model+" * vec4("+t.normal+", 0.0)).xyz;\n";
    r += "      vec3 pos = "+t.position+";\n";
    if (albedo.vertex.isLineIncluded("depth")){
        r += "      vec4 pos4 = ("+t.model+" * vec4(pos,1.0));\n";
        r += "      float depth = pos4.z / pos4.w;\n";
    }

    if (albedo.vertex.isLineIncluded("view_dir"))
        r += "      vec3 view_dir = normalize(v_pos - "+t.eye+");\n" +
             "      vec3 light_dir = normalize(u_light_dir);\n" +
            "      vec3 half_dir = normalize(view_dir + light_dir);\n";

    var body_hash = albedo.vertex.getBody();
    var sorted_map = sortMapByValue(body_hash);
    for(var i in sorted_map){
        r += "      "+sorted_map[i][1].str;
        //console.log(sorted_map[i][1].str +" "+    sorted_map[i][1].order);
    }

    if(offset.getOutputVar()){
        r += "      pos += "+t.normal+" * "+offset.getOutputVar()+";\n";
    }



    //if (includes["v_pos"])
    r += "      v_pos = ("+t.model+" * vec4(pos,1.0)).xyz;\n";
    r += "      gl_Position = "+t.mvp+" * vec4(pos,1.0);\n"+
        "}\n";

    return r;
}

ShaderConstructor.createFragmentCode = function (properties, albedo,normal,emission,specular,gloss,alpha,alphaclip, refraction, offset) {

    var t = EZShaderLib.target;

    var has_gloss = gloss.fragment.isCodeUsed();
    var has_albedo = albedo.fragment.isCodeUsed();
    var has_normal = normal.fragment.isCodeUsed();
    var has_specular = specular.fragment.isCodeUsed();
    var has_emission = emission.fragment.isCodeUsed();
    var has_gloss = gloss.fragment.isCodeUsed();
    var has_alpha = alpha.fragment.isCodeUsed();
    var has_alphaclip = alphaclip.fragment.isCodeUsed();
    var has_refraction = refraction.fragment.isCodeUsed();


//    var includes = albedo.fragment.includes;
//    for (var line in albedo.fragment.includes) { includes[line] = 1; }
//    for (var line in normal.fragment.includes) { includes[line] = 1; }
//    for (var line in emission.fragment.includes) { includes[line] = 1; }
//    for (var line in specular.fragment.includes) { includes[line] = 1; }
//    for (var line in gloss.fragment.includes) { includes[line] = 1; }
//    for (var line in alpha.fragment.includes) { includes[line] = 1; }
//    for (var line in offset.fragment.includes) { includes[line] = 1; }
    if(albedo.fragment !== EZShaderLib.EMPTY_CODE.fragment)
        albedo.fragment.addHeaderLine("uniform samplerCube u_cube_default_texture;\n");



    // header
    var r = t.fragment_header;
    if (albedo.fragment.isLineIncluded("v_coord"))
        r += t.fragment_varying+" vec2 v_coord;\n";
    //if (includes["v_normal"] || normal != EZShaderLib.EMPTY_CODE )
        r += t.fragment_varying+" vec3 v_normal;\n";
    //if (includes["v_pos"])
        r += t.fragment_varying+" vec3 v_pos;\n";
    if (albedo.fragment.isLineIncluded("u_time"))
        r += "uniform float u_time;\n";
    if (albedo.fragment.isLineIncluded("u_frame_time"))
        r += "uniform float u_frame_time;\n";
    //if (includes["u_eye"])
        r += "uniform vec3 "+t.eye+";\n";
    r += "uniform vec4 u_color;\n";
    r += "uniform vec3 u_light_dir;\n";
    r += "uniform vec4 u_light_color;\n";
    r += "uniform float u_alpha_threshold;\n";
    var h = albedo.fragment.getHeader();
    for(var id in h)
        r += h[id];

    // http://www.thetenthplanet.de/archives/1180
    if(albedo.fragment.isLineIncluded("TBN")) {
        r+= "\nmat3 computeTBN(){\n" +
            "      vec3 dp1 = dFdx( v_pos );\n" +
            "      vec3 dp2 = dFdy( v_pos );\n" +
            "      vec2 duv1 = dFdx( v_coord );\n" +
            "      vec2 duv2 = dFdy( v_coord );\n" +
            "      vec3 dp2perp = cross( dp2, v_normal );\n" +
            "      vec3 dp1perp = cross( v_normal, dp1 );\n" +
            "      vec3 tangent = dp2perp * duv1.x + dp1perp * duv2.x;\n" +
            "      vec3 binormal = dp2perp * duv1.y + dp1perp * duv2.y;\n" +
            "      float invmax = inversesqrt( max( dot(tangent,tangent), dot(binormal,binormal) ) );\n" +
            "      return mat3( tangent * invmax, binormal * invmax, v_normal );\n" +
            "}\n\n";
    }

    r += "void main() {\n";
    r += "      vec3 normal = normalize(v_normal);\n";

    if (albedo.fragment.isLineIncluded("depth"))
        r += "      float depth = gl_FragCoord.z / gl_FragCoord.w;\n";


    //if (albedo.fragment.isLineIncluded("view_dir"))
    r += "      vec3 view_dir = normalize(v_pos - "+t.eye+");\n";
    // constans for light
    r +="      vec3 light_dir = normalize(u_light_dir);\n" +
        "      vec3 half_dir = normalize(view_dir + light_dir);\n";



    if(albedo.fragment.isLineIncluded("TBN")){
        // http://www.thetenthplanet.de/archives/1180
        r+= "      mat3 TBN = computeTBN();\n";
    }



    var body_hash = albedo.fragment.getBody();
    var sorted_map = sortMapByValue(body_hash);
    for(var i in sorted_map){
        r += "      "+sorted_map[i][1].str;
    }

    if(has_alphaclip) {
        r += "       if ("+alphaclip.getOutputVar()+" < u_alpha_threshold)\n" +
            "      {\n" +
            "           discard;\n" +
            "      }\n";
    }


    if(!has_specular) {
        r += "      float specular_intensity = 1.0;\n";
    } else {
        r +="      float specular_intensity = "+specular.getOutputVar()+";\n";
    }

    if( !has_gloss) {
        r += "      float gloss = 1.0;\n";
    } else{
        r +="      float gloss = "+gloss.getOutputVar()+";\n";
    }


    // diffuse light
    var diffuse_color = albedo.getOutputVar() ? albedo.getOutputVar()+".xyz" : "vec3(1.0)"; // white if there is no albedo
    r +="      vec3 diffuse_color = "+diffuse_color+";\n" +
        "      float lambertian = max(dot(light_dir,normal), 0.0);\n" +
        "      vec3 diffuse_light = lambertian * vec3(1.0);\n"; // vec3(1.0) is the light color

    //ambient light
    r +="      float ambient_intensity = 0.2;\n" +
        "      vec3 ambient_light =  vec3(1.0) * ambient_intensity;\n";


    //specular color
    r +="      vec3 reflect_dir = reflect(light_dir, normal);\n" +
        "      float spec_angle = max(dot(reflect_dir, view_dir), 0.0);\n" +
        "      float specular_light = pow(spec_angle, gloss) * specular_intensity;\n" +
        "      vec3 specular_color = u_light_color.xyz * specular_light;\n"; // vec3(1.0) is the light color

//    // reflections
//    r +="      vec3 reflected_vector2 = reflect(view_dir,normal);\n" +
//        "      float fresnel_dot = dot(normal, -view_dir);\n" +
//        "      vec4 env_color = textureCube(u_cube_default_texture, reflected_vector2);\n" +
//        "      float w = pow( 1.0 - clamp(0.0,fresnel_dot,1.0), 5.0);\n" +
//        "      vec4 reflection_color = env_color * w;\n";

    if(has_refraction){
        r += "      vec3 refraction_vec = refract(view_dir,normal, 1.0 / "+refraction.getOutputVar()+");\n" +
             "      vec3 refraction_color = "+t.sampleCube("u_cube_default_texture", "refraction_vec")+".xyz;\n";
    } else {
        r += "      vec3 refraction_color = vec3(0.0);\n";
    }
    // emission color
    if( !has_emission){
        r += "      vec3 emission = vec3(0.0);\n";
    } else {
        r +="      vec3 emission = "+emission.getOutputVar()+".xyz;\n";
    }

//    // specular light
//    r +="      vec3 pixel_normal_ws = normal;\n" +
//        "      vec3 reflected_vector = reflect(view_dir,pixel_normal_ws);\n" +
//        "      vec4 specular_color = textureCube(u_cube_default_texture, reflected_vector);\n" +
//        "      float w = pow( 1.0 - max(0.0, dot(normal, -view_dir)), 2.0);\n" +
//
//        "      vec3 ambient_light = ambient_color * ("+albedo.getOutputVar()+").xyz;\n" +
//        "      vec3 diffuse_reflection = lambertian *("+albedo.getOutputVar()+").xyz;\n" +
//        "      vec3 specular_reflection =   mix( diffuse_reflection, vec3(1.0), w) ;\n"; // vec3(1.0 is the light color)
    //specular_color * specular * specular_intensity

    var alpha_value = has_alpha ? alpha.getOutputVar() : "1.0";

    r +="      "+t.output+" = vec4( emission + refraction_color +"+ /*reflection_color.xyz +*/ " specular_color + (ambient_light + diffuse_light) * diffuse_color, "+ alpha_value +" );\n" +
        "}";

    return r;
}

function P1ParamFunc (type, name) {
    this.type = type;
    this.name = name;
    this.id = "1paramfunc";
    this.includes = {};
}

P1ParamFunc.prototype.getVertexCode = function (out_var, a, scope, out_type) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = (out_type || this.type)+" " +out_var+" = "+this.name+"("+a+");\n";
        return code;
    }
    return "";
}

P1ParamFunc.prototype.getFragmentCode = function (out_var, a, scope, out_type) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = (out_type || this.type)+" " +out_var+" = "+this.name+"("+a+");\n";
        return code;
    }
    return "";
}


/**
 * @param {out_var} name of the output var
 *  @param {a} value a in the function
 *  @param {b} value a in the function
 *  @param {scope} either CodePiece.BOTH CodePiece.FRAGMENT CodePiece.VERTEX
 *  @param {out_type} in case the output var type has to be defined in run time example "vec3"
 */
P1ParamFunc.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var a = params.a;
    var scope = params.scope;
    var out_type = params.out_type;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var, a, scope, out_type));
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, a, scope, out_type));
    fragment.setIncludesFromMap(this.includes );

    return new ShaderCode(vertex, fragment, out_var);
}

// https://www.khronos.org/files/webgl/webgl-reference-card-1_0.pdf
// undefined means T
EZShaderLib.CodeLib["length"] = new P1ParamFunc ("float", "length");
EZShaderLib.CodeLib["exp2"] = new P1ParamFunc (undefined, "exp2");
EZShaderLib.CodeLib["sin"] = new P1ParamFunc (undefined, "sin");
EZShaderLib.CodeLib["normalize"] = new P1ParamFunc (undefined, "normalize");
EZShaderLib.CodeLib["cos"] = new P1ParamFunc (undefined, "cos");
EZShaderLib.CodeLib["tan"] = new P1ParamFunc (undefined, "tan");
EZShaderLib.CodeLib["asin"] = new P1ParamFunc (undefined, "asin");
EZShaderLib.CodeLib["acos"] = new P1ParamFunc (undefined, "acos");
EZShaderLib.CodeLib["atan"] = new P1ParamFunc (undefined, "atan");
EZShaderLib.CodeLib["abs"] = new P1ParamFunc (undefined, "abs");
EZShaderLib.CodeLib["sign"] = new P1ParamFunc (undefined, "sign");
EZShaderLib.CodeLib["floor"] = new P1ParamFunc (undefined, "floor");
EZShaderLib.CodeLib["ceil"] = new P1ParamFunc (undefined, "ceil");
EZShaderLib.CodeLib["fract"] = new P1ParamFunc (undefined, "fract");

// object representing glsl 2 param function
function P2ParamFunc (type, name) {
    this.type = type;
    this.name = name;
    this.id = "2paramfunc";
    this.includes = {};
}

P2ParamFunc.prototype.getVertexCode = function (out_var, a, b, scope, out_type) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = (out_type || this.type)+" " +out_var+" = "+this.name+"("+a+","+b+");\n";
        return code;
    }
    return "";
}

P2ParamFunc.prototype.getFragmentCode = function (out_var, a, b, scope, out_type) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = (out_type || this.type)+" " +out_var+" = "+this.name+"("+a+","+b+");\n";
        return code;
    }
    return "";
}

/**
 * Run N steps (cycles) of the graph
 * @param {out_var} name of the output var
 *  @param {a} value a in the function
 *  @param {b} value a in the function
 *  @param {scope} either CodePiece.BOTH CodePiece.FRAGMENT CodePiece.VERTEX
 *  @param {out_type} in case the output var type has to be defined in run time example "vec3"
 */
P2ParamFunc.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var a = params.a;
    var b = params.b;
    var scope = params.scope;
    var out_type = params.out_type;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var, a, b, scope, out_type));
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, a, b, scope, out_type));
    fragment.setIncludesFromMap(this.includes );

    return new ShaderCode(vertex, fragment, out_var);
}

// https://www.khronos.org/files/webgl/webgl-reference-card-1_0.pdf
// undefined means T
EZShaderLib.CodeLib["distance"] = new P2ParamFunc ("float", "distance");
EZShaderLib.CodeLib["dot"] = new P2ParamFunc ("float", "dot");
EZShaderLib.CodeLib["cross"] = new P2ParamFunc ("vec3", "cross");
EZShaderLib.CodeLib["reflect"] = new P2ParamFunc (undefined, "reflect");
EZShaderLib.CodeLib["mod"] = new P2ParamFunc (undefined, "mod");
EZShaderLib.CodeLib["min"] = new P2ParamFunc (undefined, "min");
EZShaderLib.CodeLib["max"] = new P2ParamFunc (undefined, "max");
EZShaderLib.CodeLib["step"] = new P2ParamFunc (undefined, "step");
EZShaderLib.CodeLib["pow"] = new P2ParamFunc (undefined, "pow");

// object representing glsl 2 param function
function P3ParamFunc (type, name) {
    this.type = type;
    this.name = name;
    this.id = "3paramfunc";
    this.includes = {};
}

P3ParamFunc.prototype.getVertexCode = function (out_var, a, b, c, scope, out_type) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = (out_type || this.type)+" " +out_var+" = "+this.name+"("+a+","+b+","+c+");\n";
        return code;
    }
    return "";
}

P3ParamFunc.prototype.getFragmentCode = function (out_var, a, b, c, scope, out_type) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = (out_type || this.type)+" " +out_var+" = "+this.name+"("+a+","+b+","+c+");\n";
        return code;
    }
    return "";
}

/**
 * Run N steps (cycles) of the graph
 * @param {out_var} name of the output var
 *  @param {a} value a in the function
 *  @param {b} value a in the function
 *  @param {scope} either CodePiece.BOTH CodePiece.FRAGMENT CodePiece.VERTEX
 *  @param {out_type} in case the output var type has to be defined in run time example "vec3"
 */
P3ParamFunc.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var a = params.a;
    var b = params.b;
    var c = params.c;
    var scope = params.scope;
    var out_type = params.out_type;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var, a, b, c, scope, out_type));
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, a, b, c, scope, out_type));
    fragment.setIncludesFromMap(this.includes );

    return new ShaderCode(vertex, fragment, out_var);
}

// https://www.khronos.org/files/webgl/webgl-reference-card-1_0.pdf
// undefined means T
EZShaderLib.CodeLib["distance"] = new P3ParamFunc ("float", "distance");
EZShaderLib.CodeLib["refract"] = new P3ParamFunc (undefined, "refract");
EZShaderLib.CodeLib["mix"] = new P3ParamFunc (undefined, "mix");
EZShaderLib.CodeLib["smoothstep"] = new P3ParamFunc (undefined, "smoothstep");
EZShaderLib.CodeLib["clamp"] = new P3ParamFunc (undefined, "clamp");

function PConstant (type, name) {
    this.type = type;
    this.name = name;
    this.id = "constant";
    this.includes = {u_model: 1, a_normal: 1, v_normal: 1};
}

PConstant.prototype.getVertexCode = function (output_var, value, scope) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = this.type+" " +output_var+" = "+value+";\n";
        return code;
    }
    return "";
}

PConstant.prototype.getFragmentCode = function (output_var, value, scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = this.type+" " +output_var+" = "+value+";\n";
        return code;
    }
    return "";
}


PConstant.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var a = params.a;
    var is_global = params.hasOwnProperty("is_global") ? params.is_global : false;
    var scope = params.scope;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var vertex = new CodePiece(order);
    var fragment = new CodePiece(order);
    if(!is_global){
        vertex.setBody(this.getVertexCode(out_var, a, scope));
        fragment.setBody(this.getFragmentCode(out_var, a, scope));
    } else {
        var id = {};
        var s = "uniform "+this.type+" " +out_var+";\n";
        id[s] = 1;
        vertex.setHeaderFromMap(id);
        fragment.setHeaderFromMap(id);
    }
    fragment.setIncludesFromMap(this.includes );
    vertex.setIncludesFromMap(this.includes);

    return new ShaderCode(vertex, fragment, out_var);
}

PConstant.prototype.setType = function (t) {
    this.type = t;
}

var PCameraToPixelWS = {};

PCameraToPixelWS.id = "view_dir";
PCameraToPixelWS.includes = {v_pos:1, u_eye: 1, camera_to_pixel_ws:1};

PCameraToPixelWS.getVertexCode = function (order) {
    var vertex = new CodePiece(order);
    vertex.setIncludesFromMap(PCameraToPixelWS.includes);
    return vertex;
}

PCameraToPixelWS.getFragmentCode = function (order) {
    var fragment = new CodePiece(order);
    fragment.setBody("");
    fragment.setIncludesFromMap(PCameraToPixelWS.includes);
    return fragment;
}


PCameraToPixelWS.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var fragment = this.getFragmentCode(order);
    var vertex = this.getVertexCode(order);

    return new ShaderCode(vertex, fragment, "view_dir");
}

var PDepth = {};

PDepth.id = "depth";
PDepth.includes = {depth:1, v_pos:1};
PDepth.already_included = false; // TODO add multiple times same line

PDepth.getVertexCode = function (order) {
    var vertex = new CodePiece(order);
    vertex.setIncludesFromMap(PDepth.includes);
    return vertex;
}

PDepth.getFragmentCode = function (order) {
    var fragment = new CodePiece(order);
    fragment.setIncludesFromMap(PDepth.includes);
    return fragment;
}

PDepth.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var fragment = this.getFragmentCode(order);
    var vertex = this.getVertexCode(order);
    return new ShaderCode(vertex, fragment, "depth");
}

var PPixelNormalWS = {};

PPixelNormalWS.id = "pixel_normal_ws";
PPixelNormalWS.includes = {u_model: 1, a_normal: 1, v_normal: 1};

PPixelNormalWS.getVertexCode = function () {
    return "";
}

PPixelNormalWS.getFragmentCode = function () {
    var code = "vec3 pixel_normal_ws = normal;\n";
    return code;
}


PPixelNormalWS.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode());
    vertex.setIncludesFromMap(PPixelNormalWS.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode());
    fragment.setIncludesFromMap(PPixelNormalWS.includes);

    return new ShaderCode(vertex, fragment, "pixel_normal_ws");
}

// object representing glsl 2 param function
function PReflected () {
    this.id = "reflected_vector";
    this.includes = {v_pos:1, v_normal:1, u_eye: 1, v_coord:1, camera_to_pixel_ws:1};
}

PReflected.prototype.getVertexCode = function () {
    return "";
}

PReflected.prototype.getFragmentCode = function () {
    return  "vec3 pixel_normal_ws = normal;\n" +
            "      vec3 reflected_vector = reflect(view_dir,pixel_normal_ws);\n";
}

/**
 * @param {out_var} name of the output var
 *  @param {a} value a in the function
 *  @param {b} value a in the function
 *  @param {scope} either CodePiece.BOTH CodePiece.FRAGMENT CodePiece.VERTEX
 *  @param {out_type} in case the output var type has to be defined in run time example "vec3"
 */
PReflected.prototype.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode());
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode());
    fragment.setIncludesFromMap(this.includes );

    return new ShaderCode(vertex, fragment, "reflected_vector");
}

var PUVs = {};

PUVs.id = "uvs";
PUVs.includes = { v_coord: 1};
PUVs.already_included = false; // TODO add multiple times same line

PUVs.getVertexCode = function (out_var, utiling, vtiling, scope) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH) {
        return "vec2 " + out_var + " = v_coord * vec2(" + utiling + "," + vtiling + ");\n";
    }
    return "";
}

PUVs.getFragmentCode = function (out_var, utiling, vtiling, scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH) {
        return "vec2 " + out_var + " = v_coord * vec2(" + utiling + "," + vtiling + ");\n";
    }
    return "";
}


PUVs.getCode = function (params) {
    var out_var = params.out_var;
    var utiling = params.utiling || "1.000";
    var vtiling = params.vtiling || "1.000";
    var scope = params.scope;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var uvs_modified = (utiling !== "1.000" ||  vtiling !== "1.000");

    var fragment = new CodePiece(order);
    if(uvs_modified)
        fragment.setBody(this.getFragmentCode(out_var, utiling, vtiling, scope));
    fragment.setIncludesFromMap(PUVs.includes);

    var vertex = new CodePiece(order);
    if(uvs_modified)
        vertex.setBody(this.getVertexCode(out_var, utiling, vtiling, scope));
    vertex.setIncludesFromMap(PUVs.includes);


    return new ShaderCode(vertex, fragment, uvs_modified ? out_var : "v_coord");
}

function PVecToVec () {
    this.id = "vec_to_vec";
    this.includes = {};
}


PVecToVec.prototype.getCastedVar = function(output_var, out_type, in_type, value) {


    var out_vec =parseInt(out_type.slice(-1));
    var in_vec = parseInt(in_type.slice(-1));
    if( isNaN(out_vec))
        out_vec = 1;
    if( isNaN(in_vec))
        in_vec = 1;

    if(in_vec > out_vec){
        if(out_type == "float")
            return value +".x;\n";
        if(out_type == "vec2")
            return value +".xy;\n";
        if(out_type == "vec3")
            return value +".xyz;\n";
        if(out_type == "vec4")
            return value +".xyzw;\n";
    } else {
        var r = out_type +"("+value;
        for(var i = 0; i < (out_vec - in_vec); ++i){
            r +=", 0.0";
        }
        r +=");\n";
        return r;
    }



}

PVecToVec.prototype.getVertexCode = function (output_var, out_type, in_type, value, scope) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = out_type+" " +output_var+" = " + this.getCastedVar(output_var, out_type, in_type, value);
        return code;
    }
    return "";
}

PVecToVec.prototype.getFragmentCode = function (output_var, out_type, in_type, value, scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = out_type+" " +output_var+" = " + this.getCastedVar(output_var, out_type, in_type, value);
        return code;
    }
    return "";
}


PVecToVec.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var in_type = params.in_type;
    var out_type = params.out_type;
    var a = params.a;
    var scope = params.scope;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;


    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var, out_type, in_type, a, scope));
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, out_type, in_type, a, scope));
    fragment.setIncludesFromMap(this.includes );

    return new ShaderCode(vertex, fragment, out_var);
}

var PVertexPosWS = {};

PVertexPosWS.id = "cameratopixelws";
PVertexPosWS.includes = {v_pos:1, u_eye: 1};
PVertexPosWS.already_included = false; // TODO add multiple times same line

PVertexPosWS.getVertexCode = function (order) {
    var vertex = new CodePiece(order);
    vertex.setIncludesFromMap(PVertexPosWS.includes);
    return vertex;
}

PVertexPosWS.getFragmentCode = function (order) {
    var fragment = new CodePiece(order);
    fragment.setIncludesFromMap(PVertexPosWS.includes);
    return fragment;
}

PVertexPosWS.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var fragment = this.getFragmentCode(order);
    var vertex = this.getVertexCode(order);
    return new ShaderCode(vertex, fragment, "v_pos");
}

var PFrameTime = {};

PFrameTime.id = "frame_time";
PFrameTime.includes = {u_frame_time:1};


PFrameTime.getVertexCode = function () {
    return "";
}

PFrameTime.getFragmentCode = function () {
    return "";
}


PFrameTime.getCode = function (params) {
    var scope = params.scope;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var fragment = new CodePiece(order);
    fragment.setIncludesFromMap(PFrameTime.includes);

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode());
    vertex.setIncludesFromMap(PFrameTime.includes);

    return new ShaderCode(vertex, fragment, "u_frame_time");
}

function PIf () {
    this.id = "if";
    this.includes = {};
}

PIf.prototype.getVertexCode = function (out_type, out_var, a,b,gt,lt,eq,gt_out,lt_out,eq_out,scope) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        gt = gt ? gt +"" : "";
        lt = lt ? lt +"" : "";
        eq = eq ? eq +"" : "";
        gt_out = gt_out ? "         "+out_var+" = " + gt_out +";\n" : "";
        lt_out = lt_out ? "         "+out_var+" = " + lt_out +";\n" : "";
        eq_out = eq_out ? "         "+out_var+" = " + eq_out +";\n" : "";
        var code = out_type+" " +out_var+";\n" +
            "      if("+ a+" > "+ b+")\n" +
            "      {\n" +
            ""+gt+"" +
            gt_out  +
            "      } else if ("+ a+" < "+ b+"){\n" +
            ""+lt+"" +
            lt_out  +
            "      } else {\n" +
            ""+eq+"" +
            eq_out  +
            "      }\n";
        return code;
    }
    return "";
}

PIf.prototype.getFragmentCode = function (out_type, out_var, a,b,gt,lt,eq,gt_out,lt_out,eq_out,scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        gt = gt ? gt +"" : "";
        lt = lt ? lt +"" : "";
        eq = eq ? eq +"" : "";
        gt_out = gt_out ? "         "+out_var+" = " + gt_out +";\n" : "";
        lt_out = lt_out ? "         "+out_var+" = " + lt_out +";\n" : "";
        eq_out = eq_out ? "         "+out_var+" = " + eq_out +";\n" : "";
        var code = out_type+" " +out_var+";\n" +
            "      if("+ a+" > "+ b+")\n" +
            "      {\n" +
            ""+gt+"" +
            gt_out  +
            "      } else if ("+ a+" < "+ b+"){\n" +
            ""+lt+"" +
            lt_out  +
            "      } else {\n" +
            ""+eq+"" +
            eq_out  +
            "      }\n";
        return code;
    }
    return "";
}


PIf.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var out_type = params.out_type;
    var a = params.a;
    var b = params.b;
    var gt = params.gt;
    var lt = params.lt;
    var eq = params.eq;
    var gt_out = params.gt_out;
    var lt_out = params.lt_out;
    var eq_out = params.eq_out;
    var scope = params.scope;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_type, out_var, a,b,gt,lt,eq,gt_out,lt_out,eq_out, scope));
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_type, out_var, a,b,gt,lt,eq,gt_out,lt_out,eq_out,scope));
    fragment.setIncludesFromMap(this.includes );

    return new ShaderCode(vertex, fragment, out_var);
}

// object representing glsl 2 param function
function POperation (type, op) {
    this.type = type;
    this.op = op;
    this.id = "operation";
    this.includes = {};
}

POperation.prototype.getVertexCode = function (out_var, a, b, scope, out_type) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = (out_type || this.type)+" " +out_var+" = "+a+" "+this.op+" "+b+";\n";
        return code;
    }
    return "";
}

POperation.prototype.getFragmentCode = function (out_var, a, b, scope, out_type) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = (out_type || this.type)+" " +out_var+" = "+a+" "+this.op+" "+b+";\n";
        return code;
    }
    return "";
}

/**
 * @param {out_var} name of the output var
 *  @param {a} value a in the function
 *  @param {b} value a in the function
 *  @param {scope} either CodePiece.BOTH CodePiece.FRAGMENT CodePiece.VERTEX
 *  @param {out_type} in case the output var type has to be defined in run time example "vec3"
 */
POperation.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var a = params.a;
    var b = params.b;
    var scope = params.scope;
    var out_type = params.out_type;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var, a, b, scope, out_type));
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, a, b, scope, out_type));
    fragment.setIncludesFromMap(this.includes );

    return new ShaderCode(vertex, fragment, out_var);
}

// https://www.khronos.org/files/webgl/webgl-reference-card-1_0.pdf
// undefined means T
EZShaderLib.CodeLib["add"] = new POperation (undefined, "+");
EZShaderLib.CodeLib["sub"] = new POperation (undefined, "-");
EZShaderLib.CodeLib["mul"] = new POperation (undefined, "*");
EZShaderLib.CodeLib["div"] = new POperation (undefined, "/");

function PFresnel () {
    this.id = "fresnel";
    this.includes = {u_model: 1, a_normal: 1, v_normal: 1, view_dir:1};
}

PFresnel.prototype.getVertexCode = function (output_var,  normal, exp, scope) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var normal = normal || "v_normal";
        var code = "float fresnel_"+output_var+" = dot("+normal+", -view_dir);\n" +
        "      float "+output_var+" = pow( 1.0 - clamp(fresnel_"+output_var+",0.0,1.0), "+exp+");\n";
        return code;
    }
    return "";
}

PFresnel.prototype.getFragmentCode = function (output_var,  normal, exp, scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var normal = normal || "normal";
        var code = "float fresnel_"+output_var+" = dot("+normal+", -view_dir);\n" +
            "      float "+output_var+" = pow( 1.0 - clamp(fresnel_"+output_var+",0.0,1.0), "+exp+");\n";
        return code;
    }
    return "";
}


PFresnel.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var exp = params.exp || "1.0";
    var scope = params.scope;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var normal = params.normal;

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var,  normal, exp, scope));
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH)
        vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var,  normal, exp, scope));
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH)
        fragment.setIncludesFromMap(this.includes );

    return new ShaderCode(vertex, fragment, out_var);
}

function PPanner () {
    this.id = "panner";
    this.includes = {u_time:1};
}

PPanner.prototype.getVertexCode = function (out_var, input, time, dx, dy, scope, out_type) {
    var time = time == "" ? "u_time" : time;
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = out_type+" " +out_var+" = "+input+";\n" +
            "      "+out_var+".x += "+dx+" * "+time+";\n" +
            "      "+out_var+".y += "+dy+" * "+time+";\n";// +
            //"      "+out_var+" = fract("+out_var+");\n";
        return code;
    }
    return "";
}

PPanner.prototype.getFragmentCode = function (out_var, input, time, dx, dy, scope, out_type) {
    var time = time == "" ? "u_time" : time;
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = out_type+" " +out_var+" = "+input+";\n" +
            "      "+out_var+".x += "+dx+" * "+time+";\n" +
            "      "+out_var+".y += "+dy+" * "+time+";\n";// +
            //"      "+out_var+" = fract("+out_var+");\n";
        return code;
    }
    return "";
}



PPanner.prototype.getCode = function ( params) {
    //out_var, input, time, dx, dy, scope, out_type
    var out_var = params.out_var;
    var input = params.input;
    var time = params.time;
    var dx = params.dx;
    var dy = params.dy;
    var scope = params.scope;
    var out_type = params.out_type;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var, input, time, dx, dy, scope, out_type));
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, input, time, dx, dy, scope, out_type));
    fragment.setIncludesFromMap(this.includes );

    return new ShaderCode(vertex, fragment, out_var);
}

var PTextureSampleCube = {};

PTextureSampleCube.id = "texture_sample_cube";
PTextureSampleCube.includes = {};

PTextureSampleCube.getVertexCode = function (output, input, texture_id) {
    return "";
}

PTextureSampleCube.getFragmentCode = function (output, input, texture_id) {
    if(!input)
        throw("input for sample cube not defined")
    var code = "vec4 " + output + " = " + EZShaderLib.target.sampleCube(texture_id, input) + ";\n";
    return code;
}


PTextureSampleCube.getCode = function (params) {
    var out_var = params.out_var;
    var input = params.input;
    var texture_id = params.texture_id;
    var scope = params.scope;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var, input, texture_id, scope));
    vertex.setIncludesFromMap(PTextureSampleCube.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, input, texture_id, scope));
    fragment.addHeaderLine("uniform samplerCube "+texture_id+";\n");
    fragment.setIncludesFromMap(PTextureSampleCube.includes);

    return new ShaderCode(vertex, fragment, out_var);
}

var PTextureSample = {};

PTextureSample.id = "texture_sample";
PTextureSample.includes = {v_pos:1, v_coord:1, camera_to_pixel_ws:1, u_eye:1};

PTextureSample.getVertexCode = function (output, input, texture_id, texture_type, scope, order) {
    var code = new CodePiece(order);
    var code_str = "";
    code.setIncludesFromMap(PTextureSample.includes);
    if(scope == CodePiece.VERTEX) {
        code_str = "vec4 " + output + " = " + EZShaderLib.target.sample2D(texture_id, input) + ";\n";
        code.addHeaderLine("uniform sampler2D "+texture_id+";\n");
    }
    code.setBody(code_str);
    return code;
}

PTextureSample.getFragmentCode = function (output, input, texture_id, texture_type, scope, order) {
    input = input || "v_coord";
    var code = new CodePiece(order);

    var code_str = "";
    if(scope == CodePiece.FRAGMENT) {
        code.addHeaderLine("uniform sampler2D " + texture_id + ";\n");
        //if( texture_type == EZShaderLib.COLOR_MAP || texture_type == EZShaderLib.SPECULAR_MAP) {
        code_str = "vec4 " + output + " = " + EZShaderLib.target.sample2D(texture_id, input) + ";\n";
        if (texture_type == EZShaderLib.NORMAL_MAP) {
            code_str += "      " + output + " = (2.0 * " + output + " )-1.0;\n";
        }
        else if( texture_type == EZShaderLib.TANGENT_MAP){
            PTextureSample.includes.TBN = 1;
            code_str += "      " + output + " = (2.0 * " + output + " )-1.0;\n";
            code_str += "      "+output+" = vec4(TBN * "+output+".xyz, 1.0);\n";
        } else if( texture_type == EZShaderLib.TANGENT_MAP){
            PTextureSample.includes.TBN = 1;
            code_str += "      " + output + " = (2.0 * " + output + " )-1.0;\n";
            code_str += "      "+output+" = vec4(TBN * "+output+".xyz, 1.0);\n";
        }
    }
//    else if( texture_type == EZShaderLib.BUMP_MAP){
//        code_str += "      const vec2 size = vec2(2.0,0.0);\n" +
//                    "      const ivec3 off = ivec3(-1,0,1);\n" +
//                    "      float s11 = "+output+".x;\n" +
//                    "      float s01 = textureOffset("+texture_id+", v_coord, off.xy).x;\n" +
//                    "      float s21 = textureOffset("+texture_id+", v_coord, off.zy).x;\n" +
//                    "      float s10 = textureOffset("+texture_id+", v_coord, off.yx).x;\n" +
//                    "      float s12 = textureOffset("+texture_id+", v_coord, off.yz).x;\n" +
//                    "      vec3 va = normalize(vec3(size.xy,s21-s01));\n" +
//                    "      vec3 vb = normalize(vec3(size.yx,s12-s10));\n" +
//                    "      "+output+" = vec4( cross(va,vb), s11 );\n";
//
//        code.setIncludesFromMap(PTextureSample.includes);
//    }

    code.setIncludesFromMap(PTextureSample.includes);
    code.setBody(code_str);

    return code;
}


PTextureSample.getCode = function (params) {
    //output, input, texture_id, texture_type, scope
    var out_var = params.out_var;
    var input = params.input;
    var texture_id = params.texture_id;
    var texture_type = params.texture_type;
    var scope = params.scope;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    PTextureSample.includes.TBN = 0;
    var vertex = this.getVertexCode(out_var, input, texture_id, texture_type, scope , order);

    var fragment = this.getFragmentCode(out_var, input, texture_id, texture_type, scope, order);

    return new ShaderCode(vertex, fragment, out_var);
}

var PTime = {};

PTime.id = "time";
PTime.includes = {u_time:1};


PTime.getVertexCode = function () {
    return "";
}

PTime.getFragmentCode = function () {
    return "";
}


PTime.getCode = function (params) {
    var scope = params.scope;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var fragment = new CodePiece(order);
    fragment.setIncludesFromMap(PTime.includes);

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode());
    vertex.setIncludesFromMap(PTime.includes);

    return new ShaderCode(vertex, fragment, "u_time");
}

/**
 * A target says how to write what is different in each engine. The pieces and ShaderConstructor use:
 *
 *   label                     name shown to people
 *   vertex_header             first lines of the vertex shader
 *   fragment_header           first lines of the fragment shader
 *   attribute                 keyword of the vertex attributes
 *   vertex_varying            keyword of the varyings, in the vertex shader
 *   fragment_varying          keyword of the varyings, in the fragment shader
 *   position, normal, uv      names of the vertex attributes
 *   matrices                  declaration of the matrices, for the vertex shader
 *   model, mvp                the model matrix, and the one that goes from the model to the screen
 *   eye                       uniform with the position of the camera, in world space
 *   output                    variable with the final color
 *   sample2D(id, uv)          reads a texture
 *   sampleCube(id, dir)       reads a cubemap
 *   exportFile(shader, flags) returns {name, content}, what is given to the user
 *
 * The rest of the uniforms (u_time, u_light_dir...) have the same name in all of them.
 */

// WebGL 1, with the names that litegl.js gives to the attributes and ez-render to the uniforms
EZShaderLib.targets.webgl = {
    label: "WebGL",

    vertex_header: "precision mediump float;\n",
    fragment_header: "#extension GL_OES_standard_derivatives : enable\n" +
        "precision mediump float;\n",
    attribute: "attribute",
    vertex_varying: "varying",
    fragment_varying: "varying",
    position: "a_vertex",
    normal: "a_normal",
    uv: "a_coord",
    matrices: "uniform mat4 u_mvp;\n"+
        "uniform mat4 u_model;\n" +
        "uniform mat4 u_viewprojection;\n",
    model: "u_model",
    mvp: "u_mvp",
    eye: "u_eye",
    output: "gl_FragColor",

    sample2D: function(id, uv) { return "texture2D(" + id + ", " + uv + ")"; },
    sampleCube: function(id, dir) { return "textureCube(" + id + ", " + dir + ")"; },

    exportFile: function(shader)
    {
        return {
            name: "shader.webgl.js",
            content: "// Made with ez-shader-editor. Needs the OES_standard_derivatives extension.\n\n" +
                exportTextures(shader) +
                "// Values set in the editor. The matrices, u_eye and u_time have to be given on each frame.\n" +
                "export const uniforms = " + JSON.stringify(EZShaderLib.getUniformValues(shader), null, 4) + ";\n\n" +
                "export const vertexShader = " + toTemplateLiteral(shader.vertex_code) + ";\n\n" +
                "export const fragmentShader = " + toTemplateLiteral(shader.fragment_code) + ";\n"
        };
    }
};

function toTemplateLiteral(code)
{
    return "`" + code.replace(/[\\`]|\$\{/g, "\\$&") + "`";
}

function exportTextures(shader)
{
    var textures = {};
    shader.samplers.forEach(function(sampler){
        textures[sampler.uniform] = {name: sampler.name, cube: sampler.cube};
    });
    return "// Textures of the shader, by uniform. They are not included.\n" +
        "export const textures = " + JSON.stringify(textures, null, 4) + ";\n\n";
}

// three.js, as a RawShaderMaterial. It is GLSL ES 3.0: three.js only works with WebGL 2, and the
// derivatives used by the normal maps are not available there with GLSL ES 1.0.
// The matrices and cameraPosition are given by three.js. It also adds the #version line.
EZShaderLib.targets.three = {
    label: "three.js",

    vertex_header: "precision highp float;\n",
    fragment_header: "precision highp float;\n" +
        "out vec4 frag_color;\n",
    attribute: "in",
    vertex_varying: "out",
    fragment_varying: "in",
    position: "position",
    normal: "normal",
    uv: "uv",
    matrices: "uniform mat4 modelMatrix;\n" +
        "uniform mat4 modelViewMatrix;\n" +
        "uniform mat4 projectionMatrix;\n",
    model: "modelMatrix",
    mvp: "projectionMatrix * modelViewMatrix",
    eye: "cameraPosition",
    output: "frag_color",

    sample2D: function(id, uv) { return "texture(" + id + ", " + uv + ")"; },
    sampleCube: function(id, dir) { return "texture(" + id + ", " + dir + ")"; },

    // Properties of the material for the rendering flags of the editor. The strings are names of constants of THREE.
    getMaterialSettings: function(flags)
    {
        flags = flags || {};
        var factors = flags.blending && {
            additive: ["SrcAlphaFactor", "OneFactor"],
            substractive: ["ZeroFactor", "OneMinusSrcColorFactor"],
            multiplicative: ["ZeroFactor", "SrcColorFactor"],
            alpha_blended: ["SrcAlphaFactor", "OneMinusSrcAlphaFactor"],
            screen: ["OneFactor", "OneMinusSrcColorFactor"]
        }[flags.blending_mode];
        factors = factors || ["OneFactor", "ZeroFactor"]; // replaces what is behind
        var settings = {
            side: flags.two_sided ? "DoubleSide" : flags.flip_normals ? "BackSide" : "FrontSide",
            depthTest: flags.depth_test !== false,
            depthWrite: flags.depth_write !== false,
            transparent: !!flags.blending,
            blending: "CustomBlending",
            blendSrc: factors[0],
            blendDst: factors[1],
            // The canvas of three.js has alpha. It is not changed, or the page would be seen through the material.
            blendSrcAlpha: "ZeroFactor",
            blendDstAlpha: "OneFactor"
        };
        return settings;
    },

    exportFile: function(shader, flags)
    {
        var values = EZShaderLib.getUniformValues(shader);
        var uniforms = Object.keys(values).map(function(name){
            return "            " + name + ": { value: " + JSON.stringify(values[name]) + " },\n";
        });
        shader.samplers.forEach(function(sampler){
            uniforms.push("            " + sampler.uniform + ": { value: textures." + sampler.uniform + " || null },\n");
        });
        var settings = this.getMaterialSettings(flags);
        var options = Object.keys(settings).map(function(name){
            var value = settings[name];
            return "        " + name + ": " + (typeof value == "string" ? "THREE." + value : value) + ",\n";
        });
        return {
            name: "shader.three.js",
            content: "// Made with ez-shader-editor.\n" +
                "import * as THREE from 'three';\n\n" +
                exportTextures(shader) +
                "// `textures` has a THREE.Texture or THREE.CubeTexture for each uniform of the list above.\n" +
                "// Update material.uniforms.u_time.value on each frame, in seconds, if the shader is animated.\n" +
                "// Colors are written as they are, without tone mapping or conversion to sRGB, like in the editor.\n" +
                "export function createMaterial(textures = {}) {\n" +
                "    return new THREE.RawShaderMaterial({\n" +
                "        glslVersion: THREE.GLSL3,\n" +
                options.join("") +
                "        uniforms: {\n" + uniforms.join("") + "        },\n" +
                "        vertexShader,\n" +
                "        fragmentShader,\n" +
                "    });\n" +
                "}\n\n" +
                "const vertexShader = " + toTemplateLiteral(shader.vertex_code) + ";\n\n" +
                "const fragmentShader = " + toTemplateLiteral(shader.fragment_code) + ";\n"
        };
    }
};

EZShaderLib.CodePiece = CodePiece;
EZShaderLib.ShaderCode = ShaderCode;
EZShaderLib.ShaderConstructor = ShaderConstructor;

if(typeof module !== "undefined" && module.exports)
    module.exports = EZShaderLib;
