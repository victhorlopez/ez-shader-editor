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

// The name of a variable written as another type, "float" or "vec3"
EZShaderLib.convertType = function(name, from, to)
{
    if(from == to)
        return name;
    if(to == "float")
        return name + ".x";
    return from == "float" ? "vec3(" + name + ")" : from == "vec2" ? "vec3(" + name + ", 0.0)" : name + ".xyz";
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

// From the sRGB colors that people choose to linear ones. The fourth number, alpha, does not change.
EZShaderLib.toLinear = function(color)
{
    return color.map(function(value, i){
        value = Number(value);
        return i > 2 ? value : value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    });
};

// Replaces the numbers that people choose, that are the ones written with three decimals or more: the rest are part of the code.
// `replace` gets each one and returns what to write in its place.
EZShaderLib.replaceValues = function(code, replace)
{
    return code.replace(/([(,=+\-*\/<>]\s*)(-?\d+\.\d{3,})(?![\w.])/g, function(text, before, number){
        return before + replace(Number(number));
    });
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
        if(body_hash[id].call)
            this.addCall(body_hash[id].call, order);
        else
            this.setBody( body_hash[id].str, order, id);
    }

    this.setHeaderFromHashMap(input_code.getHeader());
    this.setIncludesFromHashMap(input_code.includes);

};

CodePiece.prototype.partialMerge = function (input_code)
{
    //this.setBody( input_code.getBody().concat(this.body) );

    if(input_code.hasCalls()){ // other inputs can need the same call, so it can't be inside of a branch
        this.merge(input_code);
        return {};
    }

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


// Moves its own lines, before merging others
ShaderCode.prototype.setBodyOrder = function(order)
{
    [this.vertex, this.fragment].forEach(function(piece){
        var body = piece.getBody();
        for(var id in body)
            body[id].order = order;
    });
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
    cloned.is_vector = this.is_vector; // only for the vertex offset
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

/**
 * The code of a material that is inside another graph goes in its own function. In the body of a CodePiece, the line that calls
 * it is an item with `call`, that is not text until writeCalls:
 *
 *   name        of the material, different for each node that uses one
 *   is_normal   Output changes `normal` after its input is calculated, so what comes before that is another function, unless
 *               the rest does not read it
 *   uvs         variable for the parameter `uvs`, null if the function does not read it
 *   outputs     {channel: {type, value, variable}}, value is the one inside, and variable the one outside
 *   body        CodePiece with the lines of the function
 *
 * Each input of Output asks for some channels, and merging their codes puts them together in only one call.
 */
CodePiece.UVS = "uvs";

CodePiece.prototype.getItems = function()
{
    var body = this.getBody();
    return Object.keys(body).map(function(id){ return body[id]; }).sort(function(a, b){ return a.order - b.order; });
};

function getCallId(call)
{
    return "call:" + call.name + (call.is_normal ? ":normal" : "");
}

CodePiece.prototype.addCall = function(call, order)
{
    var id = getCallId(call);
    var item = this.body_hash[id];
    if(!item) // not the same objects, other codes can have them
        item = this.body_hash[id] = {str: "", order: order, call: {name: call.name, is_normal: call.is_normal, uvs: null, outputs: {}, body: new CodePiece()}};
    item.order = Math.min(item.order, order);
    item.call.uvs = item.call.uvs || call.uvs;
    Object.assign(item.call.outputs, call.outputs);
    item.call.body.merge(call.body);
};

CodePiece.prototype.hasCalls = function()
{
    return this.getItems().some(function(item){ return !!item.call; });
};

// if the lines, or the ones of its functions, read a variable
CodePiece.prototype.usesVariable = function(name)
{
    var word = new RegExp("\\b" + name + "\\b");
    return this.getItems().some(function(item){
        var call = item.call;
        if(!call)
            return word.test(item.str);
        if(call.uvs && word.test(call.uvs))
            return true;
        return name != CodePiece.UVS && (call.body.usesVariable(name) // each function has its own uvs
            || Object.keys(call.outputs).some(function(channel){ return word.test(call.outputs[channel].value); }));
    });
};

/**
 * Writes the text of the calls
 * @param {Boolean} is_vertex
 * @return {Array} what target.materialFunction returns for each function, in the order that they have to be declared
 */
CodePiece.prototype.writeCalls = function(is_vertex, functions)
{
    functions = functions || [];
    var body = this.body_hash;
    this.getItems().forEach(function(item){
        var normal_id = item.call && !item.call.is_normal && getCallId(item.call) + ":normal";
        var before = normal_id && body[normal_id];
        if(!before)
            return;
        var call = item.call, outputs = before.call.outputs;
        for(var channel in outputs) // they are already calculated
            delete call.outputs[channel];
        var reads_normal = call.body.usesVariable("normal")
            || Object.keys(call.outputs).some(function(channel){ return /\bnormal\b/.test(call.outputs[channel].value); });
        if(Object.keys(call.outputs).length && (reads_normal || call.uvs && !before.call.uvs)) // two functions
            return;
        if(Object.keys(call.outputs).length){
            Object.assign(outputs, call.outputs);
            before.call.body.merge(call.body);
        }
        before.call.is_whole = true;
        delete body[getCallId(call)];
    });
    this.getItems().forEach(function(item){
        var call = item.call;
        if(!call)
            return;
        call.body.writeCalls(is_vertex, functions);
        var title = "material_" + call.name + (call.is_normal && !call.is_whole ? "_normal" : "");
        var name = title;
        for(var i = 2; functions.some(function(other){ return other.name == name; }); ++i) // one that is inside of two functions
            name = title + "_n" + i;
        var result = EZShaderLib.target.materialFunction({
            name: name,
            uvs: call.uvs,
            outputs: Object.keys(call.outputs).map(function(channel){
                return Object.assign({name: channel.replace(/ /g, "_")}, call.outputs[channel]);
            }),
            body: call.body,
            is_vertex: is_vertex
        });
        functions.push(result);
        item.str = result.call;
    });
    return functions;
};

/**
 * The code of some channel of a material, calculated in its function
 * @param {Object} params name, channel, type, code (the one inside), value (the variable of `code`, in the type of the channel),
 *                 uvs (the code of the texture coordinates, or null), scope and order
 */
ShaderCode.createCall = function(params)
{
    var is_vertex = params.scope == CodePiece.VERTEX;
    var result = new ShaderCode(new CodePiece(params.order), new CodePiece(params.order), params.channel.replace(/ /g, "_") + "_of_" + params.name);
    ["vertex", "fragment"].forEach(function(stage){
        result[stage].setHeaderFromHashMap(params.code[stage].getHeader());
        result[stage].setIncludesFromHashMap(params.code[stage].includes);
    });
    var piece = is_vertex ? result.vertex : result.fragment;
    var inside = is_vertex ? params.code.vertex : params.code.fragment;
    var uvs = null;
    if(inside.usesVariable(CodePiece.UVS) || params.value == CodePiece.UVS){
        uvs = params.uvs ? params.uvs.getOutputVar() : "v_coord";
        if(params.uvs)
            result.merge(params.uvs);
        else
            piece.setIncludesFromMap({v_coord: 1});
    }
    var outputs = {};
    outputs[params.channel] = {type: params.type, value: params.value, variable: result.output_var};
    piece.addCall({name: params.name, is_normal: CodePiece.ORDER_MODIFIER != 0, uvs: uvs, outputs: outputs, body: inside}, piece.order);
    return result;
};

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

// Only the value of `code`, a vec3, without light. For the previews of the nodes.
ShaderConstructor.createPreview = function (code) {
    var none = EZShaderLib.EMPTY_CODE;
    return {
        vertex_code: this.createVertexCode({}, code, none, none, none, none, none, none, none, none),
        fragment_code: this.createFragmentCode({}, code, none, none, none, none, none, none, none, none, true)
    };
}

ShaderConstructor.createVertexCode = function (properties ,albedo,normal,emission,specular,gloss,alpha,alphaclip, refraction, offset) {

    var t = EZShaderLib.target;
    var functions = albedo.vertex.writeCalls(true).map(function(item){ return item.code; }).join("");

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
    var has_local_pos = albedo.vertex.isLineIncluded("v_local_pos");
    if (has_local_pos)
        r += t.vertex_varying+" vec3 v_local_pos;\n";
    var has_local_normal = albedo.vertex.isLineIncluded("v_local_normal");
    if (has_local_normal)
        r += t.vertex_varying+" vec3 v_local_normal;\n";
    var has_instance = albedo.vertex.isLineIncluded("v_instance");
    if (has_instance)
        r += t.vertex_varying+" float v_instance;\n";
    var has_screen_pos = albedo.vertex.isLineIncluded("screen_pos");
    if (has_screen_pos)
        r += t.vertex_varying+" vec4 v_clip_pos;\n";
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
    r += functions;


    // body
    r += "void main() {\n";
    if (albedo.vertex.isLineIncluded("v_coord"))
        r += "      v_coord = "+t.uv+";\n";
    r += "      v_normal = ("+t.model+" * vec4("+t.normal+", 0.0)).xyz;\n";
    r += "      vec3 pos = "+t.position+";\n";
    if (has_local_normal)
        r += "      v_local_normal = "+t.normal+";\n";
    if (has_instance)
        r += "      v_instance = "+t.instance+";\n";
    if (albedo.vertex.isLineIncluded("depth")){
        r += "      vec4 pos4 = ("+t.model+" * vec4(pos,1.0));\n";
        r += "      float depth = pos4.z / pos4.w;\n";
    }

    // The vertex offset can read the position, so it needs a value before the offset is added. It is written again after that.
    // The includes are not enough to know it: some pieces ask for variables that they only read in the fragment shader.
    var offset_body = offset.vertex.getBody();
    var offset_code = Object.keys(offset_body).map(function(id){ return offset_body[id].str; }).concat(offset.getOutputVar() || "", functions).join("\n");
    var offset_uses_reflection = /\breflected_vector\b/.test(offset_code);
    var offset_uses_view_dir = offset_uses_reflection || /\bview_dir\b/.test(offset_code);
    if (offset_uses_view_dir || /\bv_pos\b/.test(offset_code))
        r += "      v_pos = ("+t.model+" * vec4(pos,1.0)).xyz;\n";
    if (/\bv_local_pos\b/.test(offset_code))
        r += "      v_local_pos = pos;\n";
    if (offset_uses_view_dir)
        r += "      vec3 view_dir = normalize(v_pos - "+t.eye+");\n";
    if (offset_uses_reflection || /\bpixel_normal_ws\b/.test(offset_code))
        r += "      vec3 pixel_normal_ws = normalize(v_normal);\n";
    if (offset_uses_reflection)
        r += "      vec3 reflected_vector = reflect(view_dir, pixel_normal_ws);\n";

    if (/\bscreen_pos\b/.test(offset_code)){
        r += "      vec4 clip_pos = "+t.mvp+" * vec4(pos,1.0);\n";
        r += "      vec2 screen_pos = clip_pos.xy / clip_pos.w * 0.5 + 0.5;\n";
    }

    var body_hash = albedo.vertex.getBody();
    var sorted_map = sortMapByValue(body_hash);
    for(var i in sorted_map){
        r += "      "+sorted_map[i][1].str;
        //console.log(sorted_map[i][1].str +" "+    sorted_map[i][1].order);
    }

    if(offset.getOutputVar()){
        r += "      pos += "+(offset.is_vector ? "" : t.normal+" * ")+offset.getOutputVar()+";\n";
    }



    if (has_local_pos)
        r += "      v_local_pos = pos;\n";
    //if (includes["v_pos"])
    r += "      v_pos = ("+t.model+" * vec4(pos,1.0)).xyz;\n";
    r += "      gl_Position = "+t.mvp+" * vec4(pos,1.0);\n"+
        (has_screen_pos ? "      v_clip_pos = gl_Position;\n" : "")+
        "}\n";

    return r;
}

ShaderConstructor.createFragmentCode = function (properties, albedo,normal,emission,specular,gloss,alpha,alphaclip, refraction, offset, is_unlit) {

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
    var functions = albedo.fragment.writeCalls(false).map(function(item){ return item.code; }).join("");

    if(albedo.fragment !== EZShaderLib.EMPTY_CODE.fragment && !is_unlit)
        albedo.fragment.addHeaderLine("uniform samplerCube u_cube_default_texture;\n");



    // header
    var r = t.fragment_header;
    if (albedo.fragment.isLineIncluded("v_coord"))
        r += t.fragment_varying+" vec2 v_coord;\n";
    //if (includes["v_normal"] || normal != EZShaderLib.EMPTY_CODE )
        r += t.fragment_varying+" vec3 v_normal;\n";
    //if (includes["v_pos"])
        r += t.fragment_varying+" vec3 v_pos;\n";
    if (albedo.fragment.isLineIncluded("v_local_pos"))
        r += t.fragment_varying+" vec3 v_local_pos;\n";
    if (albedo.fragment.isLineIncluded("v_local_normal"))
        r += t.fragment_varying+" vec3 v_local_normal;\n";
    if (albedo.fragment.isLineIncluded("v_instance"))
        r += t.fragment_varying+" float v_instance;\n";
    if (albedo.fragment.isLineIncluded("screen_pos"))
        r += t.fragment_varying+" vec4 v_clip_pos;\n";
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
    r += functions;

    r += "void main() {\n";
    r += "      vec3 normal = normalize(v_normal);\n";

    if (albedo.fragment.isLineIncluded("depth"))
        r += "      float depth = gl_FragCoord.z / gl_FragCoord.w;\n";
    if (albedo.fragment.isLineIncluded("screen_pos"))
        r += "      vec2 screen_pos = v_clip_pos.xy / v_clip_pos.w * 0.5 + 0.5;\n";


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

    if(is_unlit)
        return r + "      "+t.output+" = vec4("+albedo.getOutputVar()+", 1.0);\n}";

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

P1ParamFunc.prototype.getVertexCode = function (out_var, a, scope, out_type, in_type) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = EZShaderLib.target.declare(out_type || this.type, out_var, EZShaderLib.target.call(this.name, [a], in_type));
        return code;
    }
    return "";
}

P1ParamFunc.prototype.getFragmentCode = function (out_var, a, scope, out_type, in_type) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = EZShaderLib.target.declare(out_type || this.type, out_var, EZShaderLib.target.call(this.name, [a], in_type));
        return code;
    }
    return "";
}


/**
 * @param {out_var} name of the output var
 *  @param {a} value a in the function
 *  @param {b} value a in the function
 *  @param {scope} either CodePiece.BOTH CodePiece.FRAGMENT CodePiece.VERTEX
 *  @param {in_type} "float" if there is no vector in the inputs
 *  @param {out_type} in case the output var type has to be defined in run time example "vec3"
 */
P1ParamFunc.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var a = params.a;
    var scope = params.scope;
    var out_type = params.out_type;
    var in_type = params.in_type;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var, a, scope, out_type, in_type));
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, a, scope, out_type, in_type));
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
EZShaderLib.CodeLib["sqrt"] = new P1ParamFunc (undefined, "sqrt");
EZShaderLib.CodeLib["log"] = new P1ParamFunc (undefined, "log");
EZShaderLib.CodeLib["fract"] = new P1ParamFunc (undefined, "fract");
EZShaderLib.CodeLib["fwidth"] = new P1ParamFunc (undefined, "fwidth");
// there are no derivatives in the vertex shader, so it is zero there
EZShaderLib.CodeLib["fwidth"].getVertexCode = function (out_var, a, scope, out_type) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH)
        return EZShaderLib.target.declare(out_type, out_var, EZShaderLib.target.operation("-", a, a));
    return "";
}

// object representing glsl 2 param function
function P2ParamFunc (type, name) {
    this.type = type;
    this.name = name;
    this.id = "2paramfunc";
    this.includes = {};
}

P2ParamFunc.prototype.getVertexCode = function (out_var, a, b, scope, out_type, in_type) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = EZShaderLib.target.declare(out_type || this.type, out_var, EZShaderLib.target.call(this.name, [a, b], in_type));
        return code;
    }
    return "";
}

P2ParamFunc.prototype.getFragmentCode = function (out_var, a, b, scope, out_type, in_type) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = EZShaderLib.target.declare(out_type || this.type, out_var, EZShaderLib.target.call(this.name, [a, b], in_type));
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
 *  @param {in_type} "float" if there is no vector in the inputs
 *  @param {out_type} in case the output var type has to be defined in run time example "vec3"
 */
P2ParamFunc.prototype.getCode = function (params) {
    var out_var = params.out_var;
    var a = params.a;
    var b = params.b;
    var scope = params.scope;
    var out_type = params.out_type;
    var in_type = params.in_type;
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;

    var vertex = new CodePiece(order);
    vertex.setBody(this.getVertexCode(out_var, a, b, scope, out_type, in_type));
    vertex.setIncludesFromMap(this.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, a, b, scope, out_type, in_type));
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
        var code = EZShaderLib.target.declare(out_type || this.type, out_var, EZShaderLib.target.call(this.name, [a, b, c]));
        return code;
    }
    return "";
}

P3ParamFunc.prototype.getFragmentCode = function (out_var, a, b, c, scope, out_type) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = EZShaderLib.target.declare(out_type || this.type, out_var, EZShaderLib.target.call(this.name, [a, b, c]));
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
        var code = EZShaderLib.target.declare(this.type, output_var, value);
        return code;
    }
    return "";
}

PConstant.prototype.getFragmentCode = function (output_var, value, scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = EZShaderLib.target.declare(this.type, output_var, value);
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
        var s = EZShaderLib.target.uniform(this.type, out_var, a);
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

// The normal of the mesh in the space of the object, in both shaders. The vertex offset does not change it.
var PNormalLocal = {};

PNormalLocal.id = "normal_local";
PNormalLocal.includes = {v_local_normal:1};

PNormalLocal.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var vertex = new CodePiece(order);
    vertex.setIncludesFromMap(PNormalLocal.includes);
    var fragment = new CodePiece(order);
    fragment.setIncludesFromMap(PNormalLocal.includes);
    return new ShaderCode(vertex, fragment, "v_local_normal");
}

var PPixelNormalWS = {};

PPixelNormalWS.id = "pixel_normal_ws";
PPixelNormalWS.includes = {u_model: 1, a_normal: 1, v_normal: 1};

PPixelNormalWS.getVertexCode = function () {
    return "";
}

PPixelNormalWS.getFragmentCode = function () {
    var code = EZShaderLib.target.declare("vec3", "pixel_normal_ws", "normal");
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
    return EZShaderLib.target.reflectedVector();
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

// Where the surface is seen in the image, from 0 to 1. It is calculated with the camera and not with the size of the canvas, so it
// is also right when only a part of it is drawn.
var PScreenPosition = {};

PScreenPosition.id = "screen_position";
PScreenPosition.includes = {screen_pos:1};

PScreenPosition.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var vertex = new CodePiece(order);
    vertex.setIncludesFromMap(PScreenPosition.includes);
    var fragment = new CodePiece(order);
    fragment.setIncludesFromMap(PScreenPosition.includes);
    return new ShaderCode(vertex, fragment, "screen_pos");
}

var PUVs = {};

PUVs.id = "uvs";
PUVs.includes = { v_coord: 1};
PUVs.already_included = false; // TODO add multiple times same line

PUVs.getVertexCode = function (out_var, utiling, vtiling, scope) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH) {
        return EZShaderLib.target.declare("vec2", out_var, EZShaderLib.target.operation("*", "v_coord", "vec2(" + utiling + "," + vtiling + ")"));
    }
    return "";
}

PUVs.getFragmentCode = function (out_var, utiling, vtiling, scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH) {
        return EZShaderLib.target.declare("vec2", out_var, EZShaderLib.target.operation("*", "v_coord", "vec2(" + utiling + "," + vtiling + ")"));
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
            return value +".x";
        if(out_type == "vec2")
            return value +".xy";
        if(out_type == "vec3")
            return value +".xyz";
        if(out_type == "vec4")
            return value +".xyzw";
    } else {
        var r = out_type +"("+value;
        for(var i = 0; i < (out_vec - in_vec); ++i){
            r +=", 0.0";
        }
        r +=")";
        return r;
    }



}

PVecToVec.prototype.getVertexCode = function (output_var, out_type, in_type, value, scope) {
    if(scope == CodePiece.VERTEX || scope == CodePiece.BOTH){
        var code = EZShaderLib.target.declare(out_type, output_var, this.getCastedVar(output_var, out_type, in_type, value));
        return code;
    }
    return "";
}

PVecToVec.prototype.getFragmentCode = function (output_var, out_type, in_type, value, scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = EZShaderLib.target.declare(out_type, output_var, this.getCastedVar(output_var, out_type, in_type, value));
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

// The position in the space of the object, so it does not change when the object moves. As with v_pos, the vertex offset
// reads the position before it is moved, and the fragment shader the final one.
var PVertexPosLocal = {};

PVertexPosLocal.id = "vertex_pos_local";
PVertexPosLocal.includes = {v_local_pos:1};

PVertexPosLocal.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var vertex = new CodePiece(order);
    vertex.setIncludesFromMap(PVertexPosLocal.includes);
    var fragment = new CodePiece(order);
    fragment.setIncludesFromMap(PVertexPosLocal.includes);
    return new ShaderCode(vertex, fragment, "v_local_pos");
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
        return EZShaderLib.target.branch(out_type, out_var, a, b, [gt, lt, eq], [gt_out, lt_out, eq_out]);
    }
    return "";
}

PIf.prototype.getFragmentCode = function (out_type, out_var, a,b,gt,lt,eq,gt_out,lt_out,eq_out,scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        return EZShaderLib.target.branch(out_type, out_var, a, b, [gt, lt, eq], [gt_out, lt_out, eq_out]);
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

// The number of the copy of the mesh that is being drawn, from 0. It is always 0 if there is only one.
var PInstanceID = {};

PInstanceID.id = "instance_id";
PInstanceID.includes = {v_instance:1};

PInstanceID.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var vertex = new CodePiece(order);
    vertex.setIncludesFromMap(PInstanceID.includes);
    var fragment = new CodePiece(order);
    fragment.setIncludesFromMap(PInstanceID.includes);
    return new ShaderCode(vertex, fragment, "v_instance");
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
        var code = EZShaderLib.target.declare(out_type || this.type, out_var, EZShaderLib.target.operation(this.op, a, b));
        return code;
    }
    return "";
}

POperation.prototype.getFragmentCode = function (out_var, a, b, scope, out_type) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        var code = EZShaderLib.target.declare(out_type || this.type, out_var, EZShaderLib.target.operation(this.op, a, b));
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
        return EZShaderLib.target.fresnel(output_var, normal || "v_normal", exp);
    }
    return "";
}

PFresnel.prototype.getFragmentCode = function (output_var,  normal, exp, scope) {
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        return EZShaderLib.target.fresnel(output_var, normal || "normal", exp);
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
        return EZShaderLib.target.panner(out_type, out_var, input, dx, dy, time);
    }
    return "";
}

PPanner.prototype.getFragmentCode = function (out_var, input, time, dx, dy, scope, out_type) {
    var time = time == "" ? "u_time" : time;
    if(scope == CodePiece.FRAGMENT || scope == CodePiece.BOTH){
        return EZShaderLib.target.panner(out_type, out_var, input, dx, dy, time);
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

/**
 * Pieces of the nodes that calculate a pattern. `method` is the method of the target that writes it, and `helper` the
 * function that it calls, if any.
 */
function PProcedural(id, method, helper, includes)
{
    this.id = id;
    this.getBodyCode = function(args){ return EZShaderLib.target[method].apply(EZShaderLib.target, args); };
    this.getHelperCode = function(){ return helper ? EZShaderLib.target.helper(helper) : ""; };
    this.getIncludes = function(){ return includes || {}; };
}

// args are the ones of the method of the target, after the name
PProcedural.prototype.getCode = function (params) {
    var order = params.hasOwnProperty("order") ? params.order : Number.MAX_VALUE;
    var is_vertex = params.scope == CodePiece.VERTEX;
    var vertex = new CodePiece(order);
    var fragment = new CodePiece(order);
    var code = is_vertex ? vertex : fragment;
    code.setBody(this.getBodyCode([params.out_var].concat(params.args, is_vertex)));
    code.setIncludesFromMap(this.getIncludes());
    var helper = this.getHelperCode();
    if(helper)
        code.addHeaderLine(helper);
    return new ShaderCode(vertex, fragment, params.out_var);
}

/**
 * Adds to the fragment code of `code` a copy of it for the next pixel, in the direction of `derivative` (dFdx or dFdy).
 * The difference between both is exact in each pixel, dFdx of the result is the same for every 2x2 pixels.
 * @return {String} the variable of the copy, or null if the value does not depend on the position
 */
PProcedural.addNextPixel = function (code, derivative) {
    var target = EZShaderLib.target;
    var piece = code.fragment;
    var next = getNextPixel(piece, derivative, false);
    var result = next.rename(code.getOutputVar());
    if(result == code.getOutputVar())
        return null;
    next.add(piece);
    return result;
}

// The lines of a piece that are different in the next pixel. rename() has to be used before add(), it finds what has to be declared.
// Inside of the function of a material the texture coordinates that it gets are already the ones of the next pixel.
function getNextPixel(piece, derivative, is_function)
{
    var target = EZShaderLib.target;
    var suffix = derivative == "dFdx" ? "_nx" : "_ny";
    var positions = {v_coord:"vec2", v_pos:"vec3", v_local_pos:"vec3", screen_pos:"vec2"};
    if(!is_function)
        positions[CodePiece.UVS] = "vec2";
    var renamed = Object.create(null);
    var used = {};
    var rename = function(text){
        return text.replace(/(^|[^.\w])([A-Za-z_]\w*)/g, function(match, before, name){
            if(positions.hasOwnProperty(name))
                used[name] = true;
            else if(!renamed[name])
                return match;
            return before + name + suffix;
        });
    };
    var items = piece.getItems();
    var same = [], copies = [];
    items.forEach(function(item){
        if(item.call){
            var call = copyCall(item.call, derivative, suffix, rename);
            if(call.is_different){
                for(var channel in item.call.outputs)
                    renamed[item.call.outputs[channel].variable] = true;
                copies.push({call: call, order: item.order});
            } else {
                same.push({call: call, order: item.order});
            }
            return;
        }
        if(rename(item.str) == item.str){ // the same in every pixel
            same.push(item);
            return;
        }
        item.str.replace(target.declaration, function(match, name){ renamed[name] = true; });
        copies.push({str: rename(item.str), order: item.order});
    });
    var first = items.length ? items[0].order - 1 : piece.order - 1;
    return {
        rename: rename,
        isDifferent: function(){ return copies.length > 0 || Object.keys(used).length > 0; },
        same: same,
        add: function(result){
            Object.keys(used).forEach(function(name){
                result.setBody(target.declare(positions[name], name + suffix, target.operation("+", name, derivative + "(" + name + ")")), first);
            });
            copies.forEach(function(copy){ addItem(result, copy); });
        }
    };
}

function addItem(piece, item)
{
    if(item.call)
        piece.addCall(item.call, item.order);
    else
        piece.setBody(item.str, item.order);
}

// The function of a material for the next pixel is another one, without the lines that it does not need
function copyCall(call, derivative, suffix, rename)
{
    var next = getNextPixel(call.body, derivative, true);
    var values = {};
    for(var channel in call.outputs)
        values[channel] = next.rename(call.outputs[channel].value);
    var uvs = call.uvs && rename(call.uvs);
    var copy = {name: call.name + suffix, is_normal: call.is_normal, uvs: uvs, outputs: {}, body: new CodePiece()};
    copy.is_different = uvs != call.uvs || next.isDifferent();
    for(var channel in call.outputs){
        var output = call.outputs[channel];
        copy.outputs[channel] = {type: output.type, value: values[channel], variable: output.variable + (copy.is_different ? suffix : "")};
    }
    next.same.forEach(function(item){ addItem(copy.body, item); });
    next.add(copy.body);
    return copy;
}

/**
 * Pieces of the nodes that are a small calculation, made with the operations of the target: so they work in all of them.
 * `write` gets a writer, the arguments of the node, and true in the vertex shader. It returns [type, value] of the result.
 * The values of writer.op, writer.call and writer.set are variables, they can be used in other operations.
 */
function PFormula(id, write)
{
    PProcedural.call(this, id);
    this.getBodyCode = function(args){
        var target = EZShaderLib.target;
        var name = args[0];
        var code = [];
        var add = function(type, value){
            var variable = name + "_" + (code.length + 1);
            code.push(target.declare(type, variable, value));
            return variable;
        };
        var result = write.apply(null, [{
            target: target,
            set: add,
            op: function(type, op, a, b){ return add(type, target.operation(op, a, b)); },
            call: function(type, func, params){ return add(type, target.call(func, params, type)); }
        }].concat(args.slice(1)));
        code.push(target.declare(result[0], name, result[1]));
        return code.join("      ");
    };
}

PFormula.prototype.getCode = PProcedural.prototype.getCode;

// Numbers of the properties, that can be text
PFormula.number = function(value)
{
    return (Number(value) || 0).toFixed(5);
};

var PTextureSampleCube = {};

PTextureSampleCube.id = "texture_sample_cube";
PTextureSampleCube.includes = {};

PTextureSampleCube.getVertexCode = function (output, input, texture_id, scope) {
    if(EZShaderLib.target.cubes_in_vertex && scope == CodePiece.VERTEX)
        return this.getFragmentCode(output, input, texture_id);
    return "";
}

PTextureSampleCube.getFragmentCode = function (output, input, texture_id) {
    if(!input)
        throw("input for sample cube not defined")
    var code = EZShaderLib.target.declare("vec4", output, EZShaderLib.target.sampleCube(texture_id, input));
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
    if(EZShaderLib.target.cubes_in_vertex)
        vertex.addHeaderLine("uniform samplerCube "+texture_id+";\n");
    vertex.setIncludesFromMap(PTextureSampleCube.includes);

    var fragment = new CodePiece(order);
    fragment.setBody(this.getFragmentCode(out_var, input, texture_id, scope));
    fragment.addHeaderLine("uniform samplerCube "+texture_id+";\n");
    fragment.setIncludesFromMap(PTextureSampleCube.includes);

    return new ShaderCode(vertex, fragment, out_var);
}

var PTextureSample = {};

PTextureSample.id = "texture_sample";
// Not a property of PTextureSample: the graphs are saved with a copy of it, and loading them would overwrite the includes
var texture_sample_includes = {v_pos:1, v_coord:1, camera_to_pixel_ws:1, u_eye:1};

PTextureSample.getVertexCode = function (output, input, texture_id, texture_type, scope, order) {
    var code = new CodePiece(order);
    var code_str = "";
    code.setIncludesFromMap(texture_sample_includes);
    if(scope == CodePiece.VERTEX) {
        code_str = EZShaderLib.target.declare("vec4", output, EZShaderLib.target.sample2D(texture_id, input));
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
        // only tangent space normal maps need the TBN matrix
        if(texture_type == EZShaderLib.TANGENT_MAP)
            code.setIncludesFromMap({TBN:1});
        code_str = EZShaderLib.target.readTexture(output, texture_id, input, texture_type);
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
//        code.setIncludesFromMap(texture_sample_includes);
//    }

    code.setIncludesFromMap(texture_sample_includes);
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

// Functions that some nodes call, for every dialect of GLSL. The ones of three_nodes.js do the same, so the patterns do not
// change with the target: a change here has to be done there too.
EZShaderLib.glsl_helpers = {

    // Sum of `octaves` of gradient noise, in 0..1
    fractalNoise: "vec3 noiseGradient(vec3 p) {\n" +
        "      p = fract(p * vec3(0.1031, 0.1030, 0.0973));\n" +
        "      p += dot(p, p.yxz + 33.33);\n" +
        "      return fract((p.xxy + p.yxx) * p.zyx) * 2.0 - 1.0;\n" +
        "}\n" +
        "float gradientNoise(vec3 p) {\n" +
        "      vec3 i = floor(p);\n" +
        "      vec3 f = fract(p);\n" +
        "      vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);\n" +
        ["0.0", "1.0"].map(function(z){
            return "      float n" + z.charAt(0) + " = mix(" + ["0.0", "1.0"].map(function(y){
                return "mix(" + ["0.0", "1.0"].map(function(x){
                    var corner = "vec3(" + [x, y, z].join(", ") + ")";
                    return "dot(noiseGradient(i + " + corner + "), f - " + corner + ")";
                }).join(", ") + ", u.x)";
            }).join(",\n            ") + ", u.y);\n";
        }).join("") +
        "      return mix(n0, n1, u.z);\n" +
        "}\n" +
        "float fractalNoise(vec3 p, float octaves) {\n" +
        "      float sum = 0.0;\n" +
        "      float total = 0.0;\n" +
        "      float amplitude = 1.0;\n" +
        "      for (int i = 0; i < 6; i++) {\n" +
        "            if (float(i) >= octaves) break;\n" +
        "            sum += amplitude * gradientNoise(p);\n" +
        "            total += amplitude;\n" +
        "            amplitude *= 0.5;\n" +
        "            p = p * 2.0 + 17.3;\n" +
        "      }\n" +
        "      return clamp(0.5 + 0.9 * sum / total, 0.0, 1.0);\n" +
        "}\n",

    // x: distance to the nearest point, y: distance to the edge of the cell, z: random number of the cell
    voronoi: "vec3 voronoiHash(vec2 cell) {\n" +
        "      vec3 p = fract(cell.xyx * vec3(0.1031, 0.1030, 0.0973));\n" +
        "      p += dot(p, p.yzx + 33.33);\n" +
        "      return fract((p.xxy + p.yzz) * p.zyx);\n" +
        "}\n" +
        "vec2 voronoiPoint(vec2 cell, float time, float jitter) {\n" +
        "      return 0.5 + 0.5 * jitter * sin(time + 6.2831853 * voronoiHash(cell).xy);\n" +
        "}\n" +
        "vec3 voronoi(vec2 p, float time, float jitter) {\n" +
        "      vec2 cell = floor(p);\n" +
        "      vec2 f = fract(p);\n" +
        "      vec2 nearest = vec2(8.0);\n" +
        "      vec2 nearest_cell = vec2(0.0);\n" +
        "      for (int y = -1; y <= 1; y++)\n" +
        "      for (int x = -1; x <= 1; x++) {\n" +
        "            vec2 g = vec2(float(x), float(y));\n" +
        "            vec2 r = g + voronoiPoint(cell + g, time, jitter) - f;\n" +
        "            if (dot(r, r) < dot(nearest, nearest)) {\n" +
        "                  nearest = r;\n" +
        "                  nearest_cell = g;\n" +
        "            }\n" +
        "      }\n" +
        "      // https://iquilezles.org/articles/voronoilines/\n" +
        "      float edge = 8.0;\n" +
        "      for (int y = -2; y <= 2; y++)\n" +
        "      for (int x = -2; x <= 2; x++) {\n" +
        "            vec2 g = nearest_cell + vec2(float(x), float(y));\n" +
        "            vec2 r = g + voronoiPoint(cell + g, time, jitter) - f;\n" +
        "            vec2 side = r - nearest;\n" +
        "            if (dot(side, side) > 0.00001)\n" +
        "                  edge = min(edge, dot(0.5 * (nearest + r), normalize(side)));\n" +
        "      }\n" +
        "      return vec3(length(nearest), edge, voronoiHash(cell + nearest_cell).z);\n" +
        "}\n",

    // The same with a solid pattern. The distance to the edge is only approximate: the exact one needs 125 cells more
    voronoi3: "vec3 voronoi3Hash(vec3 cell) {\n" +
        "      vec3 p = fract(cell * vec3(0.1031, 0.1030, 0.0973));\n" +
        "      p += dot(p, p.yxz + 33.33);\n" +
        "      return fract((p.xxy + p.yxx) * p.zyx);\n" +
        "}\n" +
        "vec3 voronoi3(vec3 p, float time, float jitter) {\n" +
        "      vec3 cell = floor(p);\n" +
        "      vec3 f = fract(p);\n" +
        "      float nearest = 8.0;\n" +
        "      float second = 8.0;\n" +
        "      float number = 0.0;\n" +
        "      for (int z = -1; z <= 1; z++)\n" +
        "      for (int y = -1; y <= 1; y++)\n" +
        "      for (int x = -1; x <= 1; x++) {\n" +
        "            vec3 g = vec3(float(x), float(y), float(z));\n" +
        "            vec3 hash = voronoi3Hash(cell + g);\n" +
        "            float d = length(g + 0.5 + 0.5 * jitter * sin(time + 6.2831853 * hash) - f);\n" +
        "            if (d < nearest) {\n" +
        "                  second = nearest;\n" +
        "                  nearest = d;\n" +
        "                  number = fract(hash.x + hash.y + hash.z);\n" +
        "            } else {\n" +
        "                  second = min(second, d);\n" +
        "            }\n" +
        "      }\n" +
        "      return vec3(nearest, 0.5 * (second - nearest), number);\n" +
        "}\n"
};

// The variables of main that the function of a material may need, the rest are global
var glsl_locals = {
    fragment: {normal:"vec3", view_dir:"vec3", light_dir:"vec3", half_dir:"vec3", depth:"float", TBN:"mat3", screen_pos:"vec2"},
    vertex: {view_dir:"vec3", pixel_normal_ws:"vec3", reflected_vector:"vec3", depth:"float", screen_pos:"vec2"}
};

/**
 * A target is the adapter between the pieces and a language. All of them have these methods, so the pieces never ask which
 * target is running:
 *
 *   declare(type, name, value)     writes a new variable
 *   uniform(type, name, value)     declares a uniform
 *   operation(op, a, b)            a and b are names of variables, op is one of + - * /
 *   call(name, args, in_type)      calls a function of glsl, in_type is "float" if none of the arguments is a vector
 *   color(rgba)                    a color chosen by a person, as four numbers
 *   sample2D(id, uv)               reads a texture
 *   sampleCube(id, dir)            reads a cubemap
 *   readTexture(name, id, uv, texture_type)        declares a variable with a texture, that can be a normal map
 *   branch(type, name, a, b, codes, results)       if a > b, a < b, or they are equal. Each one has its code and its result
 *   fresnel(name, normal, exp)
 *   panner(type, name, uv, dx, dy, time)
 *   reflectedVector()              declares reflected_vector
 *   noise(name, uv, scale, octaves, time, type)    declares a float in 0..1. type is the one of uv, vec2 or vec3
 *   voronoi(name, uv, scale, time, jitter, type)   declares a vec3: distance to the point, distance to the edge, random number
 *   heightToNormal(name, height, next_x, next_y, strength, is_vertex)     declares a normal in world space. The next ones are the
 *                                  height in the next pixels, or null. There are no derivatives in the vertex shader, so it is
 *                                  zero there
 *   declaration                    regular expression that finds the name of the variables that are declared
 *   sceneDepth(name, mode, is_vertex)    declares the depth of what is behind the surface: the distance from the "surface", from the
 *                                  "camera", or from the camera but "linear", from 0 to 1. If the scene can't be read it is far
 *   frontFacing(name, is_vertex)   declares a float, 1 in the front of the surface and 0 in the back
 *   worldNormal(normal, is_vertex) a normal in the space of the object, in world space
 *   worldNormalHeader()            what worldNormal has to declare before main in the fragment shader, or nothing
 *   helper(name)                   code of a function that the ones above call, or nothing if the target adds it by itself
 *   materialFunction(call)         the function of a material that is inside another graph, see material_call.js. Returns {name, code, call}:
 *                                  the function and the line that calls it
 *   getInputDefault(name, material)   value of an input of Output that is not connected, when a material that has it is mixed
 *                                  with one that does not. The same number for the three channels of a color
 *   exportFile(shader, flags)      returns {name, content}, what is given to the user
 *   createPreview(code)            a shader that only shows a ShaderCode, a vec3, without light
 *
 *   createLive(shader)             only for the targets that can do it: a copy of a shader for an editor, with the numbers of the nodes
 *                                  as uniforms. They are in `values`, so a change of a number gives the same code with other values.
 *                                  What is exported does not have them
 *
 *   label                          name shown to people
 *   has_branches                   if `branch` writes the codes. If not, they have to be written before
 *   cubes_in_vertex                if cubemaps can be read in the vertex shader
 *   reads_scene                    if sceneDepth can read the scene
 *
 * This file has the ones that are the same in every dialect of GLSL. See webgl.js for what a dialect has to add.
 */
EZShaderLib.glsl = {
    has_branches: true,
    cubes_in_vertex: false,
    declaration: /\b(?:float|vec[234])\s+([A-Za-z_]\w*)\s*[=;]/g,

    getInputDefault: function(name)
    {
        return name == "refraction" ? 1.5 : name == "emission" || name == "vertex offset" ? 0 : 1;
    },

    materialFunction: function(call)
    {
        var lines = call.body.getItems().map(function(item){ return "      " + item.str; })
            .concat(call.outputs.map(function(output){ return "      out_" + output.name + " = " + output.value + ";\n"; })).join("");
        var locals = glsl_locals[call.is_vertex ? "vertex" : "fragment"];
        var used = Object.keys(locals).filter(function(name){ return new RegExp("\\b" + name + "\\b").test(lines); });
        var params = (call.uvs ? ["vec2 " + CodePiece.UVS] : [])
            .concat(used.map(function(name){ return locals[name] + " " + name; }),
                call.outputs.map(function(output){ return "out " + output.type + " out_" + output.name; }));
        var args = (call.uvs ? [call.uvs] : []).concat(used, call.outputs.map(function(output){ return output.variable; }));
        return {
            name: call.name,
            code: "\nvoid " + call.name + "(" + params.join(", ") + ") {\n" + lines + "}\n\n",
            call: call.outputs.map(function(output){ return output.type + " " + output.variable + ";\n      "; }).join("") +
                call.name + "(" + args.join(", ") + ");\n"
        };
    },

    declare: function(type, name, value) { return type + " " + name + " = " + value + ";\n"; },
    uniform: function(type, name) { return "uniform " + type + " " + name + ";\n"; },
    operation: function(op, a, b) { return a + " " + op + " " + b; },
    call: function(name, args) { return name + "(" + args.join(",") + ")"; },
    color: function(rgba) { return "vec4(" + rgba.slice(0, 3).join(",") + ", 1.0)"; },

    readTexture: function(name, id, uv, texture_type)
    {
        var code = this.declare("vec4", name, this.sample2D(id, uv));
        if(texture_type == EZShaderLib.NORMAL_MAP || texture_type == EZShaderLib.TANGENT_MAP)
            code += "      " + name + " = (2.0 * " + name + " )-1.0;\n";
        if(texture_type == EZShaderLib.TANGENT_MAP)
            code += "      " + name + " = vec4(TBN * " + name + ".xyz, 1.0);\n";
        return code;
    },

    branch: function(type, name, a, b, codes, results)
    {
        var bodies = results.map(function(result, i){
            return (codes[i] || "") + (result ? "         " + name + " = " + result + ";\n" : "");
        });
        return type + " " + name + ";\n" +
            "      if(" + a + " > " + b + ")\n" +
            "      {\n" +
            bodies[0] +
            "      } else if (" + a + " < " + b + "){\n" +
            bodies[1] +
            "      } else {\n" +
            bodies[2] +
            "      }\n";
    },

    fresnel: function(name, normal, exp)
    {
        return "float fresnel_" + name + " = dot(" + normal + ", -view_dir);\n" +
            "      float " + name + " = pow( 1.0 - clamp(fresnel_" + name + ",0.0,1.0), " + exp + ");\n";
    },

    panner: function(type, name, uv, dx, dy, time)
    {
        return type + " " + name + " = " + uv + ";\n" +
            "      " + name + ".x += " + dx + " * " + time + ";\n" +
            "      " + name + ".y += " + dy + " * " + time + ";\n";
    },

    noise: function(name, uv, scale, octaves, time, type)
    {
        if(type == "vec3")
            return this.declare("float", name, "fractalNoise(" + uv + " * " + scale + " + vec3(0.0, 0.0, " + time + "), " + octaves + ")");
        return this.declare("float", name, "fractalNoise(vec3(" + uv + " * " + scale + ", " + time + "), " + octaves + ")");
    },

    voronoi: function(name, uv, scale, time, jitter, type)
    {
        return this.declare("vec3", name, (type == "vec3" ? "voronoi3(" : "voronoi(") + uv + " * " + scale + ", " + time + ", " + jitter + ")");
    },

    // Mikkelsen 2010, Bump Mapping Unparametrized Surfaces on the GPU
    heightToNormal: function(name, height, next_x, next_y, strength, is_vertex)
    {
        var dx = next_x ? "(" + next_x + " - " + height + ")" : "dFdx(" + height + ")";
        var dy = next_y ? "(" + next_y + " - " + height + ")" : "dFdy(" + height + ")";
        if(is_vertex)
            return this.declare("vec3", name, "vec3(0.0)");
        return "vec3 " + name + "_x = cross(dFdy(v_pos), normal);\n" +
            "      vec3 " + name + "_y = cross(normal, dFdx(v_pos));\n" +
            "      float " + name + "_det = dot(dFdx(v_pos), " + name + "_x);\n" +
            "      vec3 " + name + "_slope = sign(" + name + "_det) * (" + dx + " * " + name + "_x + " + dy + " * " + name + "_y);\n" +
            "      vec3 " + name + " = normalize(abs(" + name + "_det) * normal - " + strength + " * " + name + "_slope);\n";
    },

    // the shader does not have the depth of the scene
    sceneDepth: function(name, mode) { return this.declare("float", name, mode == "linear" ? "1.0" : "1000.0"); },

    frontFacing: function(name, is_vertex) { return this.declare("float", name, is_vertex ? "1.0" : "gl_FrontFacing ? 1.0 : 0.0"); },
    worldNormal: function(normal) { return "normalize((" + this.model + " * vec4(" + normal + ", 0.0)).xyz)"; },
    worldNormalHeader: function() { return "uniform mat4 " + this.model + ";\n"; }, // the vertex shader always has it

    helper: function(name) { return EZShaderLib.glsl_helpers[name]; },

    createPreview: function(code) { return ShaderConstructor.createPreview(code); },

    reflectedVector: function()
    {
        return "vec3 pixel_normal_ws = normal;\n" +
            "      vec3 reflected_vector = reflect(view_dir,pixel_normal_ws);\n";
    }
};

/**
 * The dialects of GLSL have the methods of glsl.js, and add this for ShaderConstructor:
 *
 *   vertex_header             first lines of the vertex shader
 *   fragment_header           first lines of the fragment shader
 *   attribute                 keyword of the vertex attributes
 *   vertex_varying            keyword of the varyings, in the vertex shader
 *   fragment_varying          keyword of the varyings, in the fragment shader
 *   position, normal, uv      names of the vertex attributes
 *   matrices                  declaration of the matrices, for the vertex shader
 *   model, mvp                the model matrix, and the one that goes from the model to the screen
 *   instance                  number of the copy of the mesh, a float
 *   eye                       uniform with the position of the camera, in world space
 *   output                    variable with the final color
 *   sample2D, sampleCube, exportFile
 *
 * The rest of the uniforms (u_time, u_light_dir...) have the same name in all of them.
 */

// WebGL 1, with the names that litegl.js gives to the attributes and ez-render to the uniforms
EZShaderLib.targets.webgl = Object.assign({}, EZShaderLib.glsl, {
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
    instance: "0.0", // WebGL 1 does not have it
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
});

function toTemplateLiteral(code)
{
    return "`" + code.replace(/[\\`]|\$\{/g, "\\$&") + "`";
}

function exportTextures(shader, textures)
{
    if(!textures){
        textures = {};
        shader.samplers.forEach(function(sampler){
            textures[sampler.uniform] = {name: sampler.name, cube: sampler.cube};
        });
    }
    return "// Textures of the shader, by uniform. They are not included.\n" +
        "export const textures = " + JSON.stringify(textures, null, 4) + ";\n\n";
}

// How to draw the copies of the mesh, for the files of three.js
function getInstancesComment(shader, start)
{
    return shader.instances > 1 ? start + "It is made for " + shader.instances + " copies of the mesh: new THREE.InstancedMesh(geometry, material, " +
        shader.instances + ")\n" : "";
}

// three.js, as a RawShaderMaterial. It is GLSL ES 3.0: three.js only works with WebGL 2, and the
// derivatives used by the normal maps are not available there with GLSL ES 1.0.
// The matrices and cameraPosition are given by three.js. It also adds the #version line.
EZShaderLib.targets.three = Object.assign({}, EZShaderLib.glsl, {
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
    instance: "float(gl_InstanceID)",
    eye: "cameraPosition",
    output: "frag_color",

    sample2D: function(id, uv) { return "texture(" + id + ", " + uv + ")"; },
    sampleCube: function(id, dir) { return "texture(" + id + ", " + dir + ")"; },

    // The uniform u_values has four of the `values` in each vector, the number of uniforms is limited
    createLive: function(shader)
    {
        var values = [];
        var codes = [shader.vertex_code, shader.fragment_code].map(function(code){
            var start = code.search(/^void (main|material_\w+)\(/m); // the functions of the materials are before main
            return [code.slice(0, start), EZShaderLib.replaceValues(code.slice(start), function(value){
                var i = values.push(value) - 1;
                return "u_values[" + Math.floor(i / 4) + "]." + "xyzw".charAt(i % 4);
            })];
        }).map(function(parts){
            return parts.join(values.length ? "uniform vec4 u_values[" + Math.ceil(values.length / 4) + "];\n" : "");
        });
        return Object.assign({}, shader, {vertex_code: codes[0], fragment_code: codes[1], values: values});
    },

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
                getInstancesComment(shader, "// ") +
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
});

// The node materials of three.js (MeshStandardNodeMaterial...), written in TSL, that is javascript. The graph only gives the
// inputs of the material, and three.js does the lighting: so it works with the lights, shadows, fog and environment of any scene.
//
// The pieces write the same variables as in GLSL, one per line: "const mul_3 = mul(color_1, float_2);". Only functions are
// used, because javascript has no operators for vectors.
(function(){

// Inputs of the Output node that each material uses
var LIT = ["albedo", "normal", "emission", "alpha", "alpha clip", "vertex offset", "ao"];
var STANDARD = LIT.concat("metalness", "roughness");
var MATERIALS = {
    standard: {label: "Standard", type: "MeshStandardNodeMaterial", inputs: STANDARD},
    physical: {label: "Physical", type: "MeshPhysicalNodeMaterial", inputs: STANDARD.concat("specular", "refraction", "clearcoat",
        "clearcoat roughness", "sheen", "sheen roughness", "iridescence", "transmission", "thickness")},
    phong: {label: "Phong", type: "MeshPhongNodeMaterial", inputs: LIT.concat("specular", "gloss")},
    lambert: {label: "Lambert", type: "MeshLambertNodeMaterial", inputs: LIT},
    toon: {label: "Toon", type: "MeshToonNodeMaterial", inputs: LIT},
    basic: {label: "Basic", type: "MeshBasicNodeMaterial", inputs: ["albedo", "alpha", "alpha clip", "vertex offset"]}
};

// Only the physically based materials call it albedo
["phong", "lambert", "toon", "basic"].forEach(function(id){ MATERIALS[id].labels = {albedo: "color"}; });

// Property of the material for each input, the ones that are not here need more than that
var PROPERTIES = {
    "albedo": "colorNode",
    "emission": "emissiveNode",
    "alpha": "opacityNode",
    "ao": "aoNode",
    "metalness": "metalnessNode",
    "roughness": "roughnessNode",
    "refraction": "iorNode",
    "clearcoat": "clearcoatNode",
    "clearcoat roughness": "clearcoatRoughnessNode",
    "sheen": "sheenNode",
    "sheen roughness": "sheenRoughnessNode",
    "iridescence": "iridescenceNode",
    "transmission": "transmissionNode",
    "thickness": "thicknessNode"
};

// What a graph can call. Anything else is an error, see checkCode.
var FUNCTIONS = ["float", "vec2", "vec3", "vec4", "texture", "cubeTexture", "add", "sub", "mul", "div", "length", "exp", "exp2",
    "sin", "normalize", "cos", "tan", "asin", "acos", "atan", "abs", "sign", "floor", "ceil", "fract", "distance", "dot", "cross",
    "reflect", "mod", "min", "max", "step", "pow", "refract", "mix", "smoothstep", "clamp", "negate", "select", "greaterThan", "lessThan",
    "dFdx", "dFdy", "fwidth", "fractalNoise", "voronoi", "voronoi3", "sceneDistance",
    "sceneCameraDistance", "sceneLinearDepth", "sqrt", "log", "frontFacing", "negateOnBackSide", "transformDirection", "modelWorldMatrix"];

// Values of the materials of three.js for the inputs that are not connected, the others are 1
var DEFAULTS = {"emission": 0, "vertex offset": 0, "metalness": 0, "refraction": 1.5, "clearcoat": 0, "clearcoat roughness": 0, "sheen": 0,
    "iridescence": 0, "transmission": 0, "thickness": 0, "gloss": 30};

// Functions that are not in three.js, they are only written if they are used. The same as the ones of glsl_helpers.js, so the
// patterns do not change with the target.
var HELPERS = {
    sceneDistance: [
        "// from the surface to what is behind it, in the direction of the camera",
        "const sceneDistance = () => distance(getViewPosition(screenUV, viewportDepthTexture(screenUV).x, cameraProjectionMatrixInverse), positionView);"
    ],
    sceneCameraDistance: [
        "// from the camera to what is behind the surface, straight ahead",
        "const sceneCameraDistance = () => negate(getViewPosition(screenUV, viewportDepthTexture(screenUV).x, cameraProjectionMatrixInverse).z);"
    ],
    sceneLinearDepth: [
        "// the same, from 0 to 1",
        "const sceneLinearDepth = () => div(sub(negate(getViewPosition(screenUV, viewportDepthTexture(screenUV).x, cameraProjectionMatrixInverse).z), cameraNear), sub(cameraFar, cameraNear));"
    ],
    fractalNoise: [
        "const noiseGradient = Fn(([position]) => {",
        "    const p = fract(position.mul(vec3(0.1031, 0.1030, 0.0973))).toVar();",
        "    p.addAssign(dot(p, p.yxz.add(33.33)));",
        "    return fract(p.xxy.add(p.yxx).mul(p.zyx)).mul(2.0).sub(1.0);",
        "}, { position: 'vec3', return: 'vec3' });",
        "const gradientNoise = Fn(([p]) => {",
        "    const i = floor(p).toVar();",
        "    const f = fract(p).toVar();",
        "    const u = f.mul(f).mul(f).mul(f.mul(f.mul(6.0).sub(15.0)).add(10.0)).toVar();",
        "    const corner = (x, y, z) => dot(noiseGradient(i.add(vec3(x, y, z))), f.sub(vec3(x, y, z)));",
        "    const side = (z) => mix(mix(corner(0, 0, z), corner(1, 0, z), u.x), mix(corner(0, 1, z), corner(1, 1, z), u.x), u.y);",
        "    return mix(side(0), side(1), u.z);",
        "}, { p: 'vec3', return: 'float' });",
        "const fractalNoise = (p, octaves) => {",
        "    let sum = float(0.0), total = 0, amplitude = 1;",
        "    for (let i = 0; i < octaves; i++) {",
        "        sum = sum.add(gradientNoise(p).mul(amplitude));",
        "        total += amplitude;",
        "        amplitude *= 0.5;",
        "        p = p.mul(2.0).add(17.3);",
        "    }",
        "    return clamp(sum.mul(0.9 / total).add(0.5), 0.0, 1.0);",
        "};"
    ],
    voronoi: [
        "const voronoiHash = Fn(([cell]) => {",
        "    const p = fract(cell.xyx.mul(vec3(0.1031, 0.1030, 0.0973))).toVar();",
        "    p.addAssign(dot(p, p.yzx.add(33.33)));",
        "    return fract(p.xxy.add(p.yzz).mul(p.zyx));",
        "}, { cell: 'vec2', return: 'vec3' });",
        "const voronoiPoint = Fn(([cell, time, jitter]) => sin(voronoiHash(cell).xy.mul(6.2831853).add(time)).mul(jitter).mul(0.5).add(0.5),",
        "    { cell: 'vec2', time: 'float', jitter: 'float', return: 'vec2' });",
        "// x: distance to the nearest point, y: distance to the edge of the cell, z: random number of the cell",
        "const voronoi = Fn(([p, time, jitter]) => {",
        "    const cell = floor(p).toVar();",
        "    const f = fract(p).toVar();",
        "    const nearest = vec2(8.0).toVar();",
        "    const nearest_cell = vec2(0.0).toVar();",
        "    Loop({ start: -1, end: 1, condition: '<=' }, { start: -1, end: 1, condition: '<=' }, ({ i, j }) => {",
        "        const g = vec2(float(j), float(i)).toVar();",
        "        const r = g.add(voronoiPoint(cell.add(g), time, jitter)).sub(f).toVar();",
        "        If(dot(r, r).lessThan(dot(nearest, nearest)), () => {",
        "            nearest.assign(r);",
        "            nearest_cell.assign(g);",
        "        });",
        "    });",
        "    // https://iquilezles.org/articles/voronoilines/",
        "    const edge = float(8.0).toVar();",
        "    Loop({ start: -2, end: 2, condition: '<=' }, { start: -2, end: 2, condition: '<=' }, ({ i, j }) => {",
        "        const g = nearest_cell.add(vec2(float(j), float(i))).toVar();",
        "        const r = g.add(voronoiPoint(cell.add(g), time, jitter)).sub(f).toVar();",
        "        const side = r.sub(nearest).toVar();",
        "        If(dot(side, side).greaterThan(0.00001), () => {",
        "            edge.assign(min(edge, dot(nearest.add(r).mul(0.5), normalize(side))));",
        "        });",
        "    });",
        "    return vec3(length(nearest), edge, voronoiHash(cell.add(nearest_cell)).z);",
        "}, { p: 'vec2', time: 'float', jitter: 'float', return: 'vec3' });"
    ],
    voronoi3: [
        "const voronoi3Hash = Fn(([cell]) => {",
        "    const p = fract(cell.mul(vec3(0.1031, 0.1030, 0.0973))).toVar();",
        "    p.addAssign(dot(p, p.yxz.add(33.33)));",
        "    return fract(p.xxy.add(p.yxx).mul(p.zyx));",
        "}, { cell: 'vec3', return: 'vec3' });",
        "// x: distance to the nearest point, y: more or less the distance to the edge of the cell, z: random number of the cell",
        "const voronoi3 = Fn(([p, time, jitter]) => {",
        "    const cell = floor(p).toVar();",
        "    const f = fract(p).toVar();",
        "    const nearest = float(8.0).toVar();",
        "    const second = float(8.0).toVar();",
        "    const number = float(0.0).toVar();",
        "    const range = { start: -1, end: 1, condition: '<=' };",
        "    Loop(range, range, range, ({ i, j, k }) => {",
        "        const g = vec3(float(k), float(j), float(i)).toVar();",
        "        const hash = voronoi3Hash(cell.add(g)).toVar();",
        "        const d = length(g.add(0.5).add(sin(hash.mul(6.2831853).add(time)).mul(jitter).mul(0.5)).sub(f)).toVar();",
        "        If(d.lessThan(nearest), () => {",
        "            second.assign(nearest);",
        "            nearest.assign(d);",
        "            number.assign(fract(hash.x.add(hash.y).add(hash.z)));",
        "        }).Else(() => {",
        "            second.assign(min(second, d));",
        "        });",
        "    });",
        "    return vec3(nearest, second.sub(nearest).mul(0.5), number);",
        "}, { p: 'vec3', time: 'float', jitter: 'float', return: 'vec3' });"
    ]
};

// The variables that pieces expect to find, with the ones that they need. They are only written if they are used.
var FRAGMENT_VARIABLES = [
    ["u_time", [], ["const u_time = time;"]],
    ["u_frame_time", [], ["const u_frame_time = deltaTime;"]],
    ["v_coord", [], ["const v_coord = uv();"]],
    ["v_pos", [], ["const v_pos = positionWorld;"]],
    ["v_local_pos", [], ["const v_local_pos = positionLocal;"]],
    ["v_instance", [], ["const v_instance = float(instanceIndex);"]],
    ["v_local_normal", [], ["const v_local_normal = normalLocal;"]],
    ["view_dir", ["v_pos"], ["const view_dir = normalize(sub(v_pos, cameraPosition));"]],
    ["depth", [], ["const depth = div(mul(cameraFar, sub(negate(positionView.z), cameraNear)), sub(cameraFar, cameraNear));"]],
    ["screen_pos", [], ["const screen_point = getScreenPosition(positionView, cameraProjectionMatrix); // from the top",
        "const screen_pos = vec2(screen_point.x, sub(1.0, screen_point.y));"]],
    ["normal", [], ["let normal = negateOnBackSide(normalWorldGeometry);"]],
    ["TBN", ["normal", "v_pos", "v_coord"], [
        "// from tangent to world space, http://www.thetenthplanet.de/archives/1180",
        "const dp1 = cross(normal, dFdx(v_pos));",
        "const dp2 = cross(dFdy(v_pos), normal);",
        "const duv1 = dFdx(v_coord);",
        "const duv2 = dFdy(v_coord);",
        "const tangent = add(mul(dp2, duv1.x), mul(dp1, duv2.x));",
        "const bitangent = add(mul(dp2, duv1.y), mul(dp1, duv2.y));",
        "const invmax = inverseSqrt(max(dot(tangent, tangent), dot(bitangent, bitangent)));",
        "const TBN = mat3(mul(tangent, invmax), mul(bitangent, invmax), normal);"
    ]]
];
var VERTEX_VARIABLES = [
    ["u_time", [], ["const u_time = time;"]],
    ["u_frame_time", [], ["const u_frame_time = deltaTime;"]],
    ["v_coord", [], ["const v_coord = uv();"]],
    ["v_pos", [], ["const v_pos = mul(modelWorldMatrix, vec4(positionLocal, 1.0)).xyz;"]],
    ["v_local_pos", [], ["const v_local_pos = positionLocal;"]],
    ["v_instance", [], ["const v_instance = float(instanceIndex);"]],
    ["v_local_normal", [], ["const v_local_normal = normalLocal;"]],
    ["view_dir", ["v_pos"], ["const view_dir = normalize(sub(v_pos, cameraPosition));"]],
    ["depth", ["v_pos"], ["const depth = v_pos.z;"]],
    ["screen_pos", ["v_pos"], ["const screen_point = getScreenPosition(mul(cameraViewMatrix, vec4(v_pos, 1.0)).xyz, cameraProjectionMatrix);",
        "const screen_pos = vec2(screen_point.x, sub(1.0, screen_point.y));"]],
    ["normal", [], ["const normal = transformDirection(normalLocal, modelWorldMatrix);"]],
    ["pixel_normal_ws", ["normal"], ["const pixel_normal_ws = normal;"]],
    ["reflected_vector", ["normal", "view_dir"], ["const reflected_vector = reflect(view_dir, normal);"]]
];

var IMPORTS = FUNCTIONS.concat("mat3", "uniform", "uv", "time", "deltaTime", "positionWorld", "positionView", "positionLocal", "instanceIndex",
    "normalLocal", "normalWorldGeometry", "cameraPosition", "cameraNear", "cameraFar", "cameraViewMatrix",
    "cameraProjectionMatrix", "getScreenPosition", "viewportOpaqueMipTexture", "inverseSqrt", "greaterThanEqual", "Fn", "If", "Loop",
    "getViewPosition", "screenUV", "viewportDepthTexture", "cameraProjectionMatrixInverse")
    .filter(function(name){ return !HELPERS[name]; });

function getWords(code)
{
    var words = {};
    (code.replace(/\/\/.*$/gm, "").match(/(^|[^.\w])[A-Za-z_]\w*/gm) || []).forEach(function(word){
        words[word.replace(/^[^A-Za-z_]+/, "")] = true;
    });
    return words;
}

/**
 * Graphs are files that people share, and here their code is javascript that runs in the page. So a line can only be a new
 * variable made with the functions above, numbers and the variables that already exist: there is no way to reach anything else.
 */
function checkCode(lines, known)
{
    var names = Object.create(null);
    FUNCTIONS.concat(known).forEach(function(name){ names[name] = true; });
    lines.forEach(function(line){
        var call = /^const \{ (\w+: \w+(?:, \w+: \w+)*) \} = (material_\w+)\((\w*)\);$/.exec(line);
        if(call){ // the function of a material, its name is in `known`
            checkExpression(call[2] + "(" + call[3] + ")", names, line);
            call[1].split(", ").forEach(function(output){ names[output.split(": ")[1]] = true; });
            return;
        }
        var parts = /^(?:const ([A-Za-z_]\w*)|normal) = (.+?)(?:\.toVar\(\))?;$/.exec(line);
        if(!parts)
            throw new Error("Not a valid line: " + line);
        checkExpression(parts[2], names, line);
        if(parts[1])
            names[parts[1]] = true;
    });
    return names;
}

function checkExpression(code, names, line)
{
    var rest = code.replace(/\s*(?:(\d+(?:\.\d*)?)(?![\w.])|([A-Za-z_]\w*)|\.[xyzwrgba]{1,4}(?!\w)|[(),-])\s*/g, function(text, number, name){
        if(name && !names[name])
            throw new Error(name + " does not exist, in: " + (line || code));
        return "";
    });
    if(rest)
        throw new Error("Not a valid value: " + (line || code));
}

// The functions of the materials that are inside the graph. They can read what is declared before them
function checkFunctions(functions, known)
{
    return functions.reduce(function(known, item){
        var names = checkCode(item.lines, known.concat(item.has_uvs ? CodePiece.UVS : []));
        item.values.forEach(function(value){ checkExpression(value, names); });
        return known.concat(item.name);
    }, known);
}

function joinFunctions(functions)
{
    return functions.reduce(function(code, item){ return code.concat(item.code); }, []);
}

function getLines(piece)
{
    return piece.getItems()
        .reduce(function(lines, item){ return lines.concat(item.str.split("\n")); }, [])
        .map(function(line){ return line.trim().replace(/,(?=\S)/g, ", "); }).filter(Boolean);
}

// The variables that `lines`, `functions` or `values` need, then the functions, and then the lines
function writeStage(variables, functions, lines, values)
{
    functions = joinFunctions(functions);
    var used = getWords(functions.concat(lines, values).join("\n"));
    variables.slice().reverse().forEach(function(variable){
        if(used[variable[0]])
            variable[1].forEach(function(name){ used[name] = true; });
    });
    var before = variables.filter(function(variable){ return used[variable[0]]; });
    return {
        names: before.map(function(variable){ return variable[0]; }),
        code: before.reduce(function(code, variable){ return code.concat(variable[2]); }, []).concat(functions, lines)
    };
}

function getConstantValue(type, value)
{
    var numbers = value.replace(/^vec\d\((.*)\)$/, "$1").split(",").map(Number);
    if(numbers.some(isNaN))
        throw new Error("Not a valid value: " + value);
    return type == "float" ? String(numbers[0]) : "new THREE.Vector" + numbers.length + "(" + numbers.join(", ") + ")";
}

EZShaderLib.targets["three-nodes"] = {
    label: "three.js",
    has_branches: false,
    cubes_in_vertex: true,
    reads_scene: true,
    declaration: /\bconst\s+([A-Za-z_]\w*)\s*=/g,
    materials: MATERIALS,
    default_material: "phong", // the most similar to the lighting of the other targets, for the graphs that do not say it

    getMaterial: function(id)
    {
        return Object.prototype.hasOwnProperty.call(MATERIALS, id) ? MATERIALS[id] : MATERIALS[this.default_material];
    },

    getInputDefault: function(name, material_id)
    {
        if(name == "specular" && this.getMaterial(material_id) === MATERIALS.phong)
            return 0.0056; // 0x111111 in linear
        return DEFAULTS.hasOwnProperty(name) ? DEFAULTS[name] : 1;
    },

    // It is inside createMaterial, so it can read the variables that are declared there
    materialFunction: function(call)
    {
        var lines = getLines(call.body);
        var results = call.outputs.map(function(output){ return output.name + ": " + output.value; });
        return {
            name: call.name,
            has_uvs: !!call.uvs,
            lines: lines,
            values: call.outputs.map(function(output){ return output.value; }),
            code: ["const " + call.name + " = (" + (call.uvs ? CodePiece.UVS : "") + ") => {"]
                .concat(lines.concat("return { " + results.join(", ") + " };").map(function(line){ return "    " + line; }), "};"),
            call: "const { " + call.outputs.map(function(output){ return output.name + ": " + output.variable; }).join(", ") + " } = " +
                call.name + "(" + (call.uvs || "") + ");\n"
        };
    },

    declare: function(type, name, value)
    {
        if(/^-?[\d.]+$/.test(value))
            value = "float(" + value + ")";
        // WebGPU calculates what only has constants while it compiles, and something like 1 / 0 is an error there.
        // With a variable it is the same as in GLSL.
        if(/^\w+\([-\d., ]*\)$/.test(value))
            value += ".toVar()";
        return "const " + name + " = " + value + ";\n";
    },
    operation: function(op, a, b) { return {"+": "add", "-": "sub", "*": "mul", "/": "div"}[op] + "(" + a + "," + b + ")"; },
    uniform: function(type, name, value) { return "uniform " + type + " " + name + " = " + value + ";\n"; },
    // the functions have the same names, but the ones of WebGPU do not accept a float when it makes little sense
    call: function(name, args, in_type)
    {
        if(in_type == "float")
            name = {dot: "mul", normalize: "sign"}[name] || name;
        return name + "(" + args.join(",") + ")";
    },
    readTexture: function(name, id, uv, texture_type)
    {
        var value = this.sample2D(id, uv);
        if(texture_type == EZShaderLib.NORMAL_MAP)
            value = "sub(mul(" + value + ",2.0),1.0)";
        else if(texture_type == EZShaderLib.TANGENT_MAP)
            value = "vec4(mul(TBN,sub(mul(" + value + ".xyz,2.0),1.0)),1.0)";
        return this.declare("vec4", name, value);
    },
    branch: function(type, name, a, b, codes, results)
    {
        return this.declare(type, name, "select(greaterThan(" + a + "," + b + ")," + results[0] +
            ",select(lessThan(" + a + "," + b + ")," + results[1] + "," + results[2] + "))");
    },
    fresnel: function(name, normal, exp)
    {
        return this.declare("float", name, "pow(sub(1.0,clamp(dot(" + normal + ",negate(view_dir)),0.0,1.0))," + exp + ")");
    },
    panner: function(type, name, uv, dx, dy, time)
    {
        return this.declare(type, name, "add(" + uv + ",mul(vec2(" + dx + "," + dy + ")," + time + "))");
    },
    noise: function(name, uv, scale, octaves, time, type)
    {
        if(type == "vec3")
            return this.declare("float", name, "fractalNoise(add(mul(" + uv + "," + scale + "),vec3(0.0,0.0," + time + "))," + octaves + ")");
        return this.declare("float", name, "fractalNoise(vec3(mul(" + uv + "," + scale + ")," + time + ")," + octaves + ")");
    },
    voronoi: function(name, uv, scale, time, jitter, type)
    {
        return this.declare("vec3", name, (type == "vec3" ? "voronoi3" : "voronoi") + "(mul(" + uv + "," + scale + ")," + time + "," + jitter + ")");
    },
    heightToNormal: function(name, height, next_x, next_y, strength, is_vertex)
    {
        var dx = next_x ? "sub(" + next_x + "," + height + ")" : "dFdx(" + height + ")";
        var dy = next_y ? "sub(" + next_y + "," + height + ")" : "dFdy(" + height + ")";
        if(is_vertex)
            return this.declare("vec3", name, "vec3(0.0,0.0,0.0)");
        var x = name + "_x", y = name + "_y", det = name + "_det", slope = name + "_slope";
        return this.declare("vec3", x, "cross(dFdy(v_pos),normal)") +
            this.declare("vec3", y, "cross(normal,dFdx(v_pos))") +
            this.declare("float", det, "dot(dFdx(v_pos)," + x + ")") +
            this.declare("vec3", slope, "mul(sign(" + det + "),add(mul(" + dx + "," + x + "),mul(" + dy + "," + y + ")))") +
            this.declare("vec3", name, "normalize(sub(mul(abs(" + det + "),normal),mul(" + slope + "," + strength + ")))");
    },
    sceneDepth: function(name, mode, is_vertex)
    {
        if(is_vertex)
            return this.declare("float", name, mode == "linear" ? "1.0" : "1000.0");
        return this.declare("float", name, {camera: "sceneCameraDistance()", linear: "sceneLinearDepth()"}[mode] || "sceneDistance()");
    },
    frontFacing: function(name, is_vertex) { return this.declare("float", name, is_vertex ? "1.0" : "select(frontFacing,1.0,0.0)"); },
    worldNormal: function(normal, is_vertex)
    {
        var world = "transformDirection(" + normal + ",modelWorldMatrix)";
        return is_vertex ? world : "negateOnBackSide(" + world + ")";
    },
    worldNormalHeader: function() { return ""; },
    helper: function() { return ""; }, // createShader adds the ones of HELPERS
    reflectedVector: function() { return this.declare("vec3", "reflected_vector", "reflect(view_dir,normal)"); },
    sample2D: function(id, uv) { return "texture(" + id + ", " + uv + ")"; },
    sampleCube: function(id, dir) { return "cubeTexture(" + id + ", " + dir + ")"; },

    // Colors are chosen in sRGB, and three.js calculates the light with linear ones
    color: function(rgba)
    {
        return "vec4(" + EZShaderLib.toLinear(rgba).map(function(value){ return value.toFixed(5); }).join(",") + ")";
    },

    // The material has the uniforms in live_values, in the order of `values`
    createLive: function(shader)
    {
        var values = [];
        var is_material = false; // before it there are only the functions of HELPERS
        var lines = shader.material_code.split("\n").map(function(line){
            is_material = is_material || /^const material = /.test(line);
            if(!is_material || !/^\s*(const \w+|normal) = /.test(line))
                return line;
            if(/ = uniform\(/.test(line)) // it gets its value from the globals
                return line.replace(/([(,]\s*)-?\d+(\.\d+)?(e-?\d+)?(?=[,)])/g, "$10");
            return EZShaderLib.replaceValues(line, function(value){ return "live_" + (values.push(value) - 1); });
        });
        if(!values.length)
            return Object.assign({}, shader, {material_code: lines.join("\n"), values: values});
        var names = values.map(function(value, i){ return "live_" + i; });
        lines.splice(lines.findIndex(function(line){ return /^const material = /.test(line); }) + 1, 0,
            "const [" + names.join(", ") + "] = Array.from({ length: " + names.length + " }, () => uniform(0));",
            "material.live_values = [" + names.join(", ") + "];");
        return Object.assign({}, shader, {
            material_code: lines.join("\n"),
            imports: shader.imports.indexOf("uniform") == -1 ? shader.imports.concat("uniform") : shader.imports,
            values: values
        });
    },

    createPreview: function(code) { return this.createShader("basic", {albedo: code}); },

    /**
     * Writes a function body that makes the material
     * @param {String} material_id one of `materials`
     * @param {Object} codes ShaderCode of the connected inputs, by name of the input
     * @return {Object} material_code, imports (names of three/tsl that it uses) and uniforms (glsl type of the textures, by name)
     */
    createShader: function(material_id, codes)
    {
        var material = this.getMaterial(material_id);
        var fragment = new CodePiece();
        var vertex = new CodePiece();
        var vars = {};
        material.inputs.forEach(function(name){
            if(!codes[name] || !codes[name].getOutputVar())
                return;
            vars[name] = codes[name].getOutputVar();
            if(name == "vertex offset")
                vertex.merge(codes[name].vertex);
            else
                fragment.merge(codes[name].fragment);
        });

        // uniforms
        var samplers = {}, uniforms = [], declared = [];
        [fragment, vertex].forEach(function(piece){
            var header = piece.getHeader();
            Object.keys(header).forEach(function(id){
                var parts = /^uniform (\w+) ([A-Za-z_]\w*)(?: = (.*))?;\s*$/.exec(header[id]);
                if(!parts)
                    throw new Error("Not a valid uniform: " + header[id]);
                var type = parts[1], name = parts[2];
                if(samplers[name] || declared.indexOf(name) != -1)
                    return;
                if(/^sampler/.test(type)){
                    samplers[name] = type;
                } else {
                    declared.push(name);
                    uniforms.push([name, getConstantValue(type, parts[3])]);
                }
            });
        });
        if(vars["alpha clip"])
            uniforms.push(["u_alpha_threshold", "0.5"]);
        var known = Object.keys(samplers).concat(declared);

        // values
        var assigned = [];
        var values = {};
        for(var name in vars)
            if(name != "vertex offset")
                values[name] = name == "albedo" || name == "emission" || name == "sheen" ? vars[name] + ".xyz" : vars[name];
        var adds_refraction = vars.refraction && vars.albedo && !vars.transmission;
        Object.keys(PROPERTIES).forEach(function(name){
            if(adds_refraction && (name == "emission" || name == "thickness"))
                return; // they are written with the refraction
            if(values[name])
                assigned.push("material." + PROPERTIES[name] + " = " + values[name] + ";");
        });
        if(vars.normal)
            assigned.push("material.normalNode = transformDirection(normal, cameraViewMatrix); // three.js wants it in view space");
        if(vars.specular)
            assigned.push(material === MATERIALS.phong ? "material.specularNode = vec3(" + vars.specular + ");"
                : "material.specularIntensityNode = " + vars.specular + ";");
        if(vars.gloss)
            assigned.push("material.shininessNode = " + vars.gloss + ";");
        if(vars["alpha clip"])
            assigned.push("material.maskNode = greaterThanEqual(" + vars["alpha clip"] + ", u_alpha_threshold);");
        if(adds_refraction){
            // The transmission of three.js is multiplied by the albedo. Here what is behind is added to it, like in the other
            // targets, so the albedo can be a reflection. With a backdrop three.js draws the material after what is behind.
            var thickness = vars.thickness || "1.0";
            assigned.push("const refracted_pos = add(v_pos, mul(refract(view_dir, normal, div(1.0, " + vars.refraction + ")), " + thickness + "));",
                "const refracted_uv = getScreenPosition(mul(cameraViewMatrix, vec4(refracted_pos, 1.0)).xyz, cameraProjectionMatrix);",
                "const refraction_color = viewportOpaqueMipTexture(refracted_uv).xyz;",
                "material.emissiveNode = " + (values.emission ? "add(" + values.emission + ", refraction_color)" : "refraction_color") + ";",
                "material.backdropNode = refraction_color;",
                "material.backdropAlphaNode = float(0.0); // it is already in emissiveNode");
            if(!vars.roughness) assigned.push("material.roughness = 0;");
        } else if(vars.refraction){ // it is seen as glass unless the graph says something else
            if(!vars.transmission) assigned.push("material.transmission = 1;");
            if(!vars.thickness) assigned.push("material.thickness = 1;");
            if(!vars.roughness) assigned.push("material.roughness = 0;");
        }

        var functions = fragment.writeCalls(false);
        var lines = getLines(fragment);
        var stage = writeStage(FRAGMENT_VARIABLES, functions, lines, Object.keys(values).map(function(name){ return values[name]; })
            .concat(vars.normal ? "normal" : [], adds_refraction ? ["normal", "view_dir", "v_pos"] : []));
        var names = checkCode(lines, checkFunctions(functions, known.concat(stage.names)));
        for(var name in values)
            checkExpression(values[name], names);

        var code = ["const material = new THREE." + material.type + "();"];
        Object.keys(samplers).forEach(function(name){
            code.push("const " + name + " = textures." + name + " || new THREE." + (samplers[name] == "samplerCube" ? "CubeTexture" : "Texture") + "();");
        });
        uniforms.forEach(function(uniform){ code.push("const " + uniform[0] + " = uniform(" + uniform[1] + ");"); });
        code = code.concat(stage.code, assigned);

        if(vars["vertex offset"]){
            var vertex_functions = vertex.writeCalls(true);
            var vertex_lines = getLines(vertex);
            var vertex_stage = writeStage(VERTEX_VARIABLES, vertex_functions, vertex_lines, [vars["vertex offset"]]);
            checkExpression(vars["vertex offset"], checkCode(vertex_lines, checkFunctions(vertex_functions, known.concat(vertex_stage.names))));
            var offset = codes["vertex offset"].is_vector ? vars["vertex offset"] : "mul(normalLocal, " + vars["vertex offset"] + ")";
            code = code.concat("{ // vertex shader", vertex_stage.code.concat("material.positionNode = add(positionLocal, " + offset + ");").map(function(line){ return "    " + line; }), "}");
        }
        if(uniforms.length)
            code.push("material.uniforms = { " + uniforms.map(function(uniform){ return uniform[0]; }).join(", ") + " };");

        var used = getWords(code.join("\n"));
        if((used.sceneDistance || used.sceneCameraDistance || used.sceneLinearDepth) && !vars.refraction && !vars.transmission)
            code.push("material.backdropNode = vec3(0.0); // only to draw it after what is behind",
                "material.backdropAlphaNode = float(0.0);");
        Object.keys(HELPERS).reverse().forEach(function(name){
            if(used[name])
                code = HELPERS[name].concat(code);
        });

        var material_code = code.join("\n");
        var words = getWords(material_code);
        return {
            material_code: material_code,
            imports: IMPORTS.filter(function(name){ return words[name]; }),
            uniforms: samplers
        };
    },

    /**
     * Runs the code of a shader
     * @param {Object} THREE the module three/webgpu
     * @param {Object} TSL the module three/tsl
     * @param {Object} textures by name of the uniform
     */
    createMaterial: function(shader, THREE, TSL, textures)
    {
        var create = Function.apply(null, ["THREE", "textures"].concat(shader.imports, shader.material_code + "\nreturn material;"));
        return create.apply(null, [THREE, textures].concat(shader.imports.map(function(name){ return TSL[name]; })));
    },

    // Properties of the material for the rendering flags of the editor. The strings are names of constants of THREE.
    getMaterialSettings: function(flags)
    {
        flags = flags || {};
        var mode = flags.blending ? flags.blending_mode : null;
        var factors = {
            substractive: ["ZeroFactor", "OneMinusSrcColorFactor"],
            multiplicative: ["ZeroFactor", "SrcColorFactor"],
            screen: ["OneFactor", "OneMinusSrcColorFactor"]
        }[mode] || ["SrcAlphaFactor", "OneMinusSrcAlphaFactor"];
        var is_custom = factors[0] != "SrcAlphaFactor";
        return {
            side: flags.two_sided ? "DoubleSide" : flags.flip_normals ? "BackSide" : "FrontSide",
            depthTest: flags.depth_test !== false,
            depthWrite: flags.depth_write !== false,
            transparent: !!flags.blending,
            blending: mode == "additive" ? "AdditiveBlending" : is_custom ? "CustomBlending" : "NormalBlending",
            blendSrc: factors[0],
            blendDst: factors[1],
            // the alpha of the canvas is not changed, or the page would be seen through the material
            blendSrcAlpha: is_custom ? "ZeroFactor" : null,
            blendDstAlpha: is_custom ? "OneFactor" : null
        };
    },

    exportFile: function(shader, flags)
    {
        var defaults = this.getMaterialSettings({});
        var settings = this.getMaterialSettings(flags);
        var code = shader.material_code.split("\n");
        Object.keys(settings).forEach(function(name){
            var value = settings[name];
            if(value !== defaults[name])
                code.push("material." + name + " = " + (typeof value == "string" ? "THREE." + value : value) + ";");
        });
        if(shader.globals && shader.globals.alpha_threshold && /\bu_alpha_threshold\b/.test(shader.material_code))
            code.push("material.uniforms.u_alpha_threshold.value = " + EZShaderLib.getGlobalValue(shader.globals.alpha_threshold) + ";");

        var textures = {};
        shader.samplers.forEach(function(sampler){
            textures[sampler.uniform] = {name: sampler.name, cube: !!sampler.cube, colorSpace: sampler.color ? "srgb" : ""};
        });
        var has_textures = shader.samplers.length > 0;
        var uses_transmission = /\.(transmission(Node)?|backdropNode) = /.test(shader.material_code);
        return {
            name: "material.three.js",
            content: "// Made with ez-shader-editor. A material of three.js (r188 or later) that works with the lights of your scene.\n" +
                "//\n" +
                "//   import { createMaterial" + (has_textures ? ", loadTextures" : "") + " } from './material.three.js';\n" +
                (has_textures ?
                "//   const urls = { " + shader.samplers.map(function(sampler){
                    return sampler.uniform + ": " + (sampler.cube ? "[px, nx, py, ny, pz, nz]" : "'...'"); }).join(", ") + " };\n" +
                "//   const material = createMaterial(await loadTextures(urls));\n" :
                "//   const material = createMaterial();\n") +
                "//   scene.add(new THREE.Mesh(geometry, material));\n" +
                getInstancesComment(shader, "//\n// ") +
                "//\n" +
                "// It needs WebGPURenderer, that also works in browsers with only WebGL 2. With WebGLRenderer, add this first:\n" +
                "//   import { WebGLNodesHandler } from 'three/addons/tsl/WebGLNodesHandler.js';\n" +
                "//   renderer.setNodesHandler(new WebGLNodesHandler());\n" +
                (uses_transmission ? "// but the transmission of this material is not supported there.\n" : "") +
                "import * as THREE from 'three/webgpu';\n" +
                (shader.imports.length ? "import { " + shader.imports.join(", ") + " } from 'three/tsl';\n" : "") + "\n" +
                (has_textures ?
                exportTextures(null, textures) +
                "// Loads the images with the settings that the material needs. If you load them in another way, set colorSpace too.\n" +
                "export async function loadTextures(urls) {\n" +
                "    const result = {};\n" +
                "    await Promise.all(Object.entries(textures).map(async ([uniform, { cube, colorSpace }]) => {\n" +
                "        if (!urls[uniform]) return;\n" +
                "        const texture = await new (cube ? THREE.CubeTextureLoader : THREE.TextureLoader)().loadAsync(urls[uniform]);\n" +
                "        texture.colorSpace = colorSpace;\n" +
                "        if (!cube) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;\n" +
                "        result[uniform] = texture;\n" +
                "    }));\n" +
                "    return result;\n" +
                "}\n\n" : "") +
                (/^material\.uniforms = /m.test(shader.material_code) ?
                "// The values that can be changed later are in material.uniforms, like material.uniforms.name.value = 1\n" : "") +
                "export function createMaterial(" + (has_textures ? "textures = {}" : "") + ") {\n" +
                code.concat("return material;").map(function(line){ return "    " + line + "\n"; }).join("") +
                "}\n"
        };
    }
};

})();

EZShaderLib.CodePiece = CodePiece;
EZShaderLib.ShaderCode = ShaderCode;
EZShaderLib.ShaderConstructor = ShaderConstructor;

if(typeof module !== "undefined" && module.exports)
    module.exports = EZShaderLib;
