// Generated from src/ of ez-node-shaderlib by its build.mjs. Do not edit.

/**
 * This library does not change litegraph: it has its own classes, ShaderNode, ShaderGraph and ShaderGraphCanvas, that
 * inherit from the ones of litegraph. So other graphs and nodes of the page are not affected.
 * Here are the functions that it adds to LiteGraph.
 */

LiteGraph.extendNodeTypeProperties = function(base_class, method_name, proto_method)
{
    if(!base_class.prototype)
        throw("Cannot register a simple object, it must be a class with a prototype");

    //extend class
    base_class.prototype.extraproperties = base_class.prototype.extraproperties || {};
    base_class.prototype.extraproperties[method_name] = proto_method;
};

LiteGraph.dispatchEvent = function(name, obj, element)
{
    var event = new Event(name, {bubbles:true, cancelable:true});
    event.eventName = name;
    event.data = obj;
    (element || document).dispatchEvent(event);
};

// to improve a lot
LiteGraph.removeExtension = function(name)
{
    return name.split('.')[0];
};

LiteGraph.hexToColor = function(color_hex, array)
{
    var hex = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(color_hex);
    var color = [1,2,3].map(function(i){ return (parseInt(hex[i], 16)/255).toFixed(3); });
    return array ? color.concat(1.0) : "vec4("+color.join(",")+", 1.0)";
};

LiteGraph.getOtputTypeFromMap = function(map)
{
    for(var key in map){
        if(key != "float")
            return key;
    }
    return "float";
};

/**
 * Like registerNodeType, for the nodes that generate code: they also get the methods of ShaderNode
 * @method registerShaderNodeType
 * @param {String} type name of the node and path
 * @param {Class} base_class class containing the structure of a node
 */
LiteGraph.registerShaderNodeType = function(type, base_class)
{
    for(var i in ShaderNode.prototype)
        if(!base_class.prototype[i])
            base_class.prototype[i] = ShaderNode.prototype[i];
    LiteGraph.registerNodeType(type, base_class);
};

/**
 * Base of the nodes that generate code. Register them with LiteGraph.registerShaderNodeType.
 */
function ShaderNode(title)
{
    this._ctor(title);
}

ShaderNode.prototype = Object.create(LGraphNode.prototype, {constructor: {value: ShaderNode}});

ShaderNode.prototype.is_shader_node = true;

(function(){

//*********************************************************************************
// ShaderNode: shader state
//*********************************************************************************

ShaderNode.prototype.initShaderState = function()
{
    this.options = this.options || {};
    this.shader_piece = this.shader_piece || null;
    this.codes = this.codes || []; //output codes in each output link channel
    this.node_path = this.node_path || []; //the functions that have to be executed in one graph path
    this.T_in_types = this.T_in_types || {}; // template types
    this.T_out_types = this.T_out_types || {}; // template types
    this.in_conected_using_T = this.in_conected_using_T || 0; // number of connected inputs using T types
};

ShaderNode.prototype._ctor = function(title)
{
    LGraphNode.prototype._ctor.call(this, title);
    this.initShaderState();
    this.addBasicProperties();
};

// called by LiteGraph.createNode, many nodes do not call _ctor
ShaderNode.prototype.onNodeCreated = function()
{
    this.initShaderState();
    for(var i in this.extraproperties)
        this.properties[i] = this.extraproperties[i];
    this.addBasicProperties();
};

ShaderNode.prototype.addBasicProperties = function()
{
    this.properties.is_global = false;
    this.properties.global_name = this.title;
    this.options = this.options || {};
    var is_global = this.options.is_global = this.options.is_global || {};
    is_global.reloadonchange = 1;
    is_global.callback = "callbackIsGlobal";
    is_global.hidden = is_global.hasOwnProperty("hidden") ? is_global.hidden : true;
    this.options.global_name = {hidden:!this.properties.is_global};
};

ShaderNode.prototype.callbackIsGlobal = function()
{
    this.setGlobalColor();
    this.options.global_name.hidden = !this.properties.is_global; // also when it is called again, like after loading it
};

ShaderNode.prototype.setGlobalColor = function()
{
    if(this.properties.is_global)
        this.color = "#AFA";
    else
        delete this.color;
};

ShaderNode.prototype.onSerialize = function(o)
{
    // these are the containers of the node, not copies
    if(o.inputs)
        o.inputs = LiteGraph.cloneObject(o.inputs);
    if(o.outputs)
        o.outputs = LiteGraph.cloneObject(o.outputs);
    // typed arrays are not saved as arrays
    o.pos = [o.pos[0], o.pos[1]];
    o.size = [o.size[0], o.size[1] - (this.preview_height || 0)];

    o.shader_piece = this.shader_piece;
    o.T_out_types = this.T_out_types;
    o.T_in_types = this.T_in_types;
    o.in_conected_using_T = this.in_conected_using_T;
    o.options = LiteGraph.cloneObject(this.options);
};

// The code is always generated again. Older graphs have it saved, but only as plain objects that cannot be used.
ShaderNode.prototype.onConfigure = function()
{
    this.codes = [];
};

// a clone starts without connections, so without types, and it is not global
ShaderNode.prototype.clone = function()
{
    var node = LGraphNode.prototype.clone.call(this);
    if(!node)
        return node;
    node.updateTypes();
    if(node.properties.is_global){
        node.properties.is_global = false;
        node.options.global_name.hidden = true;
        node.setGlobalColor();
    }
    return node;
};

/**
 * addInput for shader nodes
 * @method addShaderInput
 * @param {string} name
 * @param {string} type glsl type, empty if it accepts several
 * @param {Object} types glsl types that it accepts, like {vec3:1, vec4:1}
 * @param {Object} extra_info use_t:1 if the type depends on what is connected to the node, and types_list with the ones it can take
 */
ShaderNode.prototype.addShaderInput = function(name, type, types, extra_info)
{
    return this.addInput(name, type, Object.assign({types: types || {}}, extra_info));
};

/**
 * addOutput for shader nodes, with the same parameters as addShaderInput
 * @method addShaderOutput
 */
ShaderNode.prototype.addShaderOutput = function(name, type, types, extra_info)
{
    return this.addOutput(name, type, Object.assign({types: types || {}}, extra_info));
};

//*********************************************************************************
// ShaderNode: types
//*********************************************************************************

/**
 * computes the template types from the nodes connected to the inputs
 * @method updateTypes
 * @param {Number} skip_slot ignores what is connected to this input [optional]
 **/
ShaderNode.prototype.updateTypes = function(skip_slot)
{
    if(this.in_conected_using_T > 0){
        this.in_conected_using_T = 0;
        this.resetTypes();
    }
    if(!this.inputs || !this.graph)
        return;
    for(var i = 0; i < this.inputs.length; i++){
        var input = this.inputs[i];
        var link = input.use_t && i !== skip_slot && input.link != null && this.graph.links[input.link];
        var node = link && this.graph.getNodeById(link.origin_id);
        if(node && node.is_shader_node && node.outputs && node.outputs[link.origin_slot])
            this.infereTypes(node.outputs[link.origin_slot], i, node);
    }
};

/**
 * increments the counter of the inputs using template vars
 * and then updates the inputs type with the output given
 * @method infereTypes
 **/
ShaderNode.prototype.infereTypes = function(output, target_slot, node)
{
    this.connectTemplateSlot();
    if(this.inputs[target_slot].use_t && this.in_conected_using_T == 1){
        var out_types = node.getTypesFromOutputSlot(output);
        for(var k in out_types){
            this.T_in_types[k] = out_types[k];
            this.T_out_types[k] = out_types[k];
        }
    }
};

ShaderNode.prototype.connectTemplateSlot = function()
{
    this.in_conected_using_T++;
};

// the objects are shared with the slots, so they have to be emptied instead of replaced
ShaderNode.prototype.resetTypes = function()
{
    for(var k in this.T_in_types)
        delete this.T_in_types[k];
    for(var k in this.T_out_types)
        delete this.T_out_types[k];
};

function isEmpty(types)
{
    return !types || Object.keys(types).length === 0;
}

ShaderNode.prototype.getTypesFromOutputSlot = function(output)
{
    if(output.use_t && !isEmpty(this.T_out_types))
        return this.T_out_types;
    return isEmpty(output.types) ? output.types_list : output.types;
};

/**
 * checks if an input accepts any of the types of an output
 * @method compareNodeTypes
 * @param {LGraphNode} origin_node the node of the output
 * @param {Object} output the output slot
 * @param {Number} slot the position of the input in this node
 **/
ShaderNode.prototype.compareNodeTypes = function(origin_node, output, slot)
{
    var input = this.inputs[slot];
    if(origin_node.is_reroute && !origin_node.getOrigin()) // it has no value yet, and it will only take one that is accepted here
        return true;
    if(output.type && output.type == input.type)
        return true;
    if(output.type == "Material" || input.type == "Material") // it is not a value
        return false;
    if(!origin_node.is_shader_node) // there is no code to take from it
        return false;

    var out_types = origin_node.getTypesFromOutputSlot(output);
    var in_types = null;
    if(input.use_t)
        in_types = isEmpty(this.T_in_types) ? null : this.T_in_types;
    else
        in_types = isEmpty(input.types) ? input.types_list : input.types;

    if(!out_types || !in_types)
        return !!input.use_t;
    for(var key in out_types)
        if(in_types.hasOwnProperty(key))
            return true;
    return false;
};

/**
 * checks if an output can be connected to an input, that may be already connected to something else
 * @method acceptsConnection
 **/
ShaderNode.prototype.acceptsConnection = function(origin_node, output, slot)
{
    var input = this.inputs[slot];
    var replaces = input.use_t && input.link != null;
    if(replaces) // the current connection is going to be removed, so its type does not count
        this.updateTypes(slot);
    var accepted = this.compareNodeTypes(origin_node, output, slot);
    if(replaces)
        this.updateTypes();
    return accepted;
};

// The names of the types are not enough to know if two slots are compatible: many accept several types, or take the
// one of the other inputs. So while a method of litegraph runs here, any two glsl types are valid for it, and
// onConnectInput has the last word.
var glsl_types = {"float":1, vec2:1, vec3:1, vec4:1};
ShaderNode.INCOMPATIBLE = "incompatible"; // type of a slot that can't be connected to any other
ShaderNode.withGlslTypes = function(callback)
{
    var original = LiteGraph.isValidConnection;
    LiteGraph.isValidConnection = function(type_a, type_b){
        if(type_a === ShaderNode.INCOMPATIBLE || type_b === ShaderNode.INCOMPATIBLE)
            return false;
        return !!(glsl_types[type_a] && glsl_types[type_b]) || original.call(LiteGraph, type_a, type_b);
    };
    try {
        return callback();
    } finally {
        LiteGraph.isValidConnection = original;
    }
};

ShaderNode.prototype.connect = function(slot, target_node, target_slot)
{
    var that = this;
    return ShaderNode.withGlslTypes(function(){
        return LGraphNode.prototype.connect.call(that, slot, target_node, target_slot);
    });
};

ShaderNode.prototype.onConnectInput = function(target_slot, output_type, output, origin_node)
{
    return this.acceptsConnection(origin_node, output, target_slot);
};

ShaderNode.prototype.onConnectionsChange = function(type, slot, connected, link)
{
    // it is also called for every slot when a node is loaded
    if(type != LiteGraph.INPUT || !link)
        return;
    if(connected && this.onInputConnect)
        this.onInputConnect(slot);
    else if(!connected && this.onInputDisconnect)
        this.onInputDisconnect(slot);
};

// used when a link is dropped on a node but not on a slot: takes the first free input that accepts it
ShaderNode.prototype.connectByType = function(slot, target_node)
{
    var output = this.outputs[slot];
    if(!target_node.is_shader_node)
        return LGraphNode.prototype.connectByType.apply(this, arguments);
    for(var i = 0; target_node.inputs && i < target_node.inputs.length; ++i)
        if(target_node.inputs[i].link == null && (!target_node.isInputVisible || target_node.isInputVisible(i)) && target_node.acceptsConnection(this, output, i))
            return this.connect(slot, target_node, i);
    return null;
};

// the same for a link dragged from an input
ShaderNode.prototype.connectByTypeOutput = function(slot, source_node)
{
    for(var i = 0; source_node.outputs && i < source_node.outputs.length; ++i)
        if(this.acceptsConnection(source_node, source_node.outputs[i], slot))
            return source_node.connect(i, this, slot);
    return null;
};

//*********************************************************************************
// ShaderNode: shader code
//*********************************************************************************

/**
 * the title that a person gave to the node, as a part of the name of a variable. Empty if it has none, or nothing of it can be used
 * @method getTitleName
 **/
ShaderNode.prototype.getTitleName = function()
{
    var type = LiteGraph.registered_node_types[this.type] || this.constructor;
    if(!this.title || this.title == type.title)
        return "";
    return String(this.title).normalize("NFD").replace(/[\u0300-\u036f]/g, "") // the letters without their accents
        .replace(/[^A-Za-z0-9]+/g, "_") // glsl does not accept two _ together
        .slice(0, 40).replace(/^_|_$/g, "");
};

/**
 * the name of the variable of the node, like mul_12, or mul_speed if its title is Speed
 * @method getVarName
 * @param {String} prefix
 **/
ShaderNode.prototype.getVarName = function(prefix)
{
    return prefix + "_" + (this.var_name || this.id); // ShaderGraph.updateVarNames sets var_name
};

/**
 * the name of the variable with the value of an input that is not connected
 * @method getInputVarName
 * @param {Number|String} input its position or its letter
 **/
ShaderNode.prototype.getInputVarName = function(input)
{
    if(this.var_name)
        return "float_" + this.var_name + "_in" + input;
    return typeof input == "number" ? "float_" + this.id + input : "float_" + input + this.id;
};

/**
 * changes the title, that is also in the code. Without a title it takes the one of its type
 * @method setTitle
 * @param {String} title
 **/
ShaderNode.prototype.setTitle = function(title)
{
    this.title = title.trim() || LiteGraph.registered_node_types[this.type].title;
    this.size[0] = Math.max(this.size[0], this.computeSize()[0]);
    this.setDirtyCanvas(true, true);
    LiteGraph.dispatchEvent("contentChange", null, null);
};

ShaderNode.prototype.processInputCode = function(scope)
{

};

ShaderNode.prototype.onGetNullCode = function(slot)
{

};

ShaderNode.prototype.getInputCode = function(slot)
{
    var link = this.graph.links[this.inputs[slot].link];
    var node = link && this.graph.getNodeById( link.origin_id );
    // a node of a type that is not registered can have its code in the file, but only as a plain object
    var code = node && node.is_shader_node && node.codes && node.codes[link.origin_slot];
    // a node without code to give is the same as not being connected
    return code && code.getOutputVar() ? code : null;
};

/**
 * returns the glsl type of the value connected to an input, "float" if there is nothing connected
 * @method getConnectedType
 **/
ShaderNode.prototype.getConnectedType = function(slot)
{
    var link = this.graph.links[this.inputs[slot].link];
    if(!link)
        return "float";
    var node = this.graph.getNodeById( link.origin_id );
    var output = node.outputs[link.origin_slot];
    return LiteGraph.getOtputTypeFromMap(output.use_t ? node.T_out_types : output.types) || "float";
};

/**
 * converts the variables of the inputs before using them, some glsl functions need it
 * @method convertInputs
 * @param {Array} vars the name of the variable of each input
 **/
ShaderNode.prototype.convertInputs = function(vars)
{
    return vars;
};

/**
 * if there is a vector among the inputs, turns the floats into vectors of the same type
 * @method matchInputTypes
 * @param {Array} vars the name of the variable of each input
 **/
ShaderNode.prototype.matchInputTypes = function(vars)
{
    var types = [];
    var vector = null;
    for(var i = 0; i < vars.length; i++){
        types[i] = this.getConnectedType(i);
        if(!vector && types[i] != "float")
            vector = types[i];
    }
    return vars.map(function(name, i){
        return vector && name && types[i] == "float" ? vector+"("+name+")" : name;
    });
};

ShaderNode.prototype.getInputNodePath = function(slot)
{
    var link = this.graph.links[this.inputs[slot].link];
    var node = link && this.graph.getNodeById( link.origin_id );
    return node && node.node_path && node.node_path[link.origin_slot] || {};
};

ShaderNode.prototype.processNodePath = function()
{
    // every node that is needed to get the value of this one, by id
    var path = {};
    for(var i = 0; this.inputs && i < this.inputs.length; ++i)
        Object.assign(path, this.getInputNodePath(i));
    path[this.id] = this;

    this.node_path = (this.outputs || []).map(function(){ return path; });
};

})();

/**
 * A graph that generates shaders. It dispatches the event contentChange in the document when it changes.
 */
function ShaderGraph(o)
{
    LGraph.call(this, o);
}

ShaderGraph.prototype = Object.create(LGraph.prototype, {constructor: {value: ShaderGraph}});

ShaderGraph.prototype.clear = function()
{
    this.globals = {}; // for the global vars in shaders
    this.materials = {}; // other graphs that are used in this one, see material_expansion.js
    this.shader_output = null;
    this.material = EZShaderLib.targets["three-nodes"].default_material; // configure replaces it if it is saved
    LGraph.prototype.clear.call(this);
};

ShaderGraph.prototype.onSerialize = function(data)
{
    data.material = this.material;
    var materials = this.getUsedMaterials();
    if(Object.keys(materials).length)
        data.materials = materials;
};

ShaderGraph.prototype.updateExecutionOrder = function()
{
    if(this.removing) // several nodes are being removed, it is called again at the end
        return;
    LGraph.prototype.updateExecutionOrder.call(this);
    this.getShaderNodes().forEach(function(node){ node.processNodePath(); });
    this.checkLinksIntegrity();
    if(!this.is_temporary)
        LiteGraph.dispatchEvent("contentChange", null, null);
};

// in execution order. A graph can also have other nodes, like the ones of a type that is not registered.
ShaderGraph.prototype.getShaderNodes = function()
{
    return this._nodes_in_order.filter(function(node){ return node.is_shader_node; });
};

(function(){

// What the code already has after the prefix of a node: reflect_dir and fresnel_dot
var used_names = ["dir", "dot"];

// The code adds something to the name of some nodes to make more variables. Only nodes of the same type can be mistaken
// by a number: some have steps, like pingpong_speed_1, and that is also a usual title.
function isMadeFrom(name, other, same_type)
{
    if(name == other || name == "fresnel_" + other || name == "value_" + other)
        return true;
    var added = name.indexOf(other) == 0 ? name.slice(other.length) : "";
    return /^(_(x|y|det|slope|nx|ny|in\w))+$/.test(added) || same_type && /^(_(\d+|nx|ny))+$/.test(added);
}

/**
 * Chooses the names of the variables of the nodes that have a title. If it is repeated, the next ones also have their id.
 * @method updateVarNames
 */
ShaderGraph.prototype.updateVarNames = function()
{
    var used = used_names.map(function(name){ return {name: name}; });
    var titled = [];
    this._nodes.forEach(function(node){
        if(!node.is_shader_node)
            return;
        node.var_name = node.getTitleName();
        if(node.var_name)
            titled.push(node);
        else
            [String(node.id), "A" + node.id, "B" + node.id].forEach(function(name){ used.push({name: name, type: node.type}); });
    });
    titled.forEach(function(node){
        var title = node.var_name;
        var isFree = function(name){
            return !used.some(function(other){
                var same_type = other.type == node.type;
                return isMadeFrom(name, other.name, same_type) || isMadeFrom(other.name, name, same_type);
            });
        };
        if(/^\d+$/.test(title) || !isFree(title)) // only a number would be like the id of another node
            node.var_name = title + "_id" + node.id;
        for(var i = 2; !isFree(node.var_name); ++i)
            node.var_name = title + "_id" + node.id + "_n" + i;
        used.push({name: node.var_name, type: node.type});
    });

    // the uniforms have the name of the variable. The editor can add others that are not of a node
    for(var id in this.globals){
        var node = this.getNodeById(id);
        if(node)
            this.globals[id].name = node.getVarName(node.outputs[0].type);
    }
};

})();

/**
 * Updates the types of all the nodes and marks in red the links between types that do not match
 * @method checkLinksIntegrity
 */
ShaderGraph.prototype.checkLinksIntegrity = function()
{
    this.getShaderNodes().forEach(function(node){ node.updateTypes(); });

    for(var id in this.links){
        var link = this.links[id];
        var origin_node = this.getNodeById( link.origin_id );
        var target_node = this.getNodeById( link.target_id );
        var output = origin_node && origin_node.outputs && origin_node.outputs[link.origin_slot];
        var valid = !output || !target_node || !target_node.is_shader_node || !target_node.inputs || !target_node.inputs[link.target_slot]
            || target_node.compareNodeTypes(origin_node, output, link.target_slot);
        link.color = valid ? null : "#FF0000";
    }
};

// Graphs saved before the update of litegraph have the links in an object, now it is an array
ShaderGraph.prototype.configure = function(data, keep_old)
{
    if(data && data.links && data.links.constructor !== Array){
        var links = data.links;
        data = Object.assign({}, data, { links: Object.keys(links).map(function(id){
            var link = links[id];
            return [link.id, link.origin_id, link.origin_slot, link.target_id, link.target_slot, link.type];
        })});
    }
    return LGraph.prototype.configure.call(this, data, keep_old);
};

/**
 * Loads a graph from a url and calls configure
 * @method loadFromURL
 * @param {String} url configure a graph from a JSON string
 * @param {Function} on_pre_configure callback
 * @param {Function} on_complete callback
 */
ShaderGraph.prototype.loadFromURL = function(url, on_pre_configure, on_complete)
{
    var that = this;
    fetch(url).then(function(response){
        if(!response.ok)
            throw new Error(response.status + ": " + url);
        return response.json();
    }).then(function(obj){
        if(on_pre_configure)
            on_pre_configure(obj);
        that.configure(obj);
        if(on_complete)
            on_complete(obj);
    }, function(error){ // the errors of the graph itself are not hidden
        console.error("The graph could not be opened", error);
    });
};

/**
 * Writes the shader of the graph for a target, without changing the one in graph.shader_output
 * @method generateShader
 * @param {Object} target one of EZShaderLib.targets
 * @return {Object} the shader, null if there is no Output node
 */
ShaderGraph.prototype.generateShader = function(target)
{
    var output = this.findNodesByType("core/Output")[0];
    return output ? output.generateShader(target) : null;
};

/**
 * Materials inside other graphs. The graph has a copy of each one in `materials`, as {name: {source, graph}}, and its Material
 * nodes say which one they use. Before writing the shader, a temporary graph is made with the nodes of the materials in the
 * place of the Material nodes. What they give goes through a MaterialCall node, that puts their code in a function.
 *
 * What a material gives is a bundle of channels: the connected inputs of its Output node, by name. In the temporary graph each
 * channel is {from: [node id, slot], type, actual}. `actual` is the type of the slot, that may have to be converted to `type`.
 */
(function(){

var MATERIAL = "materials/Material", MIX = "materials/MaterialMix", OUTPUT = "core/Output", REROUTE = "tools/Reroute", UVS = "coordinates/TextureCoords";
var MAX_NODES = 5000; // a small file can have materials inside of materials that are millions of nodes

function has(object, name)
{
    return !!object && Object.prototype.hasOwnProperty.call(object, name);
}

// The links of saved graphs are arrays, or objects in the older ones. Those can also have links of nodes that were removed, so
// the inputs say which ones are used.
function readLinks(data)
{
    var links = {};
    Object.keys(data.links || {}).forEach(function(key){
        var link = data.links[key];
        if(link)
            links[Array.isArray(link) ? link[0] : link.id] = Array.isArray(link) ? [link[1], link[2]] : [link.origin_id, link.origin_slot];
    });
    var result = [];
    data.nodes.forEach(function(info){
        (info.inputs || []).forEach(function(input, slot){
            if(input.link != null && has(links, input.link))
                result.push({from: links[input.link], to: [info.id, slot]});
        });
    });
    return result;
}

/**
 * A copy of a saved graph without its Reroute nodes: what was connected to them is connected to their origin
 * @method bypassReroutes
 * @param {Object} data
 * @param {Function} isBypassed gets where the value comes from, [id, slot], to keep some of them [optional]
 */
ShaderGraph.bypassReroutes = function(data, isBypassed)
{
    var reroutes = {}, origins = {};
    data.nodes.forEach(function(info){ if(info.type == REROUTE) reroutes[info.id] = true; });
    if(!Object.keys(reroutes).length)
        return data;
    var links = readLinks(data);
    links.forEach(function(link){ if(reroutes[link.to[0]]) origins[link.to[0]] = link.from; });

    // null if there is nothing connected at the start, or it is a loop
    function getOrigin(from)
    {
        var visited = {};
        while(from && reroutes[from[0]]){
            if(visited[from[0]])
                return null;
            visited[from[0]] = true;
            from = origins[from[0]];
        }
        return from || null;
    }

    data = LiteGraph.cloneObject(data);
    data.nodes = data.nodes.filter(function(info){
        return !reroutes[info.id] || isBypassed && !isBypassed(getOrigin([info.id, 0]));
    });
    var nodes = {};
    data.nodes.forEach(function(info){
        nodes[info.id] = info;
        (info.inputs || []).forEach(function(input){ input.link = null; });
        (info.outputs || []).forEach(function(output){ output.links = []; });
    });
    data.links = [];
    links.forEach(function(link){
        var from = nodes[link.from[0]] ? link.from : getOrigin(link.from);
        if(!from || !nodes[from[0]] || !nodes[link.to[0]])
            return;
        var id = data.links.length + 1;
        var output = (nodes[from[0]].outputs || [])[from[1]];
        if(!output)
            return;
        output.links.push(id);
        nodes[link.to[0]].inputs[link.to[1]].link = id;
        data.links.push([id, from[0], from[1], link.to[0], link.to[1], output.type]);
    });
    data.last_link_id = data.links.length;
    return data;
};

//*********************************************************************************
// What can be seen of a material from outside
//*********************************************************************************

// The properties of the global nodes that can be changed, by type of node
var VALUES = {
    "constants/Number": ["value"],
    "constants/Color": ["color"],
    "constants/ConstVec2": ["v1", "v2"],
    "constants/ConstVec3": ["v1", "v2", "v3"],
    "constants/ConstVec4": ["v1", "v2", "v3", "v4"]
};
var AXES = {v1:" x", v2:" y", v3:" z", v4:" w"};
var descriptions = new WeakMap(); // by the data of the graph, that is never changed

/**
 * @method describeMaterial
 * @param {Object} data a saved graph
 * @return {Object} channels: {name: {type, actual}}, and parameters: [{key, node, property, value, options, image}]. key is the name
 *                  for the person, and image is "texture" or "cubemap" if it is one
 */
ShaderGraph.describeMaterial = function(data)
{
    if(descriptions.has(data))
        return descriptions.get(data);
    var graph = ShaderGraph.createTemporary(LiteGraph.cloneObject(ShaderGraph.bypassReroutes(data)));
    var output = graph.findNodesByType(OUTPUT)[0];
    var description = {channels: output ? output.getChannels() : {}, parameters: getParameters(graph)};
    descriptions.set(data, description);
    return description;
};

function getParameters(graph)
{
    var parameters = [];
    var used = {material:1, images:1, is_global:1, global_name:1};
    function add(name, parameter)
    {
        var key = name;
        for(var i = 2; key in used; ++i) // also the names that every object has
            key = name + " " + i;
        used[key] = 1;
        parameters.push(Object.assign({key: key}, parameter));
    }
    graph.getShaderNodes().forEach(function(node){
        if(!node.properties.is_global)
            return;
        var named = node.properties.global_name && node.properties.global_name != node.constructor.title;
        var name = String(named ? node.properties.global_name : node.title + " " + node.id);
        if(node.getTextureUniform){
            add(name, {node: node.id, image: node.is_cube ? "cubemap" : "texture",
                value: {name: node.properties.name, texture_url: node.properties.texture_url}});
            return;
        }
        (VALUES[node.type] || []).forEach(function(property){
            var options = Object.assign({}, node.options[property], property == "color" ? {is_color:1} : null);
            add(name + (AXES[property] || ""), {node: node.id, property: property, value: node.properties[property], options: options});
        });
    });
    return parameters;
}

// The value of a parameter in a Material node, or the one of the material if it is not valid: it can come from a file
function getParameterValue(parameter, properties)
{
    if(parameter.image){
        var image = has(properties.images, parameter.key) && properties.images[parameter.key];
        return image && typeof image.name == "string" ? image : parameter.value;
    }
    var value = has(properties, parameter.key) ? properties[parameter.key] : parameter.value;
    if(typeof parameter.value == "number")
        return typeof value == "number" && isFinite(value) ? value : parameter.value;
    return /^#[a-f\d]{6}$/i.test(value) ? value : parameter.value;
}

function setParameter(parameter, properties, target)
{
    var value = getParameterValue(parameter, properties);
    if(parameter.image){
        target.name = value.name;
        target.texture_url = value.texture_url || "";
    } else {
        target[parameter.property] = value;
    }
}

//*********************************************************************************
// Expansion
//*********************************************************************************

/**
 * @param {ShaderGraph} graph
 * @param {Object} target one of EZShaderLib.targets, it knows the value of the inputs that are not connected
 * @param {Number} only the id of the only Material node to expand [optional]
 */
function Expansion(graph, target, only)
{
    this.graph = graph;
    this.target = target;
    this.only = only;
    this.nodes = [];
    this.links = [];
    this.groups = [];
    this.call_names = [];
    this.parameters = []; // the ones that have to be read from a Material node each time
    this.bottom = graph._nodes.reduce(function(bottom, node){ return Math.max(bottom, node.pos[1] + node.size[1]); }, 0);

    // The names of some variables are an id and the position of an input, like float_120. With ids that are longer than the
    // ones of the graph, and with the same length, they are never the same.
    // The reroutes do not count, so the names are the same without them.
    var last = graph._nodes.reduce(function(last, node){
        return node.type == REROUTE && only === undefined ? last : Math.max(last, Number(node.id) || 0);
    }, 0);
    this.next_id = Math.pow(10, String(last).length + 1);
}

Expansion.prototype.add = function(info)
{
    if(this.nodes.length >= MAX_NODES)
        throw new Error("The materials of this graph have too many nodes");
    this.nodes.push(info);
    return info;
};

Expansion.prototype.create = function(type, properties, pos)
{
    var info = LiteGraph.cloneObject(LiteGraph.createNode(type).serialize());
    info.id = this.next_id++;
    info.pos = [pos[0], pos[1]];
    Object.assign(info.properties, properties);
    return this.add(info);
};

Expansion.prototype.link = function(from, id, slot)
{
    if(from)
        this.links.push({from: from, to: [id, slot]});
};

// The slot with the value of a channel in its type
Expansion.prototype.convert = function(channel)
{
    if(channel.actual == channel.type)
        return channel.from;
    if(!channel.converted){
        var source = this.nodes.filter(function(info){ return info.id == channel.from[0]; })[0];
        var info = this.create("materials/Convert", {type: channel.type}, source ? [source.pos[0] + source.size[0] + 30, source.pos[1]] : [0, 0]);
        info.outputs[0].type = channel.type;
        info.outputs[0].types = {};
        info.outputs[0].types[channel.type] = 1;
        this.link(channel.from, info.id, 0);
        channel.converted = [info.id, 0];
    }
    return channel.converted;
};

// The name of the function of a material. The codes add some endings to it
Expansion.prototype.getCallName = function(title)
{
    var that = this;
    var name = ShaderNode.prototype.getTitleName.call({title: title, type: "materials/MaterialCall"}) || "graph";
    function isFree(name)
    {
        return !that.call_names.some(function(other){
            return name == other || [[name, other], [other, name]].some(function(pair){
                return pair[0].indexOf(pair[1]) == 0 && /^(_(normal|nx|ny))+$/.test(pair[0].slice(pair[1].length));
            });
        });
    }
    var result = name;
    for(var i = 2; !isFree(result); ++i)
        result = name.replace(/_/g, "") + i;
    this.call_names.push(result);
    return result;
};

// Returns the channels of a material as the results of its function
Expansion.prototype.addCall = function(channels, title, uv, pos)
{
    var names = Object.keys(channels);
    if(!names.length)
        return channels;
    var that = this;
    var info = this.create("materials/MaterialCall", {name: this.getCallName(title),
        channels: names.map(function(name){ return {name: name, type: channels[name].type}; })}, pos);
    info.outputs = [];
    this.link(uv, info.id, 0);
    var result = {};
    names.forEach(function(name, i){
        var type = channels[name].type;
        var types = {};
        types[type] = 1;
        info.inputs.push({name: name, type: "", types: {float:1, vec2:1, vec3:1, vec4:1}, link: null});
        info.outputs.push({name: name, type: type, types: types, links: []});
        that.link(channels[name].from, info.id, i + 1);
        result[name] = {from: [info.id, i], type: type, actual: type};
    });
    return result;
};

// What a material has in a channel that it does not use
Expansion.prototype.getDefault = function(name, type, pos)
{
    if(name == "normal")
        return [this.create("materials/MeshNormal", {}, pos).id, 0];
    var value = this.target.getInputDefault(name, this.graph.material);
    return [(type == "vec3" ? this.create("constants/ConstVec3", {v1: value, v2: value, v3: value}, pos)
        : this.create("constants/Number", {value: value}, pos)).id, 0];
};

Expansion.prototype.mix = function(info, a, b, alpha)
{
    var that = this;
    var channels = {};
    Object.keys(Object.assign({}, a, b)).forEach(function(name, i){
        var type = has(a, name) && a[name].type == "vec3" || has(b, name) && b[name].type == "vec3" ? "vec3" : "float";
        var x = info.pos[0], y = info.pos[1] + i * 100;
        var sides = [a, b].map(function(side, j){
            var pos = [x - 200, y + j * 45];
            if(!has(side, name))
                return that.getDefault(name, type, pos);
            var from = that.convert(side[name]);
            if(type == "float" || side[name].type == "vec3")
                return from;
            // only the vertex offset can be of both types: a number moves the vertices along their normal
            var mul = that.create("math/Mul", {}, pos);
            that.link([that.create("coordinates/NormalLocal", {}, [x - 400, pos[1]]).id, 0], mul.id, 0);
            that.link(from, mul.id, 1);
            return [mul.id, 0];
        });
        var mix = that.create("math/Mix", {alpha: info.properties.alpha}, [x, y]);
        that.link(sides[0], mix.id, 0);
        that.link(sides[1], mix.id, 1);
        that.link(alpha, mix.id, 2);
        channels[name] = {from: [mix.id, 0], type: type, actual: type};
    });
    return channels;
};

/**
 * Adds the nodes of a graph, and the ones of its materials
 * @param {Object} data a saved graph
 * @param {Object} inside how it is used, if it is a material: {uv, properties, title, pos}
 * @return {Object} its channels, if it is a material
 */
Expansion.prototype.addGraph = function(data, inside)
{
    var that = this;
    var ids = {}, infos = {}, incoming = {}, bundles = {};
    var described = inside && ShaderGraph.describeMaterial(data);
    if(inside || this.only === undefined)
        data = ShaderGraph.bypassReroutes(data);
    else // the other ones are still useful for the person
        data = ShaderGraph.bypassReroutes(data, function(from){
            return !!from && data.nodes.some(function(info){ return info.id == from[0] && from[1] == 0 && (info.type == MATERIAL || info.type == MIX); });
        });
    var links = readLinks(data);
    links.forEach(function(link){ (incoming[link.to[0]] = incoming[link.to[0]] || {})[link.to[1]] = link; });
    data.nodes.forEach(function(info){ infos[info.id] = info; });

    var expands_mixes = inside || this.only === undefined
        || links.some(function(link){ return link.from[0] == that.only && link.from[1] == 0; });
    function isExpanded(info)
    {
        if(info.type == MIX)
            return expands_mixes;
        return info.type == MATERIAL && (inside || that.only === undefined || info.id == that.only);
    }

    function getLink(id, slot)
    {
        return incoming[id] && incoming[id][slot];
    }

    // where a link comes from, in the new graph. null if there is nothing there
    function getOrigin(link)
    {
        var info = link && infos[link.from[0]];
        if(!info)
            return null;
        if(!isExpanded(info))
            return ids[info.id] || null;
        var output = info.outputs && info.outputs[link.from[1]];
        var bundle = output ? getBundle(info) : null;
        return has(bundle, output && output.name) ? that.convert(bundle[output.name]) : null;
    }

    function getSlot(link)
    {
        var origin = getOrigin(link);
        return typeof origin == "number" ? [origin, link.from[1]] : origin;
    }

    function getBundle(info)
    {
        if(!info || info.type != MATERIAL && info.type != MIX)
            return {};
        if(!has(bundles, info.id)){
            bundles[info.id] = {}; // if the links are a loop there is nothing at the end
            bundles[info.id] = readBundle(info);
        }
        return bundles[info.id];
    }

    function getLinkedBundle(link)
    {
        return link ? getBundle(infos[link.from[0]]) : {};
    }

    function readBundle(info)
    {
        if(info.type == MIX)
            return that.mix(info, getLinkedBundle(getLink(info.id, 0)), getLinkedBundle(getLink(info.id, 1)), getSlot(getLink(info.id, 2)));

        var materials = inside ? data.materials : that.graph.materials;
        var name = info.properties.material;
        if(!name) // no graph was chosen yet
            return {};
        if(!has(materials, name))
            throw new Error("The graph does not have the material " + name + ". Use Update in the menu of its node");
        if(!isExpanded(info)){ // it stays as it is
            var channels = {};
            info.outputs.forEach(function(output, slot){
                if(slot > 0)
                    channels[output.name] = {from: [info.id, slot], type: output.type, actual: output.type};
            });
            return channels;
        }
        // the properties of the real node, to see the changes
        var node = !inside && that.graph.getNodeById(info.id);
        return that.addGraph(materials[name].graph, {
            uv: getSlot(getLink(info.id, 0)) || inside && inside.uv,
            properties: node ? node.properties : info.properties,
            is_live: !!node,
            title: info.title || name,
            pos: info.pos
        });
    }

    // inside of its function, the texture coordinates are a parameter
    var outer_uv = inside && inside.uv;
    var is_function = inside && this.only === undefined;
    if(is_function && outer_uv)
        inside = Object.assign({}, inside, {uv: [this.create("materials/MaterialUVs", {}, inside.pos).id, 0]});

    // nodes
    var offset = inside ? this.placeGraph(data.nodes, inside) : [0, 0];
    var added = [];
    data.nodes.forEach(function(info){
        if(isExpanded(info) || inside && info.type == OUTPUT)
            return;
        var pos = [Number(info.pos[0]) + offset[0], Number(info.pos[1]) + offset[1]];
        if(inside && inside.uv && info.type == UVS){
            ids[info.id] = that.addTiling(info, inside.uv, pos);
            return;
        }
        var copy = LiteGraph.cloneObject(info);
        copy.pos = pos;
        if(inside)
            copy.id = that.next_id++;
        ids[info.id] = copy.id;
        that.add(copy);
        added.push({info: info, copy: copy});
    });

    if(inside)
        described.parameters.forEach(function(parameter){
            var found = added.filter(function(item){ return item.info.id == parameter.node; })[0];
            if(!found)
                return;
            setParameter(parameter, inside.properties, found.copy.properties);
            if(!parameter.image){
                // the names of the uniforms say which material they are of
                var is_titled = found.copy.title && found.copy.title != LiteGraph.registered_node_types[found.copy.type].title;
                found.copy.title = inside.title + " " + (is_titled ? found.copy.title : found.copy.properties.global_name || "");
                if(inside.is_live)
                    that.parameters.push({id: found.copy.id, parameter: parameter, properties: inside.properties});
            }
        });

    // links
    added.forEach(function(item){
        var info = item.info, id = item.copy.id;
        var type = LiteGraph.registered_node_types[info.type];
        var uv_input = type && type.prototype.uv_input;
        (info.inputs || []).forEach(function(input, slot){
            var link = getLink(info.id, slot);
            if(info.type == OUTPUT && input.name == "material" && link && infos[link.from[0]] && isExpanded(infos[link.from[0]])){
                // it gives everything that is not connected by itself
                var bundle = getLinkedBundle(link);
                info.inputs.forEach(function(other, i){
                    if(has(bundle, other.name) && !getLink(info.id, i))
                        that.link(bundle[other.name].from, id, i);
                });
                return;
            }
            that.link(getSlot(link) || (inside && inside.uv && uv_input === slot ? inside.uv : null), id, slot);
        });
    });
    if(!inside)
        return null;

    // channels
    var output = data.nodes.filter(function(info){ return info.type == OUTPUT; })[0];
    described = described.channels;
    var channels = {};
    (output && output.inputs || []).forEach(function(input, slot){
        var link = getLink(output.id, slot);
        if(input.name == "material"){
            var bundle = getLinkedBundle(link);
            for(var name in bundle)
                if(!has(channels, name))
                    channels[name] = bundle[name];
            return;
        }
        var from = getSlot(link);
        if(from && has(described, input.name))
            channels[input.name] = {from: from, type: described[input.name].type, actual: described[input.name].actual};
    });
    return is_function ? this.addCall(channels, inside.title, outer_uv, inside.pos) : channels;
};

// The texture coordinates of a material, when something is connected to its UVs. Returns the slot that replaces them
Expansion.prototype.addTiling = function(info, uv, pos)
{
    var u = Number(info.properties.UTiling), v = Number(info.properties.VTiling);
    if(u == 1 && v == 1)
        return uv;
    var mul = this.create("math/Mul", {}, pos);
    if(info.title)
        mul.title = info.title;
    this.link(uv, mul.id, 0);
    this.link([this.create("constants/ConstVec2", {v1: u, v2: v}, [pos[0] - 170, pos[1] + 30]).id, 0], mul.id, 1);
    return mul.id;
};

// Each material goes under everything else, in a group. Returns how much its nodes have to move.
Expansion.prototype.placeGraph = function(nodes, inside)
{
    var left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    nodes.forEach(function(info){
        if(info.type == OUTPUT)
            return;
        left = Math.min(left, info.pos[0]);
        top = Math.min(top, info.pos[1]);
        right = Math.max(right, info.pos[0] + info.size[0]);
        bottom = Math.max(bottom, info.pos[1] + info.size[1]);
    });
    if(!isFinite(left + top + right + bottom))
        return [0, 0];
    var x = inside.pos[0] - (right - left), y = this.bottom + 120;
    this.bottom = y + bottom - top;
    this.groups.push({title: inside.title, bounding: [x - 30, y - 60, right - left + 60, bottom - top + 90], color: "#555", font_size: 24});
    return [x - left, y - top];
};

// The data to configure a graph
Expansion.prototype.run = function()
{
    var data = this.graph.serialize();
    this.addGraph(data, null);

    var nodes = {};
    this.nodes.forEach(function(info){
        nodes[info.id] = info;
        (info.inputs || []).forEach(function(input){ input.link = null; });
        (info.outputs || []).forEach(function(output){ output.links = []; });
    });
    data.nodes = this.nodes;
    data.links = [];
    this.links.forEach(function(link, i){
        var origin = nodes[link.from[0]], target = nodes[link.to[0]];
        var output = origin && origin.outputs && origin.outputs[link.from[1]];
        var input = target && target.inputs && target.inputs[link.to[1]];
        if(!output || !input)
            return;
        input.link = i + 1;
        output.links.push(i + 1);
        data.links.push([i + 1, link.from[0], link.from[1], link.to[0], link.to[1], output.type]);
    });
    data.last_link_id = this.links.length;
    data.last_node_id = this.nodes.reduce(function(last, info){ return Math.max(last, Number(info.id) || 0); }, 0);
    data.groups = data.groups.concat(this.groups);
    return data;
};

//*********************************************************************************
// ShaderGraph
//*********************************************************************************

// A graph that is not shown to anyone, so it does not say that it changes
ShaderGraph.createTemporary = function(data)
{
    var graph = new ShaderGraph();
    graph.is_temporary = true;
    graph.configure(data);
    return graph;
};

/**
 * The same graph with the nodes of its materials, to write the shader
 * @method expandMaterials
 * @param {Object} target one of EZShaderLib.targets
 * @return {ShaderGraph} null if there is nothing to expand
 */
ShaderGraph.prototype.expandMaterials = function(target)
{
    if(!this._nodes.some(function(node){ return node.type == MATERIAL || node.type == MIX || node.type == REROUTE; }))
        return null;
    var expansion = new Expansion(this, target);
    var graph = ShaderGraph.createTemporary(expansion.run());
    graph.shader_target = this.shader_target;
    graph.scene_properties = this.scene_properties;

    // the globals of this graph are the same objects, and the ones of the materials are new
    var that = this;
    graph._nodes.forEach(function(node){
        if(has(that.globals, node.id))
            graph.globals[node.id] = that.globals[node.id];
        else if(node.properties && node.properties.is_global && !that.getNodeById(node.id) && node.callbackIsGlobal)
            node.callbackIsGlobal();
        if(node.getTextureUniform)
            node.onExecute(); // asks for its image
    });
    expansion.parameters.forEach(function(item){
        var node = graph.getNodeById(item.id);
        var global = graph.globals[item.id];
        if(!node || !global)
            return;
        var getValue = global.getValue;
        global.getValue = function(){
            setParameter(item.parameter, item.properties, node.properties);
            return getValue.call(this);
        };
    });
    return graph;
};

/**
 * Replaces a Material node by the nodes of the material. What it mixes with other materials is also turned into nodes.
 * @method turnIntoNodes
 * @param {LGraphNode} node
 */
ShaderGraph.prototype.turnIntoNodes = function(node)
{
    var data = new Expansion(this, this.shader_target || EZShaderLib.targets.webgl, node.id).run();
    var views = (this.list_of_graphcanvas || []).map(function(canvas){
        return {canvas: canvas, scale: canvas.ds.scale, offset: [canvas.ds.offset[0], canvas.ds.offset[1]]};
    });
    this.configure(data);
    views.forEach(function(view){ // it goes to the origin when a graph is opened
        view.canvas.ds.scale = view.scale;
        view.canvas.ds.offset[0] = view.offset[0];
        view.canvas.ds.offset[1] = view.offset[1];
        view.canvas.setDirty(true, true);
    });
};

// Only what is needed of a saved graph
function cleanMaterial(data)
{
    if(!data || !Array.isArray(data.nodes) || !data.nodes.some(function(info){ return info && info.type == OUTPUT; }))
        throw new Error("It is not a graph with an Output node");
    data = LiteGraph.cloneObject(data);
    data.nodes.forEach(function(info){
        delete info.codes;
        delete info.node_path;
        delete info.shader_piece;
    });
    var result = {nodes: data.nodes, links: readLinks(data).map(function(link, i){ return [i + 1].concat(link.from, link.to, ""); })};
    // the links have new ids
    var nodes = {};
    result.nodes.forEach(function(info){
        nodes[info.id] = info;
        (info.inputs || []).forEach(function(input){ input.link = null; });
        (info.outputs || []).forEach(function(output){ output.links = []; });
    });
    result.links = result.links.filter(function(link){
        var output = nodes[link[1]] && nodes[link[1]].outputs && nodes[link[1]].outputs[link[2]];
        var input = nodes[link[3]] && nodes[link[3]].inputs && nodes[link[3]].inputs[link[4]];
        if(!output || !input)
            return false;
        input.link = link[0];
        output.links.push(link[0]);
        return true;
    });
    if(data.materials)
        result.materials = data.materials;
    return result;
}

/**
 * Saves a copy of another graph, to use it in Material nodes
 * @method addMaterial
 * @param {String} name
 * @param {Object} data the saved graph
 * @param {String} source where it comes from, to update it [optional]
 * @return {String} the name that it has here, it is another one if there is a different material with the same
 */
ShaderGraph.prototype.addMaterial = function(name, data, source)
{
    var graph = cleanMaterial(data);
    var content = JSON.stringify(graph);
    var key = name;
    for(var i = 2; key in this.materials && !(has(this.materials, key) && JSON.stringify(this.materials[key].graph) == content); ++i)
        key = name + " " + i;
    if(!has(this.materials, key))
        this.materials[key] = {source: source || "", graph: graph};
    return key;
};

/**
 * Changes a material for a new version. The nodes keep their links and the values that were changed in them.
 * @method updateMaterial
 */
ShaderGraph.prototype.updateMaterial = function(name, data)
{
    var graph = cleanMaterial(data);
    var nodes = this.findNodesByType(MATERIAL).filter(function(node){ return node.properties.material == name; });
    var previous = has(this.materials, name) ? ShaderGraph.describeMaterial(this.materials[name].graph).parameters : [];
    nodes.forEach(function(node){
        previous.forEach(function(parameter){
            if(JSON.stringify(getParameterValue(parameter, node.properties)) != JSON.stringify(parameter.value))
                return;
            if(parameter.image)
                delete node.properties.images[parameter.key];
            else
                delete node.properties[parameter.key];
        });
    });
    this.materials[name] = {source: has(this.materials, name) ? this.materials[name].source : "", graph: graph};
    nodes.forEach(function(node){ node.readMaterial(); });
    this.updateExecutionOrder();
};

ShaderGraph.prototype.getMaterial = function(name)
{
    return has(this.materials, name) ? this.materials[name] : null;
};

// The ones that are used, to save them
ShaderGraph.prototype.getUsedMaterials = function()
{
    var that = this;
    var materials = {};
    this.findNodesByType(MATERIAL).forEach(function(node){
        if(has(that.materials, node.properties.material))
            materials[node.properties.material] = that.materials[node.properties.material];
    });
    return materials;
};

})();

/**
 * Places the nodes by themselves, in columns that end in Output. The nodes of a group stay in it: first each group is placed
 * inside, and then it is as if it was only one node.
 */
(function(){

var COLUMN_GAP = 60;
var ROW_GAP = 30;
var GROUP_MARGIN = 20;

function getTitleHeight(group)
{
    return Math.round((group.font_size || LiteGraph.DEFAULT_GROUP_FONT_SIZE || 24) * 1.4);
}

function isInside(box, group)
{
    var x = box.x + box.width / 2, y = box.y + box.height / 2;
    var bounding = group._bounding;
    return x >= bounding[0] && y >= bounding[1] && x <= bounding[0] + bounding[2] && y <= bounding[1] + bounding[3];
}

function getArea(box)
{
    return box.width * box.height;
}

// {x, y, width, height} with the title
function getNodeBox(node)
{
    var bounding = node.getBounding(new Float32Array(4));
    return {x: bounding[0], y: bounding[1], width: bounding[2], height: bounding[3], node: node, children: []};
}

// The smallest group that has something inside
function findParent(box, groups)
{
    return groups.filter(function(group){ return group !== box && getArea(group) > getArea(box) && isInside(box, group.group); })
        .sort(function(a, b){ return getArea(a) - getArea(b); })[0] || null;
}

function move(box, x, y)
{
    box.x += x;
    box.y += y;
    if(box.node){
        box.node.pos[0] += x;
        box.node.pos[1] += y;
    }
    box.children.forEach(function(child){ move(child, x, y); });
}

// How many columns there are from each box to the end of the links. The links that make a loop are ignored
function getDepths(boxes, targets)
{
    var depths = new Map();
    var open = new Set();
    function visit(box)
    {
        if(depths.has(box))
            return depths.get(box);
        open.add(box);
        var depth = 0;
        targets.get(box).forEach(function(target){
            if(!open.has(target.box))
                depth = Math.max(depth, visit(target.box) + 1);
        });
        open.delete(box);
        depths.set(box, depth);
        return depth;
    }
    boxes.forEach(visit);
    return depths;
}

// Places the boxes of a group, or the ones that are not in any, from `left` and `top`. Returns their size
function place(boxes, links, left, top)
{
    var targets = new Map(boxes.map(function(box){ return [box, []]; }));
    links.forEach(function(link){
        // the ones of the same group are inside of one of the boxes
        var from = link.from.find(function(box){ return targets.has(box); });
        var to = link.to.find(function(box){ return targets.has(box); });
        if(from && to && from !== to)
            targets.get(from).push({box: to, offset: link.y - to.y});
    });
    var depths = getDepths(boxes, targets);
    var columns = [];
    boxes.forEach(function(box){
        var depth = depths.get(box);
        (columns[depth] = columns[depth] || []).push(box);
    });

    var right = 0;
    columns.forEach(function(column, depth){
        var wanted = new Map(column.map(function(box){
            var ends = targets.get(box).filter(function(target){ return depths.get(target.box) < depth; });
            var sum = ends.reduce(function(sum, target){ return sum + target.box.y + target.offset; }, 0);
            return [box, ends.length ? sum / ends.length - Math.min(box.height / 2, 40) : depth ? 0 : box.y];
        }));
        column.sort(function(a, b){ return wanted.get(a) - wanted.get(b) || a.y - b.y; });
        var width = column.reduce(function(width, box){ return Math.max(width, box.width); }, 0);
        var bottom = -Infinity, moved = 0;
        var tops = column.map(function(box){
            var y = Math.max(wanted.get(box), bottom);
            moved += y - wanted.get(box);
            bottom = y + box.height + ROW_GAP;
            return y;
        });
        // what was pushed down is shared with the ones above
        column.forEach(function(box, i){ move(box, right - width - box.x, tops[i] - moved / column.length - box.y); });
        right -= width + COLUMN_GAP;
    });

    var box = getUnion(boxes);
    boxes.forEach(function(child){ move(child, Math.round(left - box.x), Math.round(top - box.y)); });
    return [box.width, box.height];
}

function getUnion(boxes)
{
    var x = Infinity, y = Infinity, right = -Infinity, bottom = -Infinity;
    boxes.forEach(function(box){
        x = Math.min(x, box.x);
        y = Math.min(y, box.y);
        right = Math.max(right, box.x + box.width);
        bottom = Math.max(bottom, box.y + box.height);
    });
    return {x: x, y: y, width: right - x, height: bottom - y};
}

/**
 * Places all the nodes again, from where the graph starts now
 * @method arrange
 */
ShaderGraph.prototype.arrange = function()
{
    if(!this._nodes.length)
        return;
    this.beforeChange();
    this._nodes.forEach(function(node){ // as when they are drawn
        if(node.updateInputs)
            node.updateInputs();
        if(node.updatePreviewSize)
            node.updatePreviewSize();
    });
    var groups = this._groups.map(function(group){
        var b = group._bounding;
        return {x: b[0], y: b[1], width: b[2], height: b[3], group: group, children: []};
    });
    var boxes = this._nodes.map(getNodeBox);
    var all = boxes.concat(groups);
    var start = getUnion(all);
    var roots = [];
    all.forEach(function(box){
        box.parent = findParent(box, groups);
        (box.parent ? box.parent.children : roots).push(box);
    });

    // a node, and the groups where it is
    var chains = {};
    boxes.forEach(function(box){
        var chain = chains[box.node.id] = [];
        for(var b = box; b; b = b.parent)
            chain.push(b);
    });
    var links = [];
    for(var id in this.links){
        var link = this.links[id];
        var target = link && this.getNodeById(link.target_id);
        if(target && chains[link.origin_id])
            links.push({from: chains[link.origin_id], to: chains[target.id], target: target, slot: link.target_slot});
    }
    function updateLinks()
    {
        links.forEach(function(link){ link.y = link.target.getConnectionPos(true, link.slot)[1]; });
    }

    (function placeChildren(children){
        children.forEach(function(box){
            if(!box.group || !box.children.length)
                return;
            placeChildren(box.children);
            updateLinks();
            var title = getTitleHeight(box.group);
            var size = place(box.children, links, box.x + GROUP_MARGIN, box.y + title);
            box.width = size[0] + 2 * GROUP_MARGIN;
            box.height = size[1] + title + GROUP_MARGIN;
        });
    })(roots);
    updateLinks();
    place(roots, links, Math.round(start.x), Math.round(start.y));
    groups.forEach(function(box){ box.group._bounding.set([box.x, box.y, box.width, box.height]); });

    this.afterChange();
    this.setDirtyCanvas(true, true);
};

// Where everything is, or only some nodes: [x, y, width, height]. null if there is nothing
ShaderGraph.prototype.getArea = function(nodes)
{
    var boxes = (nodes || this._nodes).map(getNodeBox);
    if(!nodes)
        this._groups.forEach(function(group){
            var b = group._bounding;
            boxes.push({x: b[0], y: b[1], width: b[2], height: b[3]});
        });
    if(!boxes.length)
        return null;
    var box = getUnion(boxes);
    return [box.x, box.y, box.width, box.height];
};

})();

/**
 * The canvas for a ShaderGraph
 */
function ShaderGraphCanvas(canvas, graph, options)
{
    LGraphCanvas.call(this, canvas, graph, options);
}

// LGraph.attachCanvas only takes a canvas with the constructor LGraphCanvas, so it is not replaced
ShaderGraphCanvas.prototype = Object.create(LGraphCanvas.prototype);

(function(){

// a graph just opened is shown from its origin
ShaderGraphCanvas.prototype.clear = function()
{
    LGraphCanvas.prototype.clear.call(this);
    this.ds.reset();
    this.title_text_font = "bold 14px Arial";
};

// The size is in css pixels. Upstream draws the background for the pixel ratio of the screen,
// but leaves to the page to do the same with the canvas.
ShaderGraphCanvas.prototype.resize = function(width, height)
{
    if(!width && !height){
        var parent = this.canvas.parentNode;
        width = parent.offsetWidth;
        height = parent.offsetHeight;
    }
    var ratio = window.devicePixelRatio;
    var canvas_width = Math.floor(width * ratio);
    var canvas_height = Math.floor(height * ratio);
    if(this.canvas.width == canvas_width && this.canvas.height == canvas_height && this.pixel_ratio == ratio)
        return;

    this.pixel_ratio = ratio;
    this.canvas.style.width = width + "px";
    this.canvas.style.height = height + "px";
    this.canvas.width = this.bgcanvas.width = canvas_width;
    this.canvas.height = this.bgcanvas.height = canvas_height;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.setDirty(true, true);
};

// if an input of a node accepts an output
function accepts(node, slot, origin_node, output)
{
    if(node.is_shader_node)
        return node.acceptsConnection(origin_node, output, slot);
    return LiteGraph.isValidConnection(output.type, node.inputs[slot].type);
}

// While a link is dragged the slots that do not accept it are drawn dimmed. Only the type is
// given to isValidConnection, so the ones that are not compatible are drawn with a type that is never valid.
ShaderGraphCanvas.prototype.draw = function()
{
    // before, because the ones that are out of the view are not drawn, and that depends on their size
    if(this.graph)
        this.graph._nodes.forEach(function(node){
            if(node.updateInputs)
                node.updateInputs();
            if(node.updatePreviewSize)
                node.updatePreviewSize();
        });
    return LGraphCanvas.prototype.draw.apply(this, arguments);
};

ShaderGraphCanvas.prototype.drawNode = function(node, ctx)
{
    this.drawNodeSlots(node, ctx);
    if(node.drawPreview)
        node.drawPreview(ctx, this);
    if(!node.isInputUsed || node.flags.collapsed)
        return;
    ctx.save();
    ctx.globalAlpha = 0.65 * this.editor_alpha;
    ctx.fillStyle = node.bgcolor || LiteGraph.NODE_DEFAULT_BGCOLOR;
    for(var i = 0; i < node.inputs.length; ++i)
        if(node.isInputVisible(i) && !node.isInputUsed(i))
            ctx.fillRect(1, node.getConnectionPos(true, i)[1] - node.pos[1] - LiteGraph.NODE_SLOT_HEIGHT * 0.5, node.size[0] - 2, LiteGraph.NODE_SLOT_HEIGHT);
    ctx.restore();
};

ShaderGraphCanvas.prototype.drawNodeSlots = function(node, ctx)
{
    var other = this.connecting_node;
    if(!other || (!this.connecting_output && !this.connecting_input))
        return LGraphCanvas.prototype.drawNode.call(this, node, ctx);

    var that = this;
    var key = this.connecting_output ? "inputs" : "outputs";
    var slots = node[key];
    if(slots)
        node[key] = slots.map(function(slot, i){
            var accepted = node != other && (that.connecting_output
                ? accepts(node, i, other, that.connecting_output)
                : accepts(other, that.connecting_slot, node, slot));
            return accepted ? slot : Object.assign({}, slot, {type: ShaderNode.INCOMPATIBLE});
        });
    try {
        return ShaderNode.withGlslTypes(function(){ return LGraphCanvas.prototype.drawNode.call(that, node, ctx); });
    } finally {
        node[key] = slots;
    }
};

// for the same reason, do not highlight a slot that is not going to accept the link
ShaderGraphCanvas.prototype.processMouseMove = function(e)
{
    var that = this;
    var result = ShaderNode.withGlslTypes(function(){ return LGraphCanvas.prototype.processMouseMove.call(that, e); });
    this.checkHighlightedSlot(e);
    return result;
};

ShaderGraphCanvas.prototype.checkHighlightedSlot = function(e)
{
    var node = this.connecting_node && this.node_over;
    if(!node)
        return;
    if(this.connecting_output && this._highlight_input){
        var slot = this.isOverNodeInput(node, e.canvasX, e.canvasY);
        if(slot != -1 && !accepts(node, slot, this.connecting_node, this.connecting_output))
            this._highlight_input = this._highlight_input_slot = null;
    } else if(this.connecting_input && this._highlight_output){
        var slot = this.isOverNodeOutput(node, e.canvasX, e.canvasY);
        if(slot != -1 && !accepts(this.connecting_node, this.connecting_slot, node, node.outputs[slot]))
            this._highlight_output = null;
    }
};

// Nodes can be dragged from outside of the canvas, giving their type as text, and graphs as json files
ShaderGraphCanvas.prototype.processDrop = function(e)
{
    var that = this;
    LGraphCanvas.active_canvas = this;
    this.canvas.focus();

    var type = e.dataTransfer.getData("text");
    if(LiteGraph.registered_node_types[type]){
        e.preventDefault();
        this.adjustMouseEvent(e);
        var node = LiteGraph.createNode(type);
        node.pos = [e.canvasX, e.canvasY];
        this.graph.add(node);
        this.processNodeSelected(node); // to see its properties
        return false;
    }

    var file = e.dataTransfer.files[0];
    if(file && this.onDropFile && LGraphCanvas.getFileExtension(file.name) == "json"){
        e.preventDefault();
        var reader = new FileReader();
        reader.onload = function(){
            that.onDropFile(reader.result, file.name, file);
        };
        reader.readAsText(file);
        return false;
    }
    return LGraphCanvas.prototype.processDrop.call(this, e);
};

// the order is updated only once, when all of them are removed
ShaderGraphCanvas.prototype.deleteSelectedNodes = function()
{
    var that = this;
    this.graph.removing = true;
    try {
        ShaderNode.withGlslTypes(function(){ LGraphCanvas.prototype.deleteSelectedNodes.call(that); });
    } finally {
        this.graph.removing = false;
    }
    this.graph.updateExecutionOrder();
};

// The clones keep the inputs connected, to the other clones if their origin is also cloned
ShaderGraphCanvas.onMenuNodeClone = function(value, options, e, menu, node)
{
    var canvas = LGraphCanvas.active_canvas;
    var graph = node.graph;
    var selected = Object.keys(canvas.selected_nodes).length ? canvas.selected_nodes : [node];
    var clones = {};

    graph.beforeChange();
    for(var i in selected){
        var original = selected[i];
        var cloned = original.clonable === false ? null : original.clone();
        if(!cloned)
            continue;
        cloned.pos = [original.pos[0] + 15, original.pos[1] + 15];
        graph.add(cloned);
        clones[original.id] = cloned;
    }
    for(var id in clones){
        var inputs = graph.getNodeById(id).inputs || [];
        for(var j = 0; j < inputs.length; ++j){
            var link = graph.links[inputs[j].link];
            if(link)
                (clones[link.origin_id] || graph.getNodeById(link.origin_id)).connect(link.origin_slot, clones[id], j);
        }
    }
    if(Object.keys(clones).length)
        canvas.selectNodes(clones);
    graph.afterChange();
};

// Upstream only changes the title, and here the code has it too
ShaderGraphCanvas.onMenuNodeTitle = function(value, options, e, menu, node)
{
    LGraphCanvas.active_canvas.prompt("Title", node.title, function(title){ node.setTitle(title); }, e);
};

// The menu of the point in the middle of a link, with one more option than upstream
ShaderGraphCanvas.prototype.showLinkMenu = function(link, e)
{
    var that = this;
    var pos = [e.canvasX, e.canvasY];
    var original = LiteGraph.ContextMenu;
    LiteGraph.ContextMenu = function(values, options){
        var callback = options.callback;
        options.callback = function(value){
            if(value == "Add Reroute")
                that.addReroute(link, pos);
            else
                return callback.apply(this, arguments);
        };
        return new original(["Add Reroute"].concat(values), options);
    };
    try {
        return LGraphCanvas.prototype.showLinkMenu.call(this, link, e);
    } finally {
        LiteGraph.ContextMenu = original;
    }
};

/**
 * Puts a Reroute node in the middle of a link
 * @method addReroute
 * @param {LLink} link
 * @param {Array} pos the center of the new node
 */
ShaderGraphCanvas.prototype.addReroute = function(link, pos)
{
    var graph = this.graph;
    var origin = graph.getNodeById(link.origin_id), target = graph.getNodeById(link.target_id);
    if(!origin || !target || target.inputs[link.target_slot].link != link.id) // older files have links that were removed
        return null;
    var origin_slot = link.origin_slot, target_slot = link.target_slot;
    graph.beforeChange();
    var node = LiteGraph.createNode("tools/Reroute");
    node.pos = [Math.round(pos[0] - node.size[0] / 2), Math.round(pos[1] - node.size[1] / 2)];
    graph.removing = true; // the shader is not written until both links are there
    try {
        graph.add(node);
        origin.connect(origin_slot, node, 0);
        node.updateTypes();
        node.connect(0, target, target_slot);
    } finally {
        graph.removing = false;
    }
    graph.updateExecutionOrder();
    graph.afterChange();
    return node;
};

//*********************************************************************************
// What is seen
//*********************************************************************************

// Moves and scales the view to see an area of the graph, [x, y, width, height], with a margin. It is never bigger than max_scale
ShaderGraphCanvas.prototype.showArea = function(area, max_scale)
{
    var width = this.canvas.clientWidth, height = this.canvas.clientHeight;
    if(!area || !width || !height)
        return;
    var margin = 40;
    var scale = Math.min((width - 2 * margin) / area[2], (height - 2 * margin) / area[3], max_scale || 1);
    this.ds.scale = Math.max(scale, this.ds.min_scale);
    this.ds.offset[0] = width / 2 / this.ds.scale - area[0] - area[2] / 2;
    this.ds.offset[1] = height / 2 / this.ds.scale - area[1] - area[3] / 2;
    this.setDirty(true, true);
};

// The selected nodes, or everything without them
ShaderGraphCanvas.prototype.zoomToFit = function()
{
    var that = this;
    var selected = Object.keys(this.selected_nodes || {}).map(function(id){ return that.selected_nodes[id]; });
    this.showArea(this.graph.getArea(selected.length ? selected : null));
};

// Goes to a node, without changing the scale if it can be read
ShaderGraphCanvas.prototype.centerOnNode = function(node)
{
    var scale = Math.min(Math.max(this.ds.scale, 0.7), 1.5);
    this.showArea(this.graph.getArea([node]), scale);
};

// The properties are edited in the panel of the page, that also updates the shader
ShaderGraphCanvas.prototype.onShowNodePanel = function(node)
{

};

ShaderGraphCanvas.prototype.getNodeMenuOptions = function(node)
{
    var hidden = {Properties:1, Mode:1};
    var options = LGraphCanvas.prototype.getNodeMenuOptions.call(this, node);
    options.forEach(function(option){
        if(option && option.callback === LGraphCanvas.onMenuNodeClone)
            option.callback = ShaderGraphCanvas.onMenuNodeClone;
        else if(option && option.content == "Title" && node.is_shader_node)
            option.callback = ShaderGraphCanvas.onMenuNodeTitle;
    });
    if(node.hasPreview && node.hasPreview() && this.graph.show_previews)
        options.unshift({content: node.flags.hide_preview ? "Show preview" : "Hide preview", callback: function(){ node.togglePreview(); }}, null);
    return options.filter(function(option, i, options){
        // nor the separator after them
        return !(option ? hidden[option.content] : options[i-1] && hidden[options[i-1].content]);
    });
};

})();

/**
 * Images of the value of each node, drawn inside of it. This file has the code of the shaders and the space in the nodes. The
 * page makes the images: it has to set graph.show_previews, and canvas.getPreviewImage(node) has to return the image, or null.
 *
 * All the nodes have one by default. node.flags.hide_preview, that is saved with the graph, says that a node does not want it.
 */
(function(){

// They have the same value everywhere, or show it already
var WITHOUT_PREVIEW = {};
["core/Output", "constants/Color", "constants/Number", "constants/FrameTime", "constants/Time", "constants/InstanceID",
    "constants/ConstVec2", "constants/ConstVec3", "constants/ConstVec4", "coordinates/InstanceGrid",
    "coordinates/Depth", "coordinates/FrontFacing", "texture/TextureSample", "texture/TextureSampleCube", "materials/Material", "materials/MaterialMix",
    "materials/Convert", "materials/MeshNormal", "tools/Reroute"].forEach(function(type){ WITHOUT_PREVIEW[type] = true; });

var SPACE = 130; // that the image adds to the height of the node
var MARGIN = 6;
var ICON = 12;

var NEEDS_MESH = /\b(v_pos|v_local_pos|v_local_normal|view_dir|half_dir|normal|pixel_normal_ws|reflected_vector|TBN|depth)\b/;
var NEEDS_SURFACE = /\bsceneDistance\b/;
var NEEDS_SCENE = /\b(sceneDistance|sceneCameraDistance|sceneLinearDepth)\b/;
var NEEDS_TIME = /\b(u_time|u_frame_time)\b/;

//*********************************************************************************
// Nodes
//*********************************************************************************

// if the node can have a preview
ShaderNode.prototype.hasPreview = function()
{
    if(this.type == "coordinates/SceneDepth") // without the scene it is only a number
        return !!this.graph && !!this.graph.shader_target && !!this.graph.shader_target.reads_scene;
    return !WITHOUT_PREVIEW[this.type];
};

ShaderNode.prototype.isPreviewVisible = function()
{
    return !!this.graph && !!this.graph.show_previews && this.hasPreview() && !this.flags.hide_preview;
};

ShaderNode.prototype.togglePreview = function()
{
    if(this.flags.hide_preview)
        delete this.flags.hide_preview;
    else
        this.flags.hide_preview = true;
    this.updatePreviewSize();
    this.setDirtyCanvas(true, true);
    if(this.graph && this.graph.onPreviewToggled)
        this.graph.onPreviewToggled(this);
};

// preview_height is the part of the height that is for the image. It is not saved, so the files do not depend on it.
ShaderNode.prototype.updatePreviewSize = function()
{
    var height = this.isPreviewVisible() ? SPACE : 0;
    var previous = this.preview_height || 0;
    if(height == previous)
        return;
    this.preview_height = height;
    this.size[1] += height - previous;
    if(height) // older graphs have nodes that are smaller than their slots
        this.size[1] = Math.max(this.size[1], this.computeSize()[1]);
};

ShaderNode.prototype.computeSize = function()
{
    var size = LGraphNode.prototype.computeSize.apply(this, arguments);
    size[1] += this.preview_height || 0;
    return size;
};

ShaderNode.prototype.configure = function(info)
{
    this.preview_height = 0; // the saved size does not have it
    LGraphNode.prototype.configure.call(this, info);
};

// The place of the image, [x, y, side]. It is a square under the slots, that grows with the node.
ShaderNode.prototype.getPreviewArea = function()
{
    var top = this.computeSize()[1] - this.preview_height;
    var side = Math.min(this.size[0] - 2 * MARGIN, this.size[1] - top - MARGIN);
    return [(this.size[0] - side) / 2, this.size[1] - side - MARGIN, side];
};

// The icon is at the right of the title
ShaderNode.prototype.onMouseDown = function(e, pos)
{
    var is_icon = this.graph && this.graph.show_previews && this.hasPreview() && !this.flags.collapsed
        && pos[1] < 0 && pos[0] > this.size[0] - ICON - 2 * MARGIN;
    if(!is_icon)
        return false;
    this.togglePreview();
    return true; // the node is not dragged
};

ShaderNode.prototype.drawPreview = function(ctx, canvas)
{
    if(!this.graph || !this.graph.show_previews || !this.hasPreview() || this.flags.collapsed)
        return;
    ctx.save();
    ctx.globalAlpha = canvas.editor_alpha;
    ctx.shadowColor = "transparent";
    if(canvas.ds.scale >= 0.6){ // an eye, closed without the preview
        var x = this.size[0] - MARGIN - ICON / 2, y = -LiteGraph.NODE_TITLE_HEIGHT / 2;
        ctx.fillStyle = this.color || this.constructor.color || LiteGraph.NODE_DEFAULT_COLOR; // over a long title
        ctx.fillRect(x - ICON / 2 - 3, y - ICON / 2, ICON + 4, ICON);
        ctx.strokeStyle = ctx.fillStyle = this.color ? "#333" : this.preview_height ? "#DDD" : "#888";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x - ICON / 2, y);
        ctx.quadraticCurveTo(x, y + ICON * 0.6, x + ICON / 2, y);
        if(this.preview_height)
            ctx.quadraticCurveTo(x, y - ICON * 0.6, x - ICON / 2, y);
        ctx.stroke();
        if(this.preview_height){
            ctx.beginPath();
            ctx.arc(x, y, 1.8, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    if(this.preview_height){
        var area = this.getPreviewArea();
        ctx.fillStyle = "#222";
        ctx.fillRect(area[0], area[1], area[2], area[2]);
        var image = canvas.getPreviewImage && canvas.getPreviewImage(this);
        if(image)
            ctx.drawImage(image, area[0], area[1], area[2], area[2]);
    }
    ctx.restore();
};

//*********************************************************************************
// Shaders
//*********************************************************************************

// the output that is shown: the first one that is used
function getPreviewSlot(node)
{
    var outputs = node.outputs || [];
    for(var i = 0; i < outputs.length; ++i)
        if(outputs[i].links && outputs[i].links.length)
            return i;
    return outputs.length && outputs[0].type == "Texture" ? 1 : 0; // the image itself is not a value
}

// with the code of the functions of the materials
function getPieceText(piece)
{
    return piece.getItems().map(function(item){
        var call = item.call;
        return call ? [call.uvs || "", getPieceText(call.body)].concat(Object.keys(call.outputs).map(function(channel){ return call.outputs[channel].value; })).join("\n")
            : item.str;
    }).join("\n");
}

function getText(code)
{
    return getPieceText(code.fragment) + "\n" + code.getOutputVar();
}

function generatePreview(graph, node, colors, slot)
{
    if(slot === undefined)
        slot = getPreviewSlot(node);
    var path = node.node_path && node.node_path[slot];
    if(!path)
        return null;
    CodePiece.ORDER_MODIFIER = 0;
    Object.keys(path).map(function(id){ return path[id]; })
        .sort(function(a, b){ return a.order - b.order; })
        .forEach(function(other){ other.processInputCode(CodePiece.FRAGMENT); });
    var code = node.codes[slot];
    if(!code || !code.getOutputVar())
        return null;

    var output = node.outputs[slot];
    var type = LiteGraph.getOtputTypeFromMap(output.use_t ? node.T_out_types : output.types) || "float";
    var text = getText(code);
    code = code.clone();
    code.output_var = EZShaderLib.convertType(code.getOutputVar(), type, "vec3");

    var shader = EZShaderLib.target.createPreview(code);
    shader.globals = graph.globals;
    shader.instances = 1;
    var needs_mesh = NEEDS_MESH.test(text);
    if(NEEDS_SCENE.test(text))
        shader.shape = needs_mesh || NEEDS_SURFACE.test(text) ? "scene" : "screen";
    else
        shader.shape = needs_mesh ? "sphere" : "plane";
    shader.is_animated = NEEDS_TIME.test(text);

    // an image is a color or data as in the material, or if it is not there, as what this node gives
    var tools = Object.create(LGraphShader.prototype);
    tools.graph = graph;
    shader.samplers = tools.getSamplers(shader.uniforms || EZShaderLib.getUniforms(shader));
    var found = {};
    if(type == "vec3" || type == "vec4")
        (node.inputs || []).forEach(function(input, i){ tools.findColorTextures(node, i, found, {}); });
    shader.samplers.forEach(function(sampler){
        var uniform = sampler.uniform;
        sampler.color = colors.hasOwnProperty(uniform) ? colors[uniform] : tools.isColorTexture(uniform, !!found[uniform]);
    });
    return shader;
}

/**
 * Writes a shader for the preview of each node, that only shows its value, without light. Numbers are grey, and a vec2 is red and green.
 * Call it after the one of the material: it uses what that says about the images.
 * @method generatePreviews
 * @param {Object} target one of EZShaderLib.targets
 * @return {Object} by id of the node, the same as generateShader, with `shape` and `is_animated`. The nodes that do not have a value
 *                  are not there. The shape is "plane" or "sphere", and for what reads the depth of the scene, "scene", the mesh of
 *                  the material in its place, or "screen", everything that the camera sees
 */
ShaderGraph.prototype.generatePreviews = function(target)
{
    var nodes = this.getShaderNodes().filter(function(node){ return node.isPreviewVisible(); });
    var shaders = {};
    this.generateOutputPreviews(target, nodes.map(function(node){ return {node: node}; })).forEach(function(shader, i){
        if(shader)
            shaders[nodes[i].id] = shader;
    });
    return shaders;
};

/**
 * The same for some outputs, also of the nodes that do not show a preview
 * @method generateOutputPreviews
 * @param {Object} target one of EZShaderLib.targets
 * @param {Array} requests [{node, slot}]. Without slot it is the output that the preview of the node shows
 * @return {Array} the shader of each one, null if it does not have a value
 */
ShaderGraph.prototype.generateOutputPreviews = function(target, requests)
{
    var shaders = requests.map(function(){ return null; });
    if(!requests.length)
        return shaders;
    var colors = {};
    (this.shader_output && this.shader_output.samplers || []).forEach(function(sampler){ colors[sampler.uniform] = !!sampler.color; });
    var graph = this;
    try {
        graph = this.expandMaterials(target) || this; // the nodes of this graph have the same id there
    } catch(error) { // a material is missing, and the shader of the graph already says it
        return shaders;
    }
    graph.updateVarNames();
    EZShaderLib.withTarget(target, function(){
        requests.forEach(function(request, i){
            var copy = graph.getNodeById(request.node.id);
            try {
                shaders[i] = copy && generatePreview(graph, copy, colors, request.slot) || null;
            } catch(error) { // it is not finished, or it has something that the target refuses
                return;
            }
        });
    });
    return shaders;
};

})();

function LGraph1ParamNode()
{
    this.addShaderOutput("result","", this.getOutputTypes(), this.getOutputExtraInfo() );
    this.addShaderInput("A","", this.getInputTypes(), this.getInputExtraInfo());
    this.shader_piece = EZShaderLib.CodeLib[this.getCodeName()]; // hardcoded for testing

}

LGraph1ParamNode.prototype.constructor = LGraph1ParamNode;


LGraph1ParamNode.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraph1ParamNode.prototype.processNodePath = function()
//{
//    var input = this.getInputNodePath(0);
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//}


LGraph1ParamNode.prototype.processInputCode = function(scope, priority_modifier)
{
    this.codes = []; // without its inputs the node has no code

    var code_A = this.getInputCode(0); // normal

    if(code_A){
        // (output, incident, normal)
        var output_code = this.codes[0] = this.shader_piece.getCode(
            { out_var:this.getVarName(this.getCodeName()),
                a:code_A.getOutputVar(),
                scope:scope,
                out_type:this.getOutputType(),
                in_type:this.getConnectedType(0),
                order:this.order
            }
        ); // output var must be fragment
        output_code.merge(code_A);
    }

}

LGraph1ParamNode.prototype.getOutputType = function()
{
    var obj = this.output_types ? this.output_types :  this.T_out_types;
    var string_type = LiteGraph.getOtputTypeFromMap(obj);
    return string_type;
}


LGraph1ParamNode.prototype.getOutputTypes = function()
{
    return this.output_types ? this.output_types :  this.T_out_types;
}

LGraph1ParamNode.prototype.getInputTypes = function()
{
    return this.intput_types ? this.intput_types :  this.T_in_types;
}

LGraph1ParamNode.prototype.getScope = function()
{
    return CodePiece.FRAGMENT; // TODO need to really check the scope
}

LGraph1ParamNode.prototype.getCodeName = function()
{
    return this.code_name;
}

LGraph1ParamNode.prototype.getInputExtraInfo = function()
{
    return this.in_extra_info;
}

LGraph1ParamNode.prototype.getOutputExtraInfo = function()
{
    return this.out_extra_info;
}

//LiteGraph.registerNodeType("texture/reflect", LGraphReflect);

function LGraph2ParamNode()
{
    this.addShaderOutput("Result","", this.getOutputTypes(), this.getOutputExtraInfo() );
    this.addShaderInput("A","", this.getInputTypesA(), this.getInputExtraInfoA());
    this.addShaderInput("B","", this.getInputTypesB(), this.getInputExtraInfoB());
    this.shader_piece = EZShaderLib.CodeLib[this.getCodeName()];


}

LGraph2ParamNode.prototype.constructor = LGraph2ParamNode;


LGraph2ParamNode.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraph2ParamNode.prototype.processNodePath = function()
//{
//    var input1 = this.getInputNodePath(0);
//    var input2 = this.getInputNodePath(1);
//    this.mergePaths(input1,input2);
//    this.insertIntoPath(input1);
//    this.node_path[0] = input1;
//}


LGraph2ParamNode.prototype.processInputCode = function(scope)
{
    this.codes = []; // without its inputs the node has no code
    var output_code = EZShaderLib.EMPTY_CODE;

    var code_A = this.getInputCode(0) || this.onGetNullCode(0, scope);
    var code_B = this.getInputCode(1) || this.onGetNullCode(1 , scope);
    if(code_A && code_B){
        var vars = this.convertInputs([code_A.getOutputVar(), code_B.getOutputVar()]);
        // (out_var, a, b, c, scope, out_type)
        output_code = this.codes[0] = this.shader_piece.getCode(
            { out_var:this.getVarName(this.getCodeName()),
            a:vars[0],
            b:vars[1],
            scope:scope,
            out_type:this.getOutputType(),
            in_type:this.getConnectedType(0) == "float" ? this.getConnectedType(1) : this.getConnectedType(0),
            order:this.order
            }); // output var must be fragment
        // if the alpha is an input, otherwise hardcoded
        output_code.merge(code_A);
        output_code.merge(code_B);
    }

}

LGraph2ParamNode.prototype.getOutputTypes = function()
{
    return this.output_types ? this.output_types :  this.T_out_types;
}

LGraph2ParamNode.prototype.getInputTypesA = function()
{
    return this.intput_typesA ? this.intput_typesA :  this.T_in_types;
}

LGraph2ParamNode.prototype.getInputTypesB = function()
{
    return this.intput_typesB ? this.intput_typesB :  this.T_in_types;
}


LGraph2ParamNode.prototype.getOutputType = function()
{
    var obj = this.output_types ? this.output_types :  this.T_out_types;
    var string_type = LiteGraph.getOtputTypeFromMap(obj);
    return string_type;
}

LGraph2ParamNode.prototype.getScope = function()
{
    return CodePiece.FRAGMENT; // TODO need to really check the scope
}

LGraph2ParamNode.prototype.getCodeName = function()
{
    return this.code_name;
}

LGraph2ParamNode.prototype.getInputExtraInfoA = function()
{
    return this.in_extra_infoA;
}

LGraph2ParamNode.prototype.getInputExtraInfoB = function()
{
    return this.in_extra_infoB;
}


LGraph2ParamNode.prototype.getOutputExtraInfo = function()
{
    return this.out_extra_info;
}


//LiteGraph.registerNodeType("texture/reflect", LGraphReflect);

function LGraph3ParamNode()
{
    this.addShaderOutput("Result","", this.getOutputTypes(), this.getOutputExtraInfo() );
    this.addShaderInput("A","", this.getInputTypesA(), this.getInputExtraInfoA());
    this.addShaderInput("B","", this.getInputTypesB(), this.getInputExtraInfoB());
    this.addShaderInput("C","", this.getInputTypesC(), this.getInputExtraInfoC());
    this.shader_piece = EZShaderLib.CodeLib[this.getCodeName()]; // hardcoded for testing

}

LGraph3ParamNode.prototype.constructor = LGraph3ParamNode;

LGraph3ParamNode.prototype.onExecute = function()
{
    //this.processNodePath();
}

LGraph3ParamNode.prototype.processInputCode = function(scope)
{
    this.codes = []; // without its inputs the node has no code

    var output_code = EZShaderLib.EMPTY_CODE;

    var code_A = this.getInputCode(0) || this.onGetNullCode(0, scope);
    var code_B = this.getInputCode(1) || this.onGetNullCode(1, scope);
    var code_C = this.getInputCode(2) || this.onGetNullCode(2, scope);
    if(code_A && code_B && code_C){
        // (out_var, a, b, c, scope, out_type)

        var vars = this.convertInputs([code_A.getOutputVar(), code_B.getOutputVar(), code_C.getOutputVar()]);
        output_code = this.codes[0] = this.shader_piece.getCode(
                { out_var:this.getVarName(this.getCodeName()),
                    a:vars[0],
                    b:vars[1],
                    c:vars[2],
                    scope:scope,
                    out_type:this.getOutputType(),
                    order:this.order
                }); // output var must be fragment
        // if the alpha is an input, otherwise hardcoded
        // we need to set the order into the code so the lines set up correctly
        output_code.setOrder(this.order);

        if(code_C){
            output_code.merge(code_C);
        }
        output_code.merge(code_A);
        output_code.merge(code_B);
    }


}

//LGraph3ParamNode.prototype.processNodePath = function()
//{
//    var input1 = this.getInputNodePath(0);
//    var input2 = this.getInputNodePath(1);
//    var input3 = this.getInputNodePath(2);
//    this.mergePaths(input1,input2);
//    this.mergePaths(input1,input3);
//    this.insertIntoPath(input1);
//
//    this.node_path[0] = input1;
//
//}


LGraph3ParamNode.prototype.getOutputTypes = function()
{
    return this.output_types ? this.output_types :  this.T_out_types;
}

LGraph3ParamNode.prototype.getInputTypesA = function()
{
    return this.intput_typesA ? this.intput_typesA :  this.T_in_types;
}

LGraph3ParamNode.prototype.getInputTypesB = function()
{
    return this.intput_typesB ? this.intput_typesB :  this.T_in_types;
}

LGraph3ParamNode.prototype.getInputTypesC = function()
{
    return this.intput_typesC ? this.intput_typesC :  this.T_in_types;
}

LGraph3ParamNode.prototype.getOutputType = function()
{
    var obj = this.output_types ? this.output_types :  this.T_out_types;
    var string_type = LiteGraph.getOtputTypeFromMap(obj);
    return string_type;
}

LGraph3ParamNode.prototype.getScope = function()
{
    return CodePiece.FRAGMENT; // TODO need to really check the scope
}

LGraph3ParamNode.prototype.getCodeName = function()
{
    return this.code_name;
}

LGraph3ParamNode.prototype.getInputExtraInfoA = function()
{
    return this.in_extra_infoA;
}

LGraph3ParamNode.prototype.getInputExtraInfoB = function()
{
    return this.in_extra_infoB;
}

LGraph3ParamNode.prototype.getInputExtraInfoC = function()
{
    return this.in_extra_infoC;
}

LGraph3ParamNode.prototype.getOutputExtraInfo = function()
{
    return this.out_extra_info;
}


//LiteGraph.registerNodeType("texture/reflect", LGraphReflect);

/**
 * Registers a node that is a small calculation with several inputs, see PFormula. For only one input there is addFormulaNode.
 *
 * @param {String} type category and title of the node
 * @param {Object} settings
 *    desc
 *    inputs       [{name, type, piece, property}]. Without a connection an input has the code of `piece`, or the number of `property`.
 *                 If it has none of them, the node has no value until something is connected. The ones of type vec3 accept a vec4.
 *    output       {name, type}
 *    properties, options
 *    uv_input     the input that has the texture coordinates of the mesh if nothing is connected
 *    write        gets the writer, the value of each input, the properties, and true in the vertex shader
 */
function registerFormulaNode(type, settings)
{
    var title = type.split("/")[1];
    var name = title.toLowerCase();

    function LGraphFormulaNode()
    {
        var that = this;
        var getTypes = function(type){
            var types = {};
            types[type] = 1;
            return types;
        };
        this.addShaderOutput(settings.output.name, settings.output.type, getTypes(settings.output.type));
        settings.inputs.forEach(function(input){
            that.addShaderInput(input.name, input.type, input.type == "vec3" ? {vec3:1, vec4:1} : getTypes(input.type));
        });
        this.properties = Object.assign({}, settings.properties);
        this.options = LiteGraph.cloneObject(settings.options || {});
        this.shader_piece = new PFormula(name, settings.write);
    }

    LGraphFormulaNode.title = title;
    LGraphFormulaNode.desc = settings.desc;
    if(settings.hasOwnProperty("uv_input"))
        LGraphFormulaNode.prototype.uv_input = settings.uv_input;

    LGraphFormulaNode.prototype.processInputCode = function(scope)
    {
        this.codes = []; // without its inputs the node has no code
        var used = [], values = [];
        for(var i = 0; i < settings.inputs.length; ++i){
            var input = settings.inputs[i];
            var code = this.getInputCode(i);
            var is_connected = !!code;
            if(!code && input.piece)
                code = input.piece.getCode({order:this.order-1, scope:scope});
            if(code){
                used.push(code);
                values.push(code.getOutputVar() + (is_connected && input.type == "vec3" && this.getConnectedType(i) == "vec4" ? ".xyz" : ""));
            } else if(input.property) {
                values.push(PFormula.number(this.properties[input.property]));
            } else {
                return;
            }
        }
        var result = this.codes[0] = this.shader_piece.getCode({
            out_var:this.getVarName(name),
            args:values.concat(this.properties),
            scope:scope,
            order:this.order
        });
        used.forEach(function(code){ result.merge(code); });
    };

    // the numbers that are used when nothing is connected
    LGraphFormulaNode.prototype.onDrawBackground = function()
    {
        var that = this;
        settings.inputs.forEach(function(input, i){
            if(input.property)
                that.inputs[i].label = input.name + (that.isInputConnected(i) ? "" : "=" + Number(that.properties[input.property]).toFixed(3));
        });
    };

    LiteGraph.registerShaderNodeType(type, LGraphFormulaNode);
}

//Constant
function LGraphConstColor()
{
    this.addShaderOutput("color","vec4", {vec4:1});
    this.properties = { color:"#ffffff"};
    this.editable = { property:"value", type:"vec4" };
    this.options =  this.options || {};
    this.options.is_global = {hidden:false};
    this.boxcolor = this.properties.color;
    this.shader_piece = new PConstant("vec4"); // hardcoded for testing
    this.global_var = {name:this.getVarName("vec4"), is_color: true, value: this.properties , getValue:function(){return LiteGraph.hexToColor(this.value["color"], true)}};
}

LGraphConstColor.title = "Color";
LGraphConstColor.desc = "Constant color";


LGraphConstColor.prototype.onDrawBackground = function(ctx)
{
    this.bgcolor = this.properties.color;
}


LGraphConstColor.prototype.onExecute = function()
{
    //this.processNodePath();
    //this.bgcolor = this.properties.color;
}

//LGraphConstColor.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//
//}

LGraphConstColor.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode(
        { out_var:this.getVarName("vec4"),
            a:EZShaderLib.target.color(LiteGraph.hexToColor(this.properties["color"], true)),
            is_global:this.properties.is_global,
            scope:scope,
            order:this.order
        }); // need to check scope

}

LGraphConstColor.prototype.callbackIsGlobal = function(  )
{
    this.options.global_name.hidden = !this.properties.is_global
    this.setGlobalColor();
    if(this.id in this.graph.globals)
        delete this.graph.globals[this.id];
    else{
        this.graph.globals[this.id] = {name:this.getVarName("vec4"), is_color: true, value: this.properties , getValue:function(){return LiteGraph.hexToColor(this.value["color"], true)}};
    }


}

LiteGraph.registerShaderNodeType("constants/"+LGraphConstColor.title, LGraphConstColor);

//Constant
function LGraphConstant()
{
    this.addShaderOutput("value","float", {float:1});
    this.properties = { value:1.0 };
    this.options =  this.options || {};
    this.options.is_global = {hidden:false};

    this.editable = { property:"value", type:"float" };
    this.shader_piece = new PConstant("float"); // hardcoded for testing
}

LGraphConstant.title = "Number";
LGraphConstant.desc = "Constant value";


LGraphConstant.prototype.setValue = function(v)
{
    if( typeof(v) == "string") v = parseFloat(v);
    this.properties["value"] = v;
    this.setDirtyCanvas(true);
};

LGraphConstant.prototype.onExecute = function()
{
//    this.processNodePath();

    this.setOutputData(0, parseFloat( this.properties["value"] ) );
}

//LGraphConstant.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//}

LGraphConstant.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode(
        { out_var:this.getVarName("float"),
            a:this.properties["value"].toFixed(3),
            is_global:this.properties.is_global,
            scope:scope,
            order:this.order
        }); // need to check scope

}

LGraphConstant.prototype.onDrawBackground = function(ctx)
{
    //show the current value
    this.outputs[0].label = this.properties["value"].toFixed(3);
}

LGraphConstant.prototype.onWidget = function(e,widget)
{
    if(widget.name == "value")
        this.setValue(widget.value);
}

LGraphConstant.prototype.callbackIsGlobal = function(  )
{
    this.options.global_name.hidden = !this.properties.is_global;
    this.setGlobalColor();
    if(this.id in this.graph.globals)
        delete this.graph.globals[this.id];
    else{
        this.graph.globals[this.id] = {name:this.getVarName("float"), value: this.properties , getValue:function(){return this.value.value}};
    }


}

LiteGraph.registerShaderNodeType("constants/"+LGraphConstant.title, LGraphConstant);

//Constant
function LGraphFrameTime()
{
    this.addShaderOutput("time","float", {float:1});

    this.shader_piece = PFrameTime;
}

LGraphFrameTime.title = "FrameTime";
LGraphFrameTime.desc = "Time between frames";


LGraphFrameTime.prototype.onExecute = function()
{
//    this.processNodePath();
}
//
//LGraphFrameTime.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//}

LGraphFrameTime.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode({order:this.order, scope:scope}); // need to check scope
}

LiteGraph.registerShaderNodeType("constants/"+LGraphFrameTime.title , LGraphFrameTime);

function LGraphInstanceID()
{
    this.addShaderOutput("id","float", {float:1});

    this.shader_piece = PInstanceID;
}

LGraphInstanceID.title = "InstanceID";
LGraphInstanceID.desc = "Number of the copy of the mesh, from 0. The property `instances` of Output says how many are drawn";

LGraphInstanceID.prototype.processInputCode = function()
{
    this.codes[0] = this.shader_piece.getCode({order:this.order});
}

LiteGraph.registerShaderNodeType("constants/"+LGraphInstanceID.title, LGraphInstanceID);

//Constant
function LGraphTime()
{
    this.addShaderOutput("time","float", {float:1});

    this.shader_piece = PTime; // hardcoded for testing
}

LGraphTime.title = "Time";
LGraphTime.desc = "Seconds since the start, for animations";


LGraphTime.prototype.onExecute = function()
{
//    this.processNodePath();
}
//
//LGraphTime.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//}

LGraphTime.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode({order:this.order, scope:scope}); // need to check scope
}

LiteGraph.registerShaderNodeType("constants/"+LGraphTime.title , LGraphTime);

//Constant
function LGraphConstVec2()
{
    this.addShaderOutput("value","vec2", {vec2:1});
    this.properties = { v1:1.0,
                        v2:1.0 };
    this.options =  this.options || {};
    this.options.is_global = {hidden:false};
    //this.editable = { property:"value", type:"vec2" };
    this.size = [115,20];
    this.shader_piece = new PConstant("vec2"); // hardcoded for testing
}

LGraphConstVec2.title = "ConstVec2";
LGraphConstVec2.desc = "Constant vector2";

// repeated function should refactor
LGraphConstVec2.prototype.setFloatValue = function(old_value,new_value) {
    if( typeof(new_value) == "string") new_value = parseFloat(new_value);
    old_value = new_value;
}

LGraphConstVec2.prototype.setValue = function(v1,v2)
{
    this.setFloatValue(this.properties["v1"],v1);
    this.setFloatValue(this.properties["v2"],v2);
    this.setDirtyCanvas(true);
};

LGraphConstVec2.prototype.onExecute = function()
{
    //    this.processNodePath();
}
//
//LGraphConstVec2.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//}

LGraphConstVec2.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode(
        { out_var:this.getVarName("vec2"),
            is_global:this.properties.is_global,
        a:this.valueToString(),
        scope:scope,
        order:this.order
    });
}

LGraphConstVec2.prototype.onDrawBackground = function(ctx)
{
    //show the current value
    this.outputs[0].label = this.valueToString();
}

LGraphConstVec2.prototype.valueToString = function()
{
    return "vec2("+this.properties["v1"].toFixed(3)+","+this.properties["v2"].toFixed(3)+")";
}


LGraphConstVec2.prototype.callbackIsGlobal = function(  )
{
    this.options.global_name.hidden = !this.properties.is_global;
    this.setGlobalColor();
    if(this.id in this.graph.globals)
        delete this.graph.globals[this.id];
    else{
        this.graph.globals[this.id] = {name:this.getVarName("vec2"), value: this.properties , getValue:function(){return [this.value.v1,this.value.v2]}};
    }


}

LiteGraph.registerShaderNodeType("constants/"+LGraphConstVec2.title, LGraphConstVec2);

//Constant
function LGraphConstVec3()
{
    this.addShaderOutput("value","vec3", {vec3:1});
    this.properties = { v1:1.0,
                        v2:1.0,
                        v3:1.0};
    this.options =  this.options || {};
    this.options.is_global = {hidden:false};
    this.editable = { property:"value", type:"vec3" };
    this.size = [147,20];
    this.shader_piece = new PConstant("vec3"); // hardcoded for testing
}

LGraphConstVec3.title = "ConstVec3";
LGraphConstVec3.desc = "Constant vector3";

// repeated function should refactor
LGraphConstVec3.prototype.setFloatValue = function(old_value,new_value) {
    if( typeof(new_value) == "string") new_value = parseFloat(new_value);
    old_value = new_value;
}

LGraphConstVec3.prototype.setValue = function(v1,v2,v3)
{
    this.setFloatValue(this.properties["v1"],v1);
    this.setFloatValue(this.properties["v2"],v2);
    this.setFloatValue(this.properties["v3"],v3);
    this.setDirtyCanvas(true);
};

LGraphConstVec3.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraphConstVec3.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//
//}

LGraphConstVec3.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode(
        { out_var:this.getVarName("vec3"),
            is_global:this.properties.is_global,
        a:this.valueToString(),
        scope:scope,
        order:this.order
        });
}

LGraphConstVec3.prototype.onDrawBackground = function(ctx)
{
    //show the current value
    this.outputs[0].label = this.valueToString();
}

LGraphConstVec3.prototype.valueToString = function()
{
    return "vec3("+this.properties["v1"].toFixed(3)+","+this.properties["v2"].toFixed(3)+","+this.properties["v3"].toFixed(3)+")";
}

LGraphConstVec3.prototype.callbackIsGlobal = function(  )
{
    this.options.global_name.hidden = !this.properties.is_global;
    this.setGlobalColor();
    if(this.id in this.graph.globals)
        delete this.graph.globals[this.id];
    else{
        this.graph.globals[this.id] = {name:this.getVarName("vec3"), value: this.properties , getValue:function(){return [this.value.v1,this.value.v2,this.value.v3]}};
    }


}

LiteGraph.registerShaderNodeType("constants/"+LGraphConstVec3.title, LGraphConstVec3);

//Constant
function LGraphConstVec4()
{
    this.addShaderOutput("value","vec4", {vec4:1});
    this.properties = { v1:1.0,
                        v2:1.0,
                        v3:1.0,
                        v4:1.0};
    this.options =  this.options || {};
    this.options.is_global = {hidden:false};

    this.editable = { property:"value", type:"vec4" };

    this.shader_piece = new PConstant("vec4");
    this.size = [181,20];
}

LGraphConstVec4.title = "ConstVec4";
LGraphConstVec4.desc = "Constant vector4";


// repeated function should refactor
LGraphConstVec4.prototype.setFloatValue = function(old_value,new_value) {
    if( typeof(new_value) == "string") new_value = parseFloat(new_value);
    old_value = new_value;
}

LGraphConstVec4.prototype.setValue = function(v1,v2,v3,v4)
{
    this.setFloatValue(this.properties["v1"],v1);
    this.setFloatValue(this.properties["v2"],v2);
    this.setFloatValue(this.properties["v3"],v3);
    this.setFloatValue(this.properties["v4"],v4);
    this.setDirtyCanvas(true);
};

//LGraphConstVec4.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//}

LGraphConstVec4.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode(
        { out_var:this.getVarName("vec4"),
        is_global:this.properties.is_global,
        a:this.valueToString(),
        scope:scope,
        order:this.order
    });

}

LGraphConstVec4.prototype.onExecute = function()
{
    this.processNodePath();
}

LGraphConstVec4.prototype.onDrawBackground = function(ctx)
{
    //show the current value
    this.outputs[0].label = this.valueToString();
}

LGraphConstVec4.prototype.valueToString = function()
{
    return "vec4("+this.properties["v1"].toFixed(3)+","+this.properties["v2"].toFixed(3)+","+this.properties["v3"].toFixed(3)+","+this.properties["v4"].toFixed(3)+")";
}

LGraphConstVec4.prototype.callbackIsGlobal = function(  )
{

    this.options.global_name.hidden = !this.properties.is_global;

    this.setGlobalColor();
    if(this.id in this.graph.globals)
        delete this.graph.globals[this.id];
    else{
        this.graph.globals[this.id] = {name:this.getVarName("vec4"), value: this.properties , getValue:function(){return [this.value.v1,this.value.v2,this.value.v3,this.value.v4]}};
    }


}


LiteGraph.registerShaderNodeType("constants/"+LGraphConstVec4.title, LGraphConstVec4);

(function(){

var number = PFormula.number;
var SMALL = "0.00001"; // to not divide by 0

registerFormulaNode("color/Desaturate", {
    desc: "Takes the color out: with amount 1 it is grey, with the same brightness",
    inputs: [{name:"color", type:"vec3"}, {name:"amount", type:"float", property:"amount"}],
    output: {name:"color", type:"vec3"},
    properties: {amount:1.0},
    options: {amount:{min:0, max:1, step:0.01}},
    write: function(w, color, amount){
        var grey = w.set("float", w.target.call("dot", [color, "vec3(0.2126,0.7152,0.0722)"], "vec3"));
        return ["vec3", w.target.call("mix", [color, "vec3(" + grey + "," + grey + "," + grey + ")", amount], "vec3")];
    }
});

registerFormulaNode("color/Posterize", {
    desc: "Leaves only some levels of each channel, from 0 to 1, like in a poster or a cartoon",
    inputs: [{name:"color", type:"vec3"}],
    output: {name:"color", type:"vec3"},
    properties: {steps:4},
    options: {steps:{min:2, max:32, step:1}},
    write: function(w, color, p){
        var steps = Math.max(2, Math.round(p.steps) || 2);
        var level = w.call("vec3", "floor", [w.op("vec3", "*", color, number(steps))]);
        level = w.call("vec3", "clamp", [level, "0.0", number(steps - 1)]);
        return ["vec3", w.target.operation("/", level, number(steps - 1))];
    }
});

// https://lolengine.net/blog/2013/07/27/rgb-to-hsv-in-glsl, with the lightness
registerFormulaNode("color/RGBToHSL", {
    desc: "The hue, saturation and lightness of a color, in x, y and z, from 0 to 1. HSLToRGB goes back",
    inputs: [{name:"rgb", type:"vec3"}],
    output: {name:"hsl", type:"vec3"},
    write: function(w, rgb){
        var c = w.set("vec3", rgb);
        var p = w.call("vec4", "mix", ["vec4(" + c + ".z," + c + ".y,-1.0,0.66667)", "vec4(" + c + ".y," + c + ".z,0.0,-0.33333)",
            w.call("float", "step", [c + ".z", c + ".y"])]);
        var q = w.call("vec4", "mix", ["vec4(" + p + ".x," + p + ".y," + p + ".w," + c + ".x)", "vec4(" + c + ".x," + p + ".y," + p + ".z," + p + ".x)",
            w.call("float", "step", [p + ".x", c + ".x"])]);
        var size = w.op("float", "-", q + ".x", w.call("float", "min", [q + ".w", q + ".y"]));
        var turn = w.op("float", "/", w.op("float", "-", q + ".w", q + ".y"), w.op("float", "+", w.op("float", "*", size, "6.0"), SMALL));
        var hue = w.call("float", "abs", [w.op("float", "+", q + ".z", turn)]);
        var lightness = w.op("float", "-", q + ".x", w.op("float", "*", size, "0.5"));
        var limit = w.op("float", "-", "1.0", w.call("float", "abs", [w.op("float", "-", w.op("float", "*", lightness, "2.0"), "1.0")]));
        var saturation = w.op("float", "/", size, w.call("float", "max", [limit, SMALL]));
        return ["vec3", "vec3(" + hue + "," + w.call("float", "min", [saturation, "1.0"]) + "," + lightness + ")"];
    }
});

registerFormulaNode("color/HSLToRGB", {
    desc: "The color with the hue, saturation and lightness of x, y and z, from 0 to 1. The hue goes around: 1 is red again, like 0",
    inputs: [{name:"hsl", type:"vec3"}],
    output: {name:"rgb", type:"vec3"},
    write: function(w, hsl){
        var c = w.set("vec3", hsl);
        var hue = w.op("float", "*", c + ".x", "6.0");
        var turn = w.call("vec3", "mod", [w.op("vec3", "+", "vec3(" + hue + "," + hue + "," + hue + ")", "vec3(0.0,4.0,2.0)"), "6.0"]);
        var color = w.call("vec3", "clamp", [w.op("vec3", "-", w.call("vec3", "abs", [w.op("vec3", "-", turn, "3.0")]), "1.0"), "0.0", "1.0"]);
        var limit = w.op("float", "-", "1.0", w.call("float", "abs", [w.op("float", "-", w.op("float", "*", c + ".z", "2.0"), "1.0")]));
        var amount = w.op("float", "*", limit, c + ".y");
        return ["vec3", w.target.operation("+", w.op("vec3", "*", w.op("vec3", "-", color, "0.5"), amount), c + ".z")];
    }
});

})();

//UVS
function LGraphCamToPixelWS()
{
    this.addShaderOutput("Camera To Pixel","vec3", {vec3:1});


    this.shader_piece = PCameraToPixelWS; // hardcoded for testing
}

LGraphCamToPixelWS.title = "CameraToPixelWS";
LGraphCamToPixelWS.desc = "The vector from camera to pixel";

LGraphCamToPixelWS.prototype.onExecute = function()
{

}

LGraphCamToPixelWS.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode({order:this.order,
        scope:scope
    }); // I need to check texture id
}

LiteGraph.registerShaderNodeType("coordinates/"+ LGraphCamToPixelWS.title , LGraphCamToPixelWS);

function LGraphDepth()
{
    this.addShaderOutput("float","float", {float:1});

    this.shader_piece = PDepth; // hardcoded for testing
}

LGraphDepth.title = "Depth";
LGraphDepth.desc = "Distance from the camera to the surface";

LGraphDepth.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraphDepth.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//}

LGraphDepth.prototype.processInputCode = function()
{
    this.codes[0] = this.shader_piece.getCode({order:this.order}); // I need to check texture id
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphDepth.title, LGraphDepth);

function LGraphFrontFacing()
{
    this.addShaderOutput("front","float", {float:1});
    this.shader_piece = new PProcedural("front_facing", "frontFacing");
}

LGraphFrontFacing.title = "FrontFacing";
LGraphFrontFacing.desc = "1 in the front of the surface and 0 in its back. To give each side a different color, when both are drawn";

LGraphFrontFacing.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode({out_var:this.getVarName("front"), args:[], scope:scope, order:this.order});
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphFrontFacing.title, LGraphFrontFacing);

function LGraphInstanceGrid()
{
    this.addShaderOutput("position","vec3", {vec3:1});
    this.addShaderOutput("column","float", {float:1});
    this.addShaderOutput("row","float", {float:1});
    this.properties = { Columns:10,
                        Rows:10,
                        Spacing:1.0 };
    this.options = {    Columns:{step:1},
                        Rows:{step:1},
                        Spacing:{step:0.01}
    };
    // the half is for the cards that divide with errors: 20 / 20 can be a bit less than 1
    this.row_piece = new PFormula("instance_row", function(w, columns){
        return ["float", w.target.call("floor", [w.op("float", "/", w.op("float", "+", "v_instance", "0.5"), columns)], "float")];
    });
    this.column_piece = new PFormula("instance_column", function(w, columns, row){
        return ["float", w.target.operation("-", "v_instance", w.op("float", "*", row, columns))];
    });
    this.shader_piece = new PFormula("instance_grid", function(w, columns, rows, spacing, column, row){
        var x = w.op("float", "*", w.op("float", "-", column, columns), spacing);
        var z = w.op("float", "*", w.op("float", "-", row, rows), spacing);
        return ["vec3", "vec3(" + x + ",0.0," + z + ")"];
    });
}

LGraphInstanceGrid.title = "InstanceGrid";
LGraphInstanceGrid.desc = "Places each copy of the mesh in a grid on the floor, with its center in the object. Connect it to the vertex offset";

LGraphInstanceGrid.prototype.processInputCode = function(scope)
{
    var that = this;
    var count = function(name){ return Math.max(1, Math.round(that.properties[name]) || 1); };
    var getCode = function(piece, name, args){
        return piece.getCode({out_var:that.getVarName(name), args:args, scope:scope, order:that.order});
    };
    var columns = PFormula.number(count("Columns"));
    var id = PInstanceID.getCode({order:this.order-3});
    var row = getCode(this.row_piece, "row", [columns]);
    row.setBodyOrder(this.order-2);
    row.merge(id);
    var column = getCode(this.column_piece, "column", [columns, row.getOutputVar()]);
    column.setBodyOrder(this.order-1);
    column.merge(row);
    var position = getCode(this.shader_piece, "grid", [PFormula.number((count("Columns") - 1) / 2), PFormula.number((count("Rows") - 1) / 2),
        PFormula.number(this.properties.Spacing), column.getOutputVar(), row.getOutputVar()]);
    position.merge(column);
    this.codes = [position, column, row];
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphInstanceGrid.title, LGraphInstanceGrid);

function LGraphNormalLocal()
{
    this.addShaderOutput("normal","vec3", {vec3:1});

    this.shader_piece = PNormalLocal;
}

LGraphNormalLocal.title = "NormalLocal";
LGraphNormalLocal.desc = "The normal in the space of the object. In a sphere it is the direction from the center, and the vertex offset does not change it";

LGraphNormalLocal.prototype.processInputCode = function()
{
    this.codes[0] = this.shader_piece.getCode({order:this.order});
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphNormalLocal.title, LGraphNormalLocal);

//UVS
function LGraphPixelNormalWS()
{
    this.addShaderOutput("Pixel Normal","vec3", {vec3:1});


    this.shader_piece = PPixelNormalWS; // hardcoded for testing
}

LGraphPixelNormalWS.title = "PixelNormalWS";
LGraphPixelNormalWS.desc = "The normal in world space";

LGraphPixelNormalWS.prototype.onExecute = function()
{

}

LGraphPixelNormalWS.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode({order:this.order,
        scope:scope
    }); // I need to check texture id
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphPixelNormalWS.title, LGraphPixelNormalWS);

function LGraphSceneDepth()
{
    this.addShaderOutput("distance","float", {float:1});
    this.properties = { mode:"Behind surface" };
    this.options = { mode:{multichoice:Object.keys(LGraphSceneDepth.modes)} };
    this.shader_piece = new PProcedural("scene_depth", "sceneDepth");
}

// What the targets call them
LGraphSceneDepth.modes = {"Behind surface": "surface", "From camera": "camera", "Camera 0-1": "linear"};

LGraphSceneDepth.title = "SceneDepth";
LGraphSceneDepth.desc = "Depth of what is seen behind the surface. Behind surface: the distance between both, like the depth of water. From camera: the distance to the camera, straight ahead. Camera 0-1: the same, from the nearest to the farthest that the camera sees. Only in node materials: the others can't read the scene, so it is always far";

LGraphSceneDepth.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode({out_var:this.getVarName("scene_depth"), args:[LGraphSceneDepth.modes[this.properties.mode] || "surface"], scope:scope, order:this.order});
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphSceneDepth.title, LGraphSceneDepth);

function LGraphScreenPosition()
{
    this.addShaderOutput("position","vec2", {vec2:1});
    this.shader_piece = PScreenPosition;
}

LGraphScreenPosition.title = "ScreenPosition";
LGraphScreenPosition.desc = "Where the surface is seen in the image: 0, 0 is the bottom left corner and 1, 1 the top right one. For patterns that do not follow the mesh";

LGraphScreenPosition.prototype.processInputCode = function()
{
    this.codes[0] = this.shader_piece.getCode({order:this.order});
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphScreenPosition.title, LGraphScreenPosition);

// Nodes that move the texture coordinates around a point
(function(){

// Turns what is seen counterclockwise, `angle` is in degrees
function rotate(w, delta, angle, p)
{
    var radians = w.op("float", "*", angle, PFormula.number(Math.PI / 180));
    var sin = w.call("float", "sin", [radians]);
    var cos = w.call("float", "cos", [radians]);
    var x = w.op("float", "+", w.op("float", "*", cos, delta + ".x"), w.op("float", "*", sin, delta + ".y"));
    var y = w.op("float", "-", w.op("float", "*", cos, delta + ".y"), w.op("float", "*", sin, delta + ".x"));
    return "vec2(" + w.op("float", "+", x, PFormula.number(p.center_x)) + "," + w.op("float", "+", y, PFormula.number(p.center_y)) + ")";
}

function getDelta(w, uv, p)
{
    return w.op("vec2", "-", uv, "vec2(" + PFormula.number(p.center_x) + "," + PFormula.number(p.center_y) + ")");
}

var center_options = {center_x:{step:0.01}, center_y:{step:0.01}};

registerFormulaNode("coordinates/RotateUV", {
    desc: "Turns the texture coordinates around a center. The angle is in degrees",
    inputs: [{name:"coordinate", type:"vec2", piece:PUVs}, {name:"angle", type:"float", property:"angle"}],
    output: {name:"coordinate", type:"vec2"},
    properties: {angle:45.0, center_x:0.5, center_y:0.5},
    options: Object.assign({angle:{step:1}}, center_options),
    uv_input: 0,
    write: function(w, uv, angle, p){ return ["vec2", rotate(w, getDelta(w, uv, p), angle, p)]; }
});

registerFormulaNode("coordinates/Twirl", {
    desc: "Turns the texture coordinates more when they are farther from the center, like a whirlpool. The angle is how many degrees at a distance of 1",
    inputs: [{name:"coordinate", type:"vec2", piece:PUVs}, {name:"angle", type:"float", property:"angle"}],
    output: {name:"coordinate", type:"vec2"},
    properties: {angle:360.0, center_x:0.5, center_y:0.5},
    options: Object.assign({angle:{step:1}}, center_options),
    uv_input: 0,
    write: function(w, uv, angle, p){
        var delta = getDelta(w, uv, p);
        var distance = w.set("float", w.target.call("length", [delta], "vec2"));
        return ["vec2", rotate(w, delta, w.op("float", "*", distance, angle), p)];
    }
});

})();

//UVS
function LGraphUVs()
{
    this.addShaderOutput("UVs","vec2", {vec2:1});

    this.properties = { UTiling:1.0,
                        VTiling:1.0 };
    this.options =  this.options || {};
    this.options = {    UTiling:{ step:0.01},
                        VTiling:{step:0.01}
    };
    this.shader_piece = PUVs; // hardcoded for testing
}

LGraphUVs.title = "TextureCoords";
LGraphUVs.desc = "Texture coordinates: where each point is in an image, with its tiling";

LGraphUVs.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraphUVs.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//}

LGraphUVs.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode({order:this.order,
                                                utiling:this.properties.UTiling.toFixed(3),
                                                vtiling:this.properties.VTiling.toFixed(3),
                                                out_var:this.getVarName("uvs"),
                                                scope:scope
                                                }); // I need to check texture id
}

LGraphUVs.prototype.setFloatValue = function(old_value,new_value) {
    if( typeof(new_value) == "string") new_value = parseFloat(new_value);
    old_value = new_value;
}

LGraphUVs.prototype.setValue = function(v1,v2)
{
    this.setFloatValue(this.properties["UTiling"],v1);
    this.setFloatValue(this.properties["VTiling"],v2);
};

LiteGraph.registerShaderNodeType("coordinates/"+LGraphUVs.title , LGraphUVs);

function LGraphVertexPosLocal()
{
    this.addShaderOutput("vec3","vec3", {vec3:1});

    this.shader_piece = PVertexPosLocal;
}

LGraphVertexPosLocal.title = "VertexPositionLocal";
LGraphVertexPosLocal.desc = "Vertex position in the space of the object";

LGraphVertexPosLocal.prototype.onExecute = function()
{

}

LGraphVertexPosLocal.prototype.processInputCode = function()
{
    this.codes[0] = this.shader_piece.getCode({order:this.order});
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphVertexPosLocal.title, LGraphVertexPosLocal);

function LGraphVertexPosWS()
{
    this.addShaderOutput("vec3","vec3", {vec3:1});

    this.shader_piece = PVertexPosWS; // hardcoded for testing
}

LGraphVertexPosWS.title = "VertexPositionWS";
LGraphVertexPosWS.desc = "Position in the world";

LGraphVertexPosWS.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraphVertexPosWS.prototype.processNodePath = function()
//{
//    var input = {};
//    this.insertIntoPath(input);
//    this.node_path[0] = input;
//}

LGraphVertexPosWS.prototype.processInputCode = function()
{
    this.codes[0] = this.shader_piece.getCode({order:this.order}); // I need to check texture id
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphVertexPosWS.title, LGraphVertexPosWS);

/**
 * Created by vik on 21/01/2015.
 */


function LGraphShader()
{
    this.uninstantiable = true;
    // based_on: whose work the graph comes from, an address or any text. It does not change the shader
    // instances: how many copies of the mesh are drawn, see InstanceID
    this.properties = { based_on:"", instances:1 };
    this.options = { instances:{step:1} };
    this.clonable = false;
    this.addShaderInput("albedo","vec3", {vec3:1, vec4:1});
    this.addShaderInput("normal","vec3", {vec3:1, vec4:1}); // tangent space normal, if written
    this.addShaderInput("emission","vec3", {vec3:1, vec4:1});
    this.addShaderInput("specular","float", {float:1}); // specular power in 0..1 range
    this.addShaderInput("gloss","float", {float:1});
    this.addShaderInput("alpha","float", {float:1});
    this.addShaderInput("alpha clip","float", {float:1});
    this.addShaderInput("refraction","float", {float:1});
    this.addShaderInput("vertex offset","float", LGraphShader.offset_types);
    this.addMaterialInputs();


    //inputs: ["base color","metallic", "specular", "roughness", "emissive color", "opacity", "opacitiy mask", "normal", "world position offset", "world displacement", "tesselation multiplier", "subsurface color", "ambient occlusion", "refraction"],
//    this.properties = { color:"#ffffff",
//                        gloss:4.0,
//                        displacement_factor:1.0,
//                        light_dir_x: 1.0,
//                        light_dir_y: 1.0,
//                        light_dir_z: 1.0
//    };

//    this.options = {
//        gloss:{step:0.01},
//        displacement_factor:{step:0.01},
//        light_dir_x:{min:-1, max:1, step:0.01},
//        light_dir_y:{min:-1, max:1, step:0.01},
//        light_dir_z:{min:-1, max:1, step:0.01}
//    };

    this.size = [Math.max(125, this.size[0]), Math.max(250, this.size[1])];
    this.shader_piece = ShaderConstructor;
}

LGraphShader.title = "Output";
LGraphShader.desc = "The material: what is connected here is what is seen";
LGraphShader.skip_list = true; // every graph has one already


// A float moves the vertices along their normal, and a vec3 in any direction, in the space of the object
LGraphShader.offset_types = {float:1, vec3:1};
LGraphShader.MAX_INSTANCES = 10000;

// Only for the materials of three.js, and `material`, that has the value of all the inputs that are not connected. New ones have to be added at the end: the links of the graphs are saved by position.
LGraphShader.material_inputs = [["metalness","float"], ["roughness","float"], ["ao","float"], ["clearcoat","float"],
    ["clearcoat roughness","float"], ["sheen","vec3"], ["sheen roughness","float"], ["iridescence","float"],
    ["transmission","float"], ["thickness","float"], ["material","Material"]];

LGraphShader.prototype.addMaterialInputs = function()
{
    for(var i = this.inputs.length - 9; i < LGraphShader.material_inputs.length; ++i){
        var input = LGraphShader.material_inputs[i];
        this.addShaderInput(input[0], input[1], {vec3:{vec3:1, vec4:1}, float:{float:1}, Material:{Material:1}}[input[1]]);
    }
}

// graphs saved before do not have all the inputs
LGraphShader.prototype.onConfigure = function()
{
    ShaderNode.prototype.onConfigure.call(this);
    var width = this.size[0], height = this.size[1];
    this.addMaterialInputs();
    this.inputs[8].types = LGraphShader.offset_types; // it only accepted a float
    var size = this.computeSize();
    this.size = [Math.max(width, size[0]), Math.max(height, size[1])];
}

// if the material of the graph does something with an input
LGraphShader.prototype.isInputUsed = function(slot)
{
    if(this.inputs[slot].name == "material")
        return true;
    var target = this.graph && this.graph.shader_target;
    if(!target || !target.materials)
        return slot < 9;
    return target.getMaterial(this.graph.material).inputs.indexOf(this.inputs[slot].name) != -1;
}

// The others are hidden, but they are still there: links are saved by position. If they have a link they are only dimmed.
LGraphShader.prototype.isInputVisible = function(slot)
{
    return this.inputs[slot].link != null || this.isInputUsed(slot);
}

LGraphShader.prototype.getConnectionPos = function(is_input, slot, out)
{
    if(!is_input || this.flags.collapsed || !this.inputs[slot])
        return LGraphNode.prototype.getConnectionPos.call(this, is_input, slot, out);
    var row = 0;
    for(var i = 0; i < slot; ++i)
        if(this.isInputVisible(i))
            row++;
    out = LGraphNode.prototype.getConnectionPos.call(this, true, row, out);
    if(!this.isInputVisible(slot))
        out[0] = out[1] = -1e7; // where it can't be seen or clicked
    return out;
}

// called before drawing, the material can change at any time
LGraphShader.prototype.updateInputs = function()
{
    var that = this;
    var target = this.graph && this.graph.shader_target;
    var labels = target && target.materials && target.getMaterial(this.graph.material).labels || {};
    this.inputs.forEach(function(input){
        if(labels[input.name])
            input.label = labels[input.name];
        else
            delete input.label;
    });
    var rows = this.inputs.filter(function(input, i){ return that.isInputVisible(i); }).length;
    this.size[1] = (rows + 0.5) * LiteGraph.NODE_SLOT_HEIGHT;
}

LGraphShader.prototype.setValue = function(v)
{

};

LGraphShader.prototype.onExecute = function()
{
    this.graph.shader_output = this.generateShader(this.graph.shader_target || EZShaderLib.targets.webgl);
}

LGraphShader.prototype.onDrawBackground = function(ctx)
{
    //show the current value
    //this.outputs[0].label = this.properties["value"].toFixed(3);
}

LGraphShader.prototype.onWidget = function(e,widget)
{

}

LGraphShader.prototype.sortPathByOrder = function (map)
{
    var tupleArray = [];
    for (var key in map) tupleArray.push([key, map[key]]);
    tupleArray.sort(function (a, b) { return a[1].order - b[1].order });
    return tupleArray;
}

LGraphShader.prototype.getFullCode = function(slot, scope, modifier) {
    CodePiece.ORDER_MODIFIER = modifier;
    var path = this.getInputNodePath(slot);
    var sorted_map = this.sortPathByOrder(path);
    for(var i = 0; i < sorted_map.length; ++i){
        var node = sorted_map[i][1];
        if (node != this)
            node.processInputCode(scope);
    }
    var code = this.getInputCode(slot) || EZShaderLib.EMPTY_CODE; // 0 it's the color
    return this.convertCode(slot, code);
}

// a node can be connected here before its own type is known, so the type may not be the one of the input
LGraphShader.prototype.convertCode = function(slot, code) {
    var name = code.getOutputVar();
    if(!name)
        return code;
    var type = this.getConnectedType(slot);
    if(this.inputs[slot].name == "vertex offset" && type == "vec3"){
        code = code.clone();
        code.is_vector = true;
        return code;
    }
    var is_vector = this.inputs[slot].type == "vec3";
    var converted = is_vector && type == "vec4" ? name : EZShaderLib.convertType(name, type, is_vector ? "vec3" : "float"); // the targets take the xyz
    if(converted == name)
        return code;
    code = code.clone();
    code.output_var = converted;
    return code;
}

/**
 * What the graph gives when it is used as a material
 * @method getChannels
 * @return {Object} {type, actual} of each connected input, by name. actual is the type of what is connected
 */
LGraphShader.prototype.getChannels = function()
{
    var channels = {};
    for(var i = 0; i < this.inputs.length; ++i){
        var name = this.inputs[i].name;
        var origin = this.getInputNode(i);
        if(!origin)
            continue;
        if(name == "material"){
            channels = Object.assign(origin.getChannels ? origin.getChannels() : {}, channels);
            continue;
        }
        var actual = this.getConnectedType(i);
        channels[name] = {type: name == "vertex offset" && actual == "vec3" ? "vec3" : this.inputs[i].type, actual: actual};
    }
    return channels;
}

/**
 * Writes the shader of the graph
 * @method generateShader
 * @param {Object} target one of EZShaderLib.targets
 * @return {Object} vertex_code, fragment_code, globals, instances and samplers: [{uniform, name, cube}]. For the node materials of
 *                  three.js, material_code and imports instead of the first two, and samplers also have `color`
 */
LGraphShader.prototype.generateShader = function(target)
{
    var expanded = this.graph.expandMaterials(target);
    if(expanded)
        return expanded.findNodesByType("core/Output")[0].generateShader(target);

    var that = this;
    this.graph.updateVarNames();
    var shader = EZShaderLib.withTarget(target, function(){ return that.assembleShader(); });
    shader.instances = Math.min(LGraphShader.MAX_INSTANCES, Math.max(1, Math.round(this.properties.instances) || 1));
    return shader;
}

LGraphShader.prototype.assembleMaterial = function() {
    var target = EZShaderLib.target;
    var names = target.getMaterial(this.graph.material).inputs;
    var codes = {};
    for(var i = 0; i < this.inputs.length; ++i){
        var name = this.inputs[i].name;
        if(names.indexOf(name) == -1)
            continue;
        var code = this.getFullCode(i, name == "vertex offset" ? CodePiece.VERTEX : CodePiece.FRAGMENT, name == "normal" ? 1000 : 0);
        if(name == "normal" && code.getOutputVar())
            code.fragment.setBody("normal = normalize("+code.getOutputVar()+".xyz);\n", -5);
        codes[name] = code;
    }
    var shader = target.createShader(this.graph.material, codes);
    shader.globals = this.graph.globals;
    shader.samplers = this.getSamplers(shader.uniforms);

    // images are colors if they are used whole as one, the rest are numbers and can't be converted
    var that = this;
    var colors = {};
    this.inputs.forEach(function(input, slot){
        if(input.type == "vec3" && input.name != "normal" && codes[input.name])
            that.findColorTextures(that, slot, colors, {});
    });
    shader.samplers.forEach(function(sampler){ sampler.color = that.isColorTexture(sampler.uniform, !!colors[sampler.uniform]); });
    return shader;
}

// What the nodes of an image say in color_space, or `automatic`
LGraphShader.prototype.isColorTexture = function(uniform, automatic) {
    var chosen = {};
    this.graph._nodes.forEach(function(node){
        if(node.getTextureUniform && node.getTextureUniform() == uniform && node.properties.texture_type != "Normal map")
            chosen[node.properties.color_space] = true;
    });
    return chosen.Color ? true : chosen.Data ? false : automatic;
}

// Adds to `colors` the uniforms of the images whose color arrives to an input. What is connected to the coordinates of a
// texture does not count: it moves the image, it is not a color.
LGraphShader.prototype.findColorTextures = function(node, slot, colors, visited) {
    var link = this.graph.links[node.inputs[slot].link];
    var origin = link && this.graph.getNodeById(link.origin_id);
    if(!origin)
        return;
    if(origin.getTextureUniform){
        if(link.origin_slot == 1 && origin.properties.texture_type != "Normal map")
            colors[origin.getTextureUniform()] = true;
        return;
    }
    if(origin.getChannelInput){ // the function of a material, only what gives this channel
        this.findColorTextures(origin, origin.getChannelInput(link.origin_slot), colors, visited);
        return;
    }
    if(visited[origin.id])
        return;
    visited[origin.id] = true;
    for(var i = 0; origin.inputs && i < origin.inputs.length; ++i)
        this.findColorTextures(origin, i, colors, visited);
}

// the textures that are really used, `uniforms` has the ones that are declared in the code
LGraphShader.prototype.getSamplers = function(uniforms, samplers) {
    samplers = samplers || {};
    this.graph._nodes.forEach(function(node){
        if(!node.getTextureUniform)
            return;
        var uniform = node.getTextureUniform();
        if(uniforms[uniform])
            samplers[uniform] = {uniform: uniform, name: node.properties.name, cube: node.is_cube};
    });
    return Object.keys(samplers).map(function(uniform){ return samplers[uniform]; });
}

LGraphShader.prototype.assembleShader = function() {

    if(EZShaderLib.target.materials)
        return this.assembleMaterial();

    var color_code = this.getFullCode(0, CodePiece.FRAGMENT, 0);
    var normal_code = this.getFullCode(1, CodePiece.FRAGMENT, 1000);
    if(normal_code.getOutputVar()) normal_code.fragment.setBody("normal = normalize("+normal_code.getOutputVar()+".xyz);\n", -5);
    var emission_code = this.getFullCode(2, CodePiece.FRAGMENT,0);
    var specular_code = this.getFullCode(3, CodePiece.FRAGMENT,0);
    var gloss_code = this.getFullCode(4, CodePiece.FRAGMENT,0);
    var alpha_code = this.getFullCode(5, CodePiece.FRAGMENT,0);
    var alphaclip_code = this.getFullCode(6, CodePiece.FRAGMENT,0);
    var refraction_code = this.getFullCode(7, CodePiece.FRAGMENT,0);
    var world_offset_code = this.getFullCode(8, CodePiece.VERTEX,0);



    var shader = this.shader_piece.createShader(this.graph.scene_properties ,color_code,normal_code,emission_code,specular_code,gloss_code,alpha_code,alphaclip_code,refraction_code, world_offset_code);

    shader.globals = this.graph.globals;

    shader.samplers = this.getSamplers(EZShaderLib.getUniforms(shader),
        {u_cube_default_texture: {uniform: "u_cube_default_texture", name: "cube_default", cube: true}});
    return shader;
}

LiteGraph.registerShaderNodeType("core/"+ LGraphShader.title ,LGraphShader);

//Constant
function LGraphCompsToVec()
{
    this.output_array_types = [ "" , "float","vec2", "vec3" , "vec4"];
    this.addShaderOutput("result","");
    this.addShaderInput("x","", {float:1});
    this.addShaderInput("y","", {float:1});
    this.addShaderInput("z","", {float:1});
    this.addShaderInput("v","", {float:1});

    this.shader_piece = new PConstant("vec4");

}

LGraphCompsToVec.title = "CompsToVec";
LGraphCompsToVec.desc = "Joins numbers in a vector";


LGraphCompsToVec.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraphCompsToVec.prototype.processNodePath = function()
//{
//    var input1 = this.getInputNodePath(0);
//    var input2 = this.getInputNodePath(1);
//    var input3 = this.getInputNodePath(2);
//    var input4 = this.getInputNodePath(3);
//
//    this.mergePaths(input1,input2);
//    this.mergePaths(input1,input3);
//    this.mergePaths(input1,input4);
//    this.insertIntoPath(input1);
//
//
//    this.node_path[0] = input1;
//
//
//}

// size of the vector, up to the last connected input
LGraphCompsToVec.prototype.getSize = function()
{
    for(var i = this.inputs.length - 1; i >= 0; i--)
        if(this.inputs[i].link != null)
            return i + 1;
    return 0;
}

LGraphCompsToVec.prototype.processInputCode = function(scope)
{
    var size = this.getSize();
    var type = size < 2 ? "float" : "vec"+size;
    var codes = [];
    var vars = [];
    for(var i = 0; i < Math.max(size, 1); i++){
        codes[i] = this.getInputCode(i) || EZShaderLib.EMPTY_CODE;
        vars[i] = codes[i].getOutputVar() || "0.0"; // the gaps are filled with 0
    }

    this.shader_piece.setType(type);
    var output_code = this.codes[0] = this.shader_piece.getCode(
        { out_var:this.getVarName(type),
            a:type+"("+vars.join(",")+")",
            scope:scope,
            order:this.order
        });
    for(var i = 0; i < codes.length; i++)
        output_code.merge(codes[i]);
}

// the output type depends on the connected inputs
LGraphCompsToVec.prototype.updateOutputType = function()
{
    this.outputs[0].types = {};
    this.outputs[0].types[this.output_array_types[this.getSize()]] = 1;
}

LGraphCompsToVec.prototype.onInputDisconnect = LGraphCompsToVec.prototype.updateOutputType;
LGraphCompsToVec.prototype.onInputConnect = LGraphCompsToVec.prototype.updateOutputType;



LiteGraph.registerShaderNodeType("coordinates/"+LGraphCompsToVec.title , LGraphCompsToVec);

function LGraphTexture()
{
    this.addShaderOutput("Texture","Texture",{Texture:1});
    this.addShaderOutput("Color","vec4", {vec4:1});
    this.addShaderOutput("R","float", {float:1});
    this.addShaderOutput("G","float", {float:1});
    this.addShaderOutput("B","float", {float:1});
    this.addShaderOutput("A","float", {float:1});
    this.addShaderInput("UVs","vec2", {vec2:1});

    // properties for for dat gui
    this.properties =  this.properties || {};
    this.properties.name = "";
    this.properties.texture_url = "";
    this.properties.texture_type = "Color";
    this.properties.normal_map_type = "Tangent space";
    this.properties.color_space = "Auto";


    this.options =  this.options || {};
    this.options.is_global = {hidden:false};
    this.options.texture_url = {hidden:1};
    var that = this;
    this.options.texture_type = {multichoice:[ 'Color', 'Normal map'], reloadonchange:1,
                                 callback: "toggleNormalMap"};
    this.options.normal_map_type = {multichoice:[ 'Tangent space', 'Model space', 'Bump map' ], hidden:1};
    this.options.color_space = LGraphTexture.getColorSpaceOptions();


    //this.size = [LGraphTexture.image_preview_size, LGraphTexture.image_preview_size];
    this.size = [170,165];
    this.shader_piece = PTextureSample; // hardcoded for testing
    this.uvs_piece = PUVs;
}

LGraphTexture.title = "TextureSample";
LGraphTexture.desc = "Reads the color of an image";
LGraphTexture.widgets_info = {"name": { widget:"texture"} };

LGraphTexture.image_preview_size = 256;

// Where the images come from. The page replaces it, so the nodes do not depend on any renderer:
//   load(name, url, is_cube)       asks for an image, it does nothing if it is already loaded
//   loadFile(name, file, is_cube)  the same with a file dropped on a node
//   getImage(name)                 the image to draw in the node, or null while it is not ready
LiteGraph.shader_textures = {
    load: function(name, url, is_cube){},
    loadFile: function(name, file, is_cube){},
    getImage: function(name){ return null; }
};

// If the image is a color, and it has to be converted to linear, or it is data, like a mask or the roughness. Auto finds it
// in the connections. Only for the targets with linear colors: the raw shaders use every image as it is.
LGraphTexture.getColorSpaceOptions = function()
{
    return {multichoice:["Auto", "Color", "Data"], callback: "shareColorSpace"};
}

// an image is loaded only once, so all the nodes that use it have the same
LGraphTexture.prototype.shareColorSpace = function()
{
    var that = this;
    this.graph._nodes.forEach(function(node){
        if(node.getTextureUniform && node.getTextureUniform() == that.getTextureUniform())
            node.properties.color_space = that.properties.color_space;
    });
}

LGraphTexture.prototype.onConfigure = function()
{
    ShaderNode.prototype.onConfigure.call(this);
    this.toggleNormalMap(); // the options of older graphs do not say everything
}

LGraphTexture.prototype.toggleNormalMap = function () {
    this.options.color_space.hidden = this.properties.texture_type == "Normal map" ? 1 : 0; // it is always data
    if(this.properties.texture_type == "Normal map") {
        this.options.normal_map_type.hidden = 0;
    } else  {
        this.options.normal_map_type.hidden = 1;
    }
}


LGraphTexture.prototype.is_cube = false;
LGraphTexture.prototype.uv_input = 0; // the input that has the texture coordinates of the mesh if nothing is connected

LGraphTexture.prototype.onDropFile = function(file)
{
    this.properties.name = LiteGraph.removeExtension(file.name);
    this.properties.texture_url = ""; // the image is only in the page
    LiteGraph.shader_textures.loadFile(this.properties.name, file, this.is_cube);
    LiteGraph.dispatchEvent("contentChange", null, null);
}

LGraphTexture.prototype.getExtraMenuOptions = function(graphcanvas)
{
    var that = this;
    if(!this.properties.name || this.properties.texture_url) // only for the dropped images
        return;
    return [ {content:"Clear", callback:
        function() {
            that.properties.name = "";
            that.properties.texture_url = "";
            LiteGraph.dispatchEvent("contentChange", null, null);
        }
    }];
}

LGraphTexture.prototype.onExecute = function()
{
    if(this.properties.name)
        LiteGraph.shader_textures.load(this.properties.name, this.properties.texture_url, this.is_cube);
}

LGraphTexture.prototype.onDrawBackground = function(ctx)
{
    if( this.flags.collapsed || this.size[1] <= 20 )
        return;

    var image = this.properties.name && LiteGraph.shader_textures.getImage(this.properties.name);
    if(image)
        ctx.drawImage(image, this.size[1]* 0.05, this.size[1]* 0.15, this.size[0]* 0.75, this.size[1]* 0.75);
}

// name of the uniform with the texture
LGraphTexture.prototype.getTextureUniform = function()
{
    return "u_" + (this.properties.name || "default_name").replace(/\W/g, "_") + "_texture";
}

LGraphTexture.prototype.processInputCode = function(scope)
{

//    if(this.properties.texture_type == "Normal map") {
//        if (!this.properties.hasOwnProperty("normal_map_type"))
//            this.properties.normal_map_type = "Tangent space";
//    } else
//        delete this.properties.normal_map_type;



    var input_code = this.getInputCode(0) || this.onGetNullCode(0);
    var texture_type = 0;
    if(this.properties.texture_type == "Normal map"  ){
        if(this.properties.normal_map_type == "Tangent space")
            texture_type =  EZShaderLib.TANGENT_MAP;
        else if(this.properties.normal_map_type == "Model space")
            texture_type = EZShaderLib.NORMAL_MAP;
        else if(this.properties.normal_map_type == "Bump map")
            texture_type = EZShaderLib.BUMP_MAP;
    }
    else
        texture_type = EZShaderLib.COLOR_MAP;


    if(input_code){
        var texture_name = this.getTextureUniform();
        var color_output = this.codes[1] = this.shader_piece.getCode(
            {   out_var:this.getVarName("color"),
                input:input_code.getOutputVar(),
                texture_id:texture_name,
                texture_type:texture_type,
                scope:scope,
                order:this.order
            });

        color_output.merge(input_code);
        var r_chan = color_output.clone();
        r_chan.output_var = color_output.getOutputVar()+".r";
        this.codes[2] = r_chan;
        var g_chan = color_output.clone();
        g_chan.output_var = color_output.getOutputVar()+".g";
        this.codes[3] = g_chan;
        var b_chan = color_output.clone();
        b_chan.output_var = color_output.getOutputVar()+".b";
        this.codes[4] = b_chan;
        var a_chan = color_output.clone();
        a_chan.output_var = color_output.getOutputVar()+".a";
        this.codes[5] = a_chan;
//        this.codes[3]
//        this.codes[4]
//        this.codes[5]
    } else {
        this.codes[0] = EZShaderLib.EMPTY_CODE;
        this.codes[1] = EZShaderLib.EMPTY_CODE;
        this.codes[2] = EZShaderLib.EMPTY_CODE;
        this.codes[3] = EZShaderLib.EMPTY_CODE;
        this.codes[4] = EZShaderLib.EMPTY_CODE;
        this.codes[5] = EZShaderLib.EMPTY_CODE;
    }

}

LGraphTexture.prototype.onGetNullCode = function(slot)
{
    if(slot == 0) {
        var code = this.uvs_piece.getCode( {order:this.order-1});
        return code;
    }

}


LiteGraph.registerShaderNodeType("texture/"+LGraphTexture.title, LGraphTexture );
window.LGraphTexture = LGraphTexture;

function LGraphCubemap()
{
    this.addShaderOutput("Cubemap","Cubemap");
    this.addShaderOutput("Color","vec4", {vec4:1});
    this.addShaderInput("vec3","vec3", {vec3:1});
    this.properties =  this.properties || {};
    this.properties.name = "";

    this.properties =  this.properties || {};
    this.properties.name = "";
    this.properties.texture_url = "";
    this.options =  this.options || {};
    this.options.is_global = {hidden:false};
    this.properties.color_space = "Auto";
    this.options = {    texture_url:{hidden:1}, color_space:LGraphTexture.getColorSpaceOptions()};



    this.size = [LGraphTexture.image_preview_size, LGraphTexture.image_preview_size];

    this.shader_piece = PTextureSampleCube; // hardcoded for testing
    this.vector_piece = new PReflected();
    this.size = [170,165];
}

LGraphCubemap.title = "TextureSampleCube";
LGraphCubemap.desc = "Reads the color of a cubemap in a direction";

LGraphCubemap.prototype.is_cube = true;
LGraphCubemap.prototype.onDropFile = LGraphTexture.prototype.onDropFile;
LGraphCubemap.prototype.onExecute = LGraphTexture.prototype.onExecute;
LGraphCubemap.prototype.shareColorSpace = LGraphTexture.prototype.shareColorSpace;
LGraphCubemap.prototype.getTextureUniform = LGraphTexture.prototype.getTextureUniform;

LGraphCubemap.prototype.processInputCode = function(scope)
{
    var input_code = this.getInputCode(0) || this.onGetNullCode(0); // get input in link 0
    if(input_code){
        var texture_name = this.getTextureUniform();
        var color_code = this.codes[1] = this.shader_piece.getCode(
            {   out_var:this.getVarName("color"),
                input:input_code.getOutputVar(),
                texture_id:texture_name,
                scope:scope,
                order:this.order
            });
        color_code.merge(input_code);

    } else {
        this.codes[0] = EZShaderLib.EMPTY_CODE;
        this.codes[1] = EZShaderLib.EMPTY_CODE;
    }

}

LGraphCubemap.prototype.onGetNullCode = function(slot)
{
    if(slot == 0){
        var code = this.vector_piece.getCode({order:this.order-1});
        return code;
    }
}

LiteGraph.registerShaderNodeType("texture/"+LGraphCubemap.title, LGraphCubemap );
window.LGraphCubemap = LGraphCubemap;

// An image that is projected from the three axes. It has the properties and the outputs of TextureSample
function LGraphTriplanar()
{
    LGraphTexture.call(this);
    this.inputs = [];
    this.addShaderInput("position","vec3", {vec3:1, vec4:1});
    this.properties.space = "Object";
    this.properties.scale = 1.0;
    this.properties.sharpness = 4.0;
    this.options.space = {multichoice:["Object", "World"]};
    this.options.scale = {step:0.1};
    this.options.sharpness = {min:1, max:32, step:0.5};
    this.size = [170,130];
    this.shader_piece = new PFormula("triplanar", writeTriplanar);
}

LiteGraph.extendClass(LGraphTriplanar, LGraphTexture);

LGraphTriplanar.title = "Triplanar";
LGraphTriplanar.desc = "Puts an image on the mesh from its three axes, so it needs no texture coordinates and has no seams. In the space of the object it moves with it";
LGraphTriplanar.widgets_info = LGraphTexture.widgets_info;

LGraphTriplanar.prototype.uv_input = null;
LGraphTriplanar.prototype.onDrawBackground = null; // the image is in the preview

// the other types of normal maps are for the coordinates of the mesh
LGraphTriplanar.prototype.toggleNormalMap = function()
{
    LGraphTexture.prototype.toggleNormalMap.call(this);
    this.options.normal_map_type.hidden = 1;
}

LGraphTriplanar.prototype.processInputCode = function(scope)
{
    var target = EZShaderLib.target;
    var is_object = this.properties.space != "World";
    var is_normal = this.properties.texture_type == "Normal map";
    var input = this.getInputCode(0);
    var position = input || (is_object ? PVertexPosLocal : PVertexPosWS).getCode({order:this.order-1});
    var normal = (is_object ? PNormalLocal : PPixelNormalWS).getCode({order:this.order-1, scope:scope});
    var texture = this.getTextureUniform();
    var code = this.shader_piece.getCode({
        out_var:this.getVarName("triplanar"),
        args:[position.getOutputVar() + (input && this.getConnectedType(0) == "vec4" ? ".xyz" : ""), normal.getOutputVar(), texture,
            PFormula.number(this.properties.scale), PFormula.number(Math.max(1, Number(this.properties.sharpness) || 1)), is_normal, is_object],
        scope:scope,
        order:this.order
    });
    var piece = scope == CodePiece.VERTEX ? code.vertex : code.fragment;
    piece.addHeaderLine("uniform sampler2D " + texture + ";\n");
    if(is_normal && is_object && scope != CodePiece.VERTEX && target.worldNormalHeader())
        piece.addHeaderLine(target.worldNormalHeader());
    code.merge(position);
    code.merge(normal);
    this.codes = [null, code].concat(["r", "g", "b", "a"].map(function(channel){
        var output = code.clone();
        output.output_var = code.getOutputVar() + "." + channel;
        return output;
    }));
}

function writeTriplanar(w, position, normal, texture, scale, sharpness, is_normal, is_object, is_vertex)
{
    var pos = w.op("vec3", "*", position, scale);
    var n = w.call("vec3", "normalize", [normal]);
    // how much is seen of each projection
    var amount = w.call("vec3", "pow", [w.call("vec3", "abs", [n]), "vec3(" + [sharpness, sharpness, sharpness].join(",") + ")"]);
    var total = w.op("float", "+", w.op("float", "+", amount + ".x", amount + ".y"), amount + ".z");
    amount = w.op("vec3", "/", amount, total);

    var values = [["z", "y"], ["x", "z"], ["x", "y"]].map(function(axes){
        return w.set("vec4", w.target.sample2D(texture, "vec2(" + pos + "." + axes[0] + "," + pos + "." + axes[1] + ")"));
    });
    if(is_normal) { // https://bgolus.medium.com/normal-mapping-for-a-triplanar-shader-10bf39dca05a, the whiteout blend
        values = values.map(function(value, i){
            var t = w.op("vec3", "-", w.op("vec3", "*", value + ".xyz", "2.0"), "1.0");
            var front = w.call("float", "abs", [t + ".z"]);
            var add = function(channel, axis){ return w.op("float", "+", t + "." + channel, n + "." + axis); };
            var channels = [
                function(){ return [w.op("float", "*", front, n + ".x"), add("y", "y"), add("x", "z")]; },
                function(){ return [add("x", "x"), w.op("float", "*", front, n + ".y"), add("y", "z")]; },
                function(){ return [add("x", "x"), add("y", "y"), w.op("float", "*", front, n + ".z")]; }
            ][i]();
            return w.set("vec3", "vec3(" + channels.join(",") + ")");
        });
    }
    var type = is_normal ? "vec3" : "vec4";
    var parts = values.map(function(value, i){ return w.op(type, "*", value, amount + "." + "xyz".charAt(i)); });
    var sum = w.op(type, "+", parts[0], parts[1]);
    if(!is_normal)
        return ["vec4", w.target.operation("+", sum, parts[2])];
    var result = w.call("vec3", "normalize", [w.op("vec3", "+", sum, parts[2])]);
    if(is_object)
        result = w.set("vec3", w.target.worldNormal(result, is_vertex));
    return ["vec4", "vec4(" + result + ",1.0)"];
}

LiteGraph.registerShaderNodeType("texture/"+LGraphTriplanar.title, LGraphTriplanar);

//Constant
function LGraphVecToComps()
{
    this.addShaderInput("vec","", {vec4:1,vec3:1,vec2:1});
    this.addShaderOutput("x","", {float:1});
    this.addShaderOutput("y","", {float:1});
    this.addShaderOutput("z","", {float:1});
    this.addShaderOutput("v","", {float:1});

}

LGraphVecToComps.title = "VecToComps";
LGraphVecToComps.desc = "Divides a vector in its numbers";


LGraphVecToComps.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraphVecToComps.prototype.processNodePath = function()
//{
//    var input = this.getInputNodePath(0);
//
//    this.insertIntoPath(input);
//
//    this.node_path[0] = input;
//    this.node_path[1] = input;
//    this.node_path[2] = input;
//    this.node_path[3] = input;
//
//
//
//}

LGraphVecToComps.prototype.processInputCode = function(scope)
{
    this.codes = []; // without its inputs the node has no code
    var input_code = this.getInputCode(0);

    if(input_code){
        var x_chan = input_code.clone();
        x_chan.output_var = input_code.getOutputVar()+".x";
        this.codes[0] = x_chan;
        var y_chan = input_code.clone();
        y_chan.output_var = input_code.getOutputVar()+".y";
        this.codes[1] = y_chan;
        var z_chan = input_code.clone();
        z_chan.output_var = input_code.getOutputVar()+".z";
        this.codes[2] = z_chan;
        var v_chan = input_code.clone();
        v_chan.output_var = input_code.getOutputVar()+".w";
        this.codes[3] = v_chan;
    }
}
LiteGraph.registerShaderNodeType("coordinates/"+LGraphVecToComps.title , LGraphVecToComps);

//Constant
function LGraphVecToVec()
{
    this.addShaderInput("vec","", null, {types_list: {float:1, vec3:1, vec4:1, vec2:1},  use_t:1});
    this.addShaderOutput("number","float", {float:1});
    this.addShaderOutput("vec2","vec2", {vec2:1});
    this.addShaderOutput("vec3","vec3",  {vec3:1});
    this.addShaderOutput("vec4","vec4", {vec4:1});

    this.shader_piece = new PVecToVec();

}

LGraphVecToVec.title = "VecToVec";
LGraphVecToVec.desc = "Changes the size of a vector";


LGraphVecToVec.prototype.onExecute = function()
{
    //this.processNodePath();
}
//
//LGraphVecToVec.prototype.processNodePath = function()
//{
//    var input1 = this.getInputNodePath(0);
//
//
//    this.insertIntoPath(input1);
//
//
//    this.node_path[0] = input1;
//    this.node_path[1] = input1;
//    this.node_path[2] = input1;
//    this.node_path[3] = input1;
//
//
//}

LGraphVecToVec.prototype.processInputCode = function(scope)
{

    var v = this.getInputCode(0) || EZShaderLib.EMPTY_CODE;

    var output_code = this.codes[0] = this.shader_piece.getCode(
        {   out_var:this.getVarName("float"),
            out_type:"float",
            in_type:this.getInputType(),
            a: v.getOutputVar() || "0.0",
            scope:scope,
            order:this.order
        });
    output_code.merge(v);

    output_code = this.codes[1] = this.shader_piece.getCode(
        {   out_var:this.getVarName("vec2"),
            out_type:"vec2",
            in_type:this.getInputType(),
            a: v.getOutputVar() || "0.0",
            scope:scope,
            order:this.order
        });
    output_code.merge(v);

    output_code = this.codes[2] = this.shader_piece.getCode(
        {   out_var:this.getVarName("vec3"),
            out_type:"vec3",
            in_type:this.getInputType(),
            a: v.getOutputVar() || "0.0",
            scope:scope,
            order:this.order
        });
    output_code.merge(v);

    output_code = this.codes[3] = this.shader_piece.getCode(
        {   out_var:this.getVarName("vec4"),
            out_type:"vec4",
            in_type:this.getInputType(),
            a: v.getOutputVar() || "0.0",
            scope:scope,
            order:this.order
        });
    output_code.merge(v);

}


LGraphVecToVec.prototype.getInputType = function()
{
    var obj = this.T_in_types;
    var string_type = LiteGraph.getOtputTypeFromMap(obj);
    return string_type;
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphVecToVec.title , LGraphVecToVec);

function LGraphAbs()
{
    this._ctor(LGraphAbs.title);

    this.code_name = "abs";
    this.output_types = null;
    this.out_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_types = null;
    this.in_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};

    LGraph1ParamNode.call( this);
}

LGraphAbs.prototype = Object.create(LGraph1ParamNode);
LGraphAbs.prototype.constructor = LGraphAbs;

LGraphAbs.title = "Abs";
LGraphAbs.desc = "The value without its sign";


LiteGraph.extendClass(LGraphAbs,LGraph1ParamNode);
LiteGraph.registerShaderNodeType("math/"+LGraphAbs.title, LGraphAbs);

function LGraphCos()
{
    this._ctor(LGraphCos.title);

    this.code_name = "cos";
    this.output_types = null;
    this.out_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_types = null;
    this.in_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    LGraph1ParamNode.call( this);
}

LGraphCos.prototype = Object.create(LGraph1ParamNode); // we inherit from Entity
LGraphCos.prototype.constructor = LGraphCos;

LGraphCos.title = "Cos";
LGraphCos.desc = "Cosine, in radians";


LiteGraph.extendClass(LGraphCos,LGraph1ParamNode);
LiteGraph.registerShaderNodeType("math/"+LGraphCos.title, LGraphCos);

function LGraphExp()
{
    this._ctor(LGraphExp.title);

    this.code_name = "exp2";
    this.output_types = null;
    this.out_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_types = null;
    this.in_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    LGraph1ParamNode.call( this);
}

LGraphExp.prototype = Object.create(LGraph1ParamNode); // we inherit from Entity

LGraphExp.prototype.constructor = LGraphExp;

LGraphExp.title = "Exp2";
LGraphExp.desc = "2 raised to the value";


LiteGraph.extendClass(LGraphExp,LGraph1ParamNode);
LiteGraph.registerShaderNodeType("math/"+LGraphExp.title, LGraphExp);

function LGraphFrac()
{
    this._ctor(LGraphFrac.title);
    this.code_name = "fract";
    this.output_types = null;
    this.out_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_types = null;
    this.in_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    LGraph1ParamNode.call( this);
}

LGraphFrac.prototype = Object.create(LGraph1ParamNode); // we inherit from Entity
LGraphFrac.prototype.constructor = LGraphFrac;

LGraphFrac.title = "Fract";
LGraphFrac.desc = "Only the decimals";


LiteGraph.extendClass(LGraphFrac,LGraph1ParamNode);
LiteGraph.registerShaderNodeType("math/"+LGraphFrac.title, LGraphFrac);

function LGraphNormnalize()
{
    this._ctor(LGraphNormnalize.title);

    this.code_name = "normalize";
    this.output_types = null;
    this.out_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_types = null;
    this.in_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    LGraph1ParamNode.call( this);
}

LGraphNormnalize.prototype = Object.create(LGraph1ParamNode); // we inherit from Entity

LGraphNormnalize.prototype.constructor = LGraphNormnalize;

LGraphNormnalize.title = "Normalize";
LGraphNormnalize.desc = "The same direction with length 1";


LiteGraph.extendClass(LGraphNormnalize,LGraph1ParamNode);
LiteGraph.registerShaderNodeType("math/"+LGraphNormnalize.title, LGraphNormnalize);

function LGraphSin()
{
    this._ctor(LGraphSin.title);

    this.code_name = "sin";
    this.output_types = null;
    this.out_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_types = null;
    this.in_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    LGraph1ParamNode.call( this);
}

LGraphSin.prototype = Object.create(LGraph1ParamNode); // we inherit from Entity

LGraphSin.prototype.constructor = LGraphSin;

LGraphSin.title = "Sin";
LGraphSin.desc = "Sine, in radians";


LiteGraph.extendClass(LGraphSin,LGraph1ParamNode);
LiteGraph.registerShaderNodeType("math/"+LGraphSin.title, LGraphSin);

function LGraphOperation()
{
    this.output_types = this.output_types || null;
    this.out_extra_info = this.out_extra_info || {types_list: {float:1},   use_t:1};
    this.intput_typesA = this.intput_typesA || null;
    this.in_extra_infoA = this.in_extra_infoA || {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1}
    this.intput_typesB = this.intput_typesB || null;
    this.in_extra_infoB = this.in_extra_infoB || {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
//    this.output_types = {vec2:1, float:1, vec3:1,  vec4:1};
//    this.intput_typesA = {vec2:1, float:1, vec3:1,  vec4:1};
//    this.intput_typesB = {vec2:1, float:1, vec3:1, vec4:1};


    this.number_piece = new PConstant("float"); // hardcoded when the inputs are null
    this.properties = { A:0.0, B:0.0};

    LGraph2ParamNode.call( this);
}
LGraphOperation.prototype = Object.create(LGraph2ParamNode);
LGraphOperation.prototype.constructor = LGraphOperation;



LGraphOperation.prototype.infereTypes = function( output_slot, target_slot, node) {


    var out_types = node.getTypesFromOutputSlot(output_slot);
    if( Object.keys(out_types)[0] == "float")
        return;

    this.connectTemplateSlot();


    var input = this.inputs[target_slot];
    if (input.use_t && Object.keys(this.T_in_types).length === 0) {

        this.T_in_types["float"] = 1; // we hardcode the float as operation always accept float in one of the inputs
        for (var k in out_types)
            this.T_in_types[k] = out_types[k];
        for (var k in out_types)
            this.T_out_types[k] = out_types[k];
    }

}


LGraphOperation.prototype.onGetNullCode = function(slot, scope)
{
    if(slot == 0){
        var code = this.number_piece.getCode(
            {
                out_var:this.getInputVarName("A"),
                a:this.properties["A"].toFixed(3),
                scope:scope,
                order:this.order-1
            });
        return code;
    } else if(slot == 1){
        var code = this.number_piece.getCode(
            {
                out_var:this.getInputVarName("B"),
                a:this.properties["B"].toFixed(3),
                scope:scope,
                order:this.order-1
        });
        return code;
    }

}

LGraphOperation.prototype.onDrawBackground = function(ctx)
{
    this.inputs[0].label = "A";
    if(!this.isInputConnected(0))
        this.inputs[0].label += "="+this.properties["A"].toFixed(3);

    this.inputs[1].label = "B";
    if(!this.isInputConnected(1))
        this.inputs[1].label += "="+this.properties["B"].toFixed(3);
}



LiteGraph.extendClass(LGraphOperation,LGraph2ParamNode);

function LGraphAddOp()
{
    this._ctor(LGraphAddOp.title);

    this.code_name = "add";

    LGraphOperation.call( this);
}
LGraphAddOp.prototype = Object.create(LGraphOperation);
LGraphAddOp.prototype.constructor = LGraphAddOp;

LGraphAddOp.title = "Add";
LGraphAddOp.desc = "A plus B";



LiteGraph.extendClass(LGraphAddOp,LGraphOperation);
LiteGraph.registerShaderNodeType("math/"+LGraphAddOp.title, LGraphAddOp);

function LGraphClamp()
{
    this._ctor(LGraphClamp.title);

    this.code_name = "clamp";
    this.output_types = null;
    this.out_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_typesA = null;
    this.in_extra_infoA = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1}
    this.intput_typesB = null;
    this.in_extra_infoB = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_typesC = null;
    this.in_extra_infoC = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};


    this.properties = { min:0.0,
        max:1.5};

    this.number_piece = new PConstant("float");
    LGraph3ParamNode.call( this);
}

LGraphClamp.prototype = Object.create(LGraph3ParamNode); // we inherit from Entity
LGraphClamp.prototype.constructor = LGraphClamp;

LGraphClamp.title = "Clamp";
LGraphClamp.desc = "Keeps the value between a minimum and a maximum";



LGraphClamp.prototype.onGetNullCode = function(slot, scope)
{
    if(slot == 1){
        var code = this.number_piece.getCode({
            out_var:this.getInputVarName(slot),
            a:this.properties["min"].toFixed(3),
            scope:scope,
            order:this.order-1
        });
        return code;
    }
    else if(slot == 2){
        var code = this.number_piece.getCode({
            out_var:this.getInputVarName(slot),
            a:this.properties["max"].toFixed(3),
            scope:scope,
            order:this.order-1
        });
        return code;
    }

    // x is not connected
    return this.number_piece.getCode({
        out_var:this.getInputVarName(slot),
        a:"0.000",
        scope:scope,
        order:this.order-1
    });

}

LGraphClamp.prototype.onDrawBackground = function(ctx)
{
    //show the current value
    this.inputs[0].label = "x";

    this.inputs[1].label = "min";
    if(!this.isInputConnected(1))
        this.inputs[1].label += "="+this.properties["min"].toFixed(3);
    this.inputs[2].label = "max";
    if(!this.isInputConnected(2))
        this.inputs[2].label += "="+this.properties["max"].toFixed(3);

}

LGraphClamp.prototype.convertInputs = function(vars)
{
    // glsl accepts float limits with any value, otherwise the three need to have the same type
    if(this.getConnectedType(1) == "float" && this.getConnectedType(2) == "float")
        return vars;
    return this.matchInputTypes(vars);
}

LiteGraph.extendClass(LGraphClamp,LGraph3ParamNode);
LiteGraph.registerShaderNodeType("math/"+LGraphClamp.title, LGraphClamp);

function LGraphDivOp()
{
    this._ctor(LGraphDivOp.title);
    this.code_name = "div";
    LGraphOperation.call( this);
}


LGraphDivOp.title = "Div";
LGraphDivOp.desc = "A divided by B";


//LGraphMulDiv.prototype = Object.create(LGraphOperation); // we inherit from Entity
//LGraphMulDiv.prototype.constructor = LGraphMulDiv;
LiteGraph.extendClass(LGraphDivOp,LGraphOperation);
LiteGraph.registerShaderNodeType("math/"+LGraphDivOp.title, LGraphDivOp);

function LGraphDot()
{
    this._ctor(LGraphDot.title);
    this.code_name = "dot";
    this.output_types = {float:1};
    this.out_extra_info = {};
    LGraphOperation.call( this);


}


LGraphDot.title = "Dot";
LGraphDot.desc = "Dot product: how much two vectors look the same way";


// glsl needs both to have the same type
LGraphDot.prototype.convertInputs = ShaderNode.prototype.matchInputTypes;

LiteGraph.extendClass(LGraphDot,LGraphOperation);
LiteGraph.registerShaderNodeType("math/"+LGraphDot.title, LGraphDot);

//UVS
function LGraphFresnel()
{
    this.addShaderOutput("result","float", {float:1});
    this.addShaderInput("normal","vec3", {vec3:1,vec4:1});
    this.addShaderInput("exp","float", {float:1});

    this.shader_piece = new PFresnel(); // hardcoded for testing

}

LGraphFresnel.title = "Fresnel";
LGraphFresnel.desc = "How much the surface is seen from its side: 0 in front and 1 at the edges";


LGraphFresnel.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraphFresnel.prototype.processNodePath = function()
//{
//    var input1 = this.getInputNodePath(0);
//    var input2 = this.getInputNodePath(1);
//    this.mergePaths(input1,input2);
//    this.insertIntoPath(input1);
//    this.node_path[0] = input1;
//}


LGraphFresnel.prototype.processInputCode = function(scope)
{

    var code_normal = this.getInputCode(0) || EZShaderLib.EMPTY_CODE;
    var code_exp = this.getInputCode(1) || EZShaderLib.EMPTY_CODE;

    //(out_var, input, dx, dy, scope, out_type)

    var normal = code_normal.getOutputVar();
    if(normal && this.getConnectedType(0) == "vec4")
        normal += ".xyz";

    var output_code = this.codes[0] = this.shader_piece.getCode(
        {
            out_var:this.getVarName("fresnel"),
            normal:normal,
            exp:code_exp.getOutputVar(),
            scope:scope,
            order:this.order
        });

    if(code_normal != EZShaderLib.EMPTY_CODE)
        output_code.merge(code_normal);
    output_code.merge(code_exp);


}

//LGraphFresnel.prototype.onGetNullCode = function(slot, scope)
//{
//
//
//}

LiteGraph.registerShaderNodeType("math/"+LGraphFresnel.title, LGraphFresnel);

//Constant
function LGraphIf()
{
    this._ctor(LGraphIf.title);
    this.addShaderOutput("result","", null, {types_list: {float:1, vec3:1, vec4:1, vec2:1},  use_t:1});
    this.addShaderInput("A","float", {float:1}); // glsl can only compare floats
    this.addShaderInput("B","float", {float:1});
    this.addShaderInput("A>B","", null, {types_list: {float:1, vec3:1, vec4:1, vec2:1},  use_t:1});
    this.addShaderInput("A<B","", null, {types_list: {float:1, vec3:1, vec4:1, vec2:1},  use_t:1});
    this.addShaderInput("A==B","", null, {types_list: {float:1, vec3:1, vec4:1, vec2:1},  use_t:1});

    this.shader_piece = new PIf();
}

LGraphIf.title = "If";
LGraphIf.desc = "Chooses a value comparing A and B";


LGraphIf.prototype.onExecute = function()
{
    //this.processNodePath();
}

//LGraphIf.prototype.processNodePath = function()
//{
//    var input1 = this.getInputNodePath(0);
//    var input2 = this.getInputNodePath(1);
//    var input3 = this.getInputNodePath(2);
//    var input4 = this.getInputNodePath(3);
//    var input5 = this.getInputNodePath(4);
//
//    this.mergePaths(input1,input2);
//    this.mergePaths(input1,input3);
//    this.mergePaths(input1,input4);
//    this.mergePaths(input1,input5);
//    this.insertIntoPath(input1);
//
//
//    this.node_path[0] = input1;
//
//
//}

LGraphIf.prototype.processInputCode = function(scope)
{
    var A = this.getInputCode(0) || EZShaderLib.EMPTY_CODE;
    var B = this.getInputCode(1) || EZShaderLib.EMPTY_CODE;
    var gt = this.getInputCode(2) || EZShaderLib.EMPTY_CODE;
    var lt = this.getInputCode(3) || EZShaderLib.EMPTY_CODE;
    var eq = this.getInputCode(4) || EZShaderLib.EMPTY_CODE;


    // the code of every input is gathered in A, and nothing can be merged into the shared EMPTY_CODE
    if(A === EZShaderLib.EMPTY_CODE)
        A = new ShaderCode();

    A.merge(B);
    var gt_str = "", lt_str = "", eq_str = "";
    if(!EZShaderLib.target.has_branches){ // everything is written before
        A.merge(gt);
        A.merge(lt);
        A.merge(eq);
    } else {
        gt_str = A.partialMerge(gt);
        lt_str = A.partialMerge(lt);
        eq_str = A.partialMerge(eq);
    }



    var out_type = this.getOutputType();
    var zero = out_type+"(0.0)"; // for the results that are not connected
    var output_code = this.codes[0] = this.shader_piece.getCode(
        {
            out_var:this.getVarName("if"),
            out_type: out_type,
            a: A.getOutputVar() || "0.0",
            b: B.getOutputVar() || "0.0",
            gt_out: gt.getOutputVar() || zero,
            lt_out: lt.getOutputVar() || zero,
            eq_out: eq.getOutputVar() || zero,
            gt: gt_str[scope -1],
            lt: lt_str[scope -1],
            eq: eq_str[scope -1],
            scope:scope,
            order:this.order
        });

    output_code.merge(A);

}

LGraphIf.prototype.getOutputType = function()
{
    var obj = this.output_types ? this.output_types :  this.T_out_types;
    var string_type = LiteGraph.getOtputTypeFromMap(obj);
    return string_type;
}

// graphs saved before A and B were limited to floats still carry the vector types
LGraphIf.prototype.configure = function(info)
{
    LGraphNode.prototype.configure.call(this, info);
    this.inputs[0].types = {float:1};
    this.inputs[1].types = {float:1};
}

LiteGraph.registerShaderNodeType("math/"+LGraphIf.title , LGraphIf);

function LGraphMix()
{
    this._ctor(LGraphMix.title);

    this.code_name = "mix";
    this.output_types = null;
    this.out_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_typesA = null;
    this.in_extra_infoA = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1}
    this.intput_typesB = null;
    this.in_extra_infoB = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_typesC = {float:1};
    //this.in_extra_infoC = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};

    this.properties = { alpha:0.5};
    this.options = { alpha:{min:0, max:1, step:0.01}};
    this.number_piece = new PConstant("float");
    LGraph3ParamNode.call( this);
}

LGraphMix.prototype = Object.create(LGraph3ParamNode); // we inherit from Entity
LGraphMix.prototype.constructor = LGraphMix;

LGraphMix.title = "Mix";
LGraphMix.desc = "Goes from A to B with alpha, from 0 to 1";

LGraphMix.prototype.infereTypes = function( output_slot, target_slot, node) {
    var out_types = node.getTypesFromOutputSlot(output_slot);
    if( target_slot == 2 && Object.keys(out_types)[0] == "float")
        return;
    this.connectTemplateSlot();


    var input = this.inputs[target_slot];
    if (input.use_t && Object.keys(this.T_in_types).length === 0) {

        //this.T_in_types["float"] = 1; // we hardcode the float as operation always accept float in one of the inputs
        for (var k in out_types)
            this.T_in_types[k] = out_types[k];
        for (var k in out_types)
            this.T_out_types[k] = out_types[k];
    }
}

LGraphMix.prototype.onGetNullCode = function(slot, scope)
{
    if(slot == 2){
        var code = this.number_piece.getCode(
            { out_var:this.getVarName("float"),
            a:this.properties["alpha"].toFixed(3),
            scope:scope,
            order:this.order-1
        });
        return code; // need to check scope;
    }

}

LGraphMix.prototype.onDrawBackground = function(ctx)
{
    //show the current value
    this.inputs[2].label = "alpha";
    if(!this.isInputConnected(2))
        this.inputs[2].label += "="+this.properties["alpha"].toFixed(3);
}

LiteGraph.extendClass(LGraphMix,LGraph3ParamNode);
LiteGraph.registerShaderNodeType("math/"+LGraphMix.title, LGraphMix);

function LGraphMulOp()
{
    this._ctor(LGraphMulOp.title);
    this.code_name = "mul";
    LGraphOperation.call( this);
}


LGraphMulOp.title = "Mul";
LGraphMulOp.desc = "A multiplied by B";


//LGraphMulOp.prototype = Object.create(LGraphOperation); // we inherit from Entity
//LGraphMulOp.prototype.constructor = LGraphMulOp;
LiteGraph.extendClass(LGraphMulOp,LGraphOperation);
LiteGraph.registerShaderNodeType("math/"+LGraphMulOp.title, LGraphMulOp);

//UVS
function LGraphPanner()
{
    this.addShaderOutput("output","", {vec2:1});
    this.addShaderInput("coordinate","", {vec2:1});
    this.addShaderInput("time","", {float:1});
    this.properties = { SpeedX:1.0,
        SpeedY:1.0 };
    this.options =  this.options || {};
    this.options = {    SpeedX:{min:-1.0, max:1.0, step:0.001},
        SpeedY:{min:-1.0, max:1.0, step:0.001}
    };
    this.shader_piece = new PPanner(); // hardcoded for testing
    this.uvs_piece = PUVs;
}

LGraphPanner.title = "Panner";
LGraphPanner.desc = "Moves the texture coordinates with time";

LGraphPanner.prototype.uv_input = 0;


LGraphPanner.prototype.onExecute = function()
{
   // this.processNodePath();
}

//LGraphPanner.prototype.processNodePath = function()
//{
//    var input1 = this.getInputNodePath(0);
//    var input2 = this.getInputNodePath(1);
//    this.mergePaths(input1,input2);
//    this.insertIntoPath(input1);
//    this.node_path[0] = input1;
//}


LGraphPanner.prototype.processInputCode = function(scope)
{

    var code_input = this.getInputCode(0) || this.onGetNullCode(0, scope);
    var code_time = this.getInputCode(1) || EZShaderLib.EMPTY_CODE;

    //(out_var, input, dx, dy, scope, out_type)

    var output_code = this.codes[0] = this.shader_piece.getCode(
        { out_var:this.getVarName("panner"),
        input:code_input.getOutputVar(),
        time:code_time.getOutputVar(),
        dx:this.properties.SpeedX.toFixed(3),
        dy:this.properties.SpeedY.toFixed(3),
        scope:scope,
        out_type:"vec2",
        order:this.order
        });

    if(code_time != EZShaderLib.EMPTY_CODE)
        output_code.merge(code_time);
    output_code.merge(code_input);


}

LGraphPanner.prototype.onGetNullCode = function(slot, scope)
{
    if(slot == 0){
        var code = this.uvs_piece.getCode({order:this.order-1});
        return code;
    }

}

LiteGraph.registerShaderNodeType("math/"+LGraphPanner.title, LGraphPanner);

function LGraphPow()
{
    this._ctor(LGraphPow.title);
    this.code_name = "pow";
    LGraphOperation.call( this);
    this.inputs[0].label = "Value";
    this.inputs[1].label = "Exp";
}


LGraphPow.title = "Pow";
LGraphPow.desc = "A raised to the power of B";


LGraphPow.prototype.onDrawBackground = function(ctx)
{
    this.inputs[0].label = "Value";
    this.inputs[1].label = "Exp";
    if(!this.isInputConnected(0))
        this.inputs[0].label += "="+this.properties["A"].toFixed(3);
    if(!this.isInputConnected(1))
        this.inputs[1].label += "="+this.properties["B"].toFixed(3);
}

//LGraphMulOp.prototype = Object.create(LGraphOperation); // we inherit from Entity
//LGraphMulOp.prototype.constructor = LGraphMulOp;
// glsl needs both to have the same type
LGraphPow.prototype.convertInputs = ShaderNode.prototype.matchInputTypes;

LiteGraph.extendClass(LGraphPow,LGraphOperation);
LiteGraph.registerShaderNodeType("math/"+LGraphPow.title, LGraphPow);

//UVS
function LGraphReflect()
{
    this.addShaderOutput("reflect vector","vec3", {vec3:1});
    this.addShaderInput("normal","vec3", {vec3:1});
    this.addShaderInput("vector","vec3", {vec3:1});

    this.shader_piece = EZShaderLib.CodeLib["reflect"]; // hardcoded for testing
}

LGraphReflect.title = "Reflect";
LGraphReflect.desc = "Reflects a vector on a surface with a normal";


LGraphReflect.prototype.onExecute = function()
{
    //this.processInputCode();
}


LGraphReflect.prototype.processInputCode = function(scope)
{

    var code_normal = this.getInputCode(0); // normal
    var code_incident = this.getInputCode(1); // inident vector

    // (output, incident, normal)
    if(code_incident && code_normal){
        var output_code = this.codes[0] = this.shader_piece.getCode(
            { out_var: this.getVarName("reflect"),
                a: code_incident.getOutputVar(),
                b: code_normal.getOutputVar(),
                scope: scope,
                out_type: "vec3",
                order: this.order
            });

        output_code.merge(code_normal);
        output_code.merge(code_incident);
    } else {
        this.codes[0] = EZShaderLib.EMPTY_CODE;
    }

}

LiteGraph.registerShaderNodeType("math/"+LGraphReflect.title, LGraphReflect);

function LGraphSmooth()
{
    this._ctor(LGraphSmooth.title);

    this.code_name = "smoothstep";
    this.output_types = null;
    this.out_extra_info = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_typesA = null;
    this.in_extra_infoA = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1}
    this.intput_typesB = null;
    this.in_extra_infoB = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};
    this.intput_typesC = null;
    this.in_extra_infoC = {types_list: {float:1, vec3:1, vec4:1, vec2:1},   use_t:1};


    this.properties = { lower:0.0,
                        upper:1.5};

    this.number_piece = new PConstant("float");
    LGraph3ParamNode.call( this);
}

LGraphSmooth.prototype = Object.create(LGraph3ParamNode); // we inherit from Entity
LGraphSmooth.prototype.constructor = LGraphSmooth;

LGraphSmooth.title = "SmoothStep";
LGraphSmooth.desc = "From 0 to 1 between two limits, with soft ends";

LGraphSmooth.prototype.infereTypes = function( output_slot, target_slot, node) {
    var out_types = node.getTypesFromOutputSlot(output_slot);
    if( (target_slot == 0 || target_slot == 1) && Object.keys(out_types)[0] == "float")
        return;
    this.connectTemplateSlot();


    var input = this.inputs[target_slot];
    if (input.use_t && Object.keys(this.T_in_types).length === 0) {

        this.T_in_types["float"] = 1; // we hardcode the float as operation always accept float in one of the inputs
        for (var k in out_types)
            this.T_in_types[k] = out_types[k];
        for (var k in out_types)
            this.T_out_types[k] = out_types[k];
    }
}

LGraphSmooth.prototype.onGetNullCode = function(slot, scope)
{
    if(slot == 0){
        var code = this.number_piece.getCode({
                out_var:this.getInputVarName(slot),
            a:this.properties["lower"].toFixed(3),
            scope:scope,
            order:this.order-1
        });
        return code;
    }
    else if(slot == 1){
        var code = this.number_piece.getCode({
            out_var:this.getInputVarName(slot),
            a:this.properties["upper"].toFixed(3),
            scope:scope,
            order:this.order-1
        });
        return code;
    }

    // the value is not connected
    return this.number_piece.getCode({
        out_var:this.getInputVarName(slot),
        a:"0.000",
        scope:scope,
        order:this.order-1
    });

}

LGraphSmooth.prototype.onDrawBackground = function(ctx)
{
    //show the current value
    this.inputs[0].label = "lower";
    if(!this.isInputConnected(0))
        this.inputs[0].label += "="+this.properties["lower"].toFixed(3);
    this.inputs[1].label = "upper";
    if(!this.isInputConnected(1))
        this.inputs[1].label += "="+this.properties["upper"].toFixed(3);
}

LGraphSmooth.prototype.convertInputs = function(vars)
{
    // glsl accepts two float edges with any value, otherwise the three need to have the same type
    if(this.getConnectedType(0) == "float" && this.getConnectedType(1) == "float")
        return vars;
    return this.matchInputTypes(vars);
}

LiteGraph.extendClass(LGraphSmooth,LGraph3ParamNode);
LiteGraph.registerShaderNodeType("math/"+LGraphSmooth.title, LGraphSmooth);

function LGraphSubOp()
{
    this._ctor(LGraphSubOp.title);

    this.code_name = "sub";

    LGraphOperation.call( this);
}
LGraphSubOp.prototype = Object.create(LGraphOperation);
LGraphSubOp.prototype.constructor = LGraphSubOp;

LGraphSubOp.title = "Sub";
LGraphSubOp.desc = "A minus B";



LiteGraph.extendClass(LGraphSubOp,LGraphOperation);
LiteGraph.registerShaderNodeType("math/"+LGraphSubOp.title, LGraphSubOp);

// The nodes that only call a function with the same name in every target
(function(){

var any_type = {types_list: {float:1, vec3:1, vec4:1, vec2:1}, use_t:1};

function register(node, parent, title, desc)
{
    node.title = title;
    node.desc = desc;
    LiteGraph.extendClass(node, parent);
    LiteGraph.registerShaderNodeType("math/"+title, node);
}

// gives_float: the result is a number, also with vectors
function add1ParamNode(title, code_name, desc, gives_float)
{
    function LGraphFunction1()
    {
        this._ctor(title);
        this.code_name = code_name;
        this.output_types = gives_float ? {float:1} : null;
        this.out_extra_info = gives_float ? {} : any_type;
        this.intput_types = null;
        this.in_extra_info = any_type;
        LGraph1ParamNode.call(this);
    }
    register(LGraphFunction1, LGraph1ParamNode, title, desc);
}

function add2ParamNode(title, code_name, desc, labels, B, gives_float)
{
    function LGraphFunction2()
    {
        this._ctor(title);
        this.code_name = code_name;
        if(gives_float){
            this.output_types = {float:1};
            this.out_extra_info = {};
        }
        LGraphOperation.call(this);
        this.properties.B = B;
    }
    // glsl needs both to have the same type
    LGraphFunction2.prototype.convertInputs = ShaderNode.prototype.matchInputTypes;
    LGraphFunction2.prototype.onDrawBackground = function()
    {
        for(var i = 0; i < 2; ++i)
            this.inputs[i].label = labels[i] + (this.isInputConnected(i) ? "" : "="+this.properties[i ? "B" : "A"].toFixed(3));
    };
    register(LGraphFunction2, LGraphOperation, title, desc);
}

add1ParamNode("Floor", "floor", "Without its decimals, rounded down");
add1ParamNode("Ceil", "ceil", "Without its decimals, rounded up");
add1ParamNode("Sign", "sign", "-1 if it is negative, 1 if it is positive, and 0 if it is 0");
add1ParamNode("Sqrt", "sqrt", "Square root. Negative numbers do not have one");
add1ParamNode("Log", "log", "Natural logarithm: the exponent of 2.718 that gives the value. Only for numbers over 0");
add1ParamNode("Tan", "tan", "Tangent of an angle in radians");
add1ParamNode("FWidth", "fwidth", "How much it changes from one pixel to the next one. To make lines of the same width at any distance");
add1ParamNode("Length", "length", "Length of a vector", true);
add2ParamNode("Distance", "distance", "Distance between two points", ["A", "B"], 0, true);
add2ParamNode("Max", "max", "The bigger one", ["A", "B"], 0);
add2ParamNode("Min", "min", "The smaller one", ["A", "B"], 1);
add2ParamNode("Mod", "mod", "What is left of A after dividing it by B", ["A", "B"], 1);
add2ParamNode("Step", "step", "0 if the value is less than the edge, 1 if not", ["edge", "value"], 0);

})();

// Small calculations that many graphs need, with one input
(function(){

var any_type = {types_list: {float:1, vec3:1, vec4:1, vec2:1}, use_t:1};
var number = PFormula.number;

/**
 * @param {String} type category and title of the node
 * @param {String} desc
 * @param {Object} properties
 * @param {Object} options of the properties
 * @param {Object} accepts null if it accepts a float or a vector, and gives the same. {float:1} if it is only for numbers
 * @param {Object} gives if the type of the result is not the one of the input
 * @param {Function} write see PFormula. After the writer it gets the input, the type of the result and the properties
 */
function addFormulaNode(type, desc, properties, options, accepts, write, gives)
{
    var title = type.split("/")[1];
    function LGraphFormula()
    {
        this._ctor(title);
        this.properties = Object.assign({}, properties);
        this.options = LiteGraph.cloneObject(options);
        this.output_types = gives || accepts;
        this.out_extra_info = accepts ? {} : any_type;
        this.intput_types = accepts;
        this.in_extra_info = accepts ? {} : any_type;
        LGraph1ParamNode.call(this);
        this.shader_piece = new PFormula(title.toLowerCase(), write);
    }
    LGraphFormula.title = title;
    LGraphFormula.desc = desc;
    LGraphFormula.prototype.processInputCode = function(scope)
    {
        this.codes = []; // without its input the node has no code
        var input = this.getInputCode(0);
        if(!input)
            return;
        this.codes[0] = this.shader_piece.getCode({
            out_var:this.getVarName(title.toLowerCase()),
            args:[input.getOutputVar(), this.getOutputType(), this.properties],
            scope:scope,
            order:this.order
        });
        this.codes[0].merge(input);
    };
    LiteGraph.extendClass(LGraphFormula, LGraph1ParamNode);
    LiteGraph.registerShaderNodeType(type, LGraphFormula);
}

addFormulaNode("math/OneMinus", "1 - A, to turn around a value from 0 to 1", {}, {}, null, function(w, a, type){
    return [type, w.target.operation("-", "1.0", a)];
});

// round() is not in WebGL 1, and what it does with the halves depends on the computer
addFormulaNode("math/Round", "The nearest integer. The halves go up", {}, {}, null, function(w, a, type){
    return [type, w.target.call("floor", [w.op(type, "+", a, "0.5")], type)];
});

addFormulaNode("math/Remap", "Changes the range of a value: from_min becomes to_min, and from_max becomes to_max",
    {from_min:0.0, from_max:1.0, to_min:0.0, to_max:1.0, limit:false},
    {from_min:{step:0.01}, from_max:{step:0.01}, to_min:{step:0.01}, to_max:{step:0.01}}, null, function(w, a, type, p){
    var size = p.from_max - p.from_min;
    var scaled = w.op(type, "*", w.op(type, "-", a, number(p.from_min)), number(size ? (p.to_max - p.to_min) / size : 0));
    if(!p.limit)
        return [type, w.target.operation("+", scaled, number(p.to_min))];
    var limits = [Number(p.to_min), Number(p.to_max)].sort(function(x, y){ return x - y; });
    return [type, w.target.call("clamp", [w.op(type, "+", scaled, number(p.to_min))].concat(limits.map(number)), type)];
});

addFormulaNode("math/PingPong", "Goes from 0 to `length` and back, again and again. With Time it is an animation without jumps",
    {length:1.0}, {length:{step:0.1}}, {float:1}, function(w, a, type, p){
    var length = Math.max(0.001, Number(p.length) || 0);
    var turn = w.op("float", "-", w.call("float", "mod", [a, number(length * 2)]), number(length));
    return ["float", w.target.operation("-", number(length), w.call("float", "abs", [turn]))];
});

// https://www.shadertoy.com/view/4djSRW
addFormulaNode("math/Random", "A random number from 0 to 1 for each number, like the one of InstanceID. Another seed gives other numbers",
    {seed:0}, {seed:{step:1}}, {float:1}, function(w, a, type, p){
    var x = w.call("float", "fract", [w.op("float", "*", w.op("float", "+", a, number(p.seed * 17.37 + 1)), "0.1031")]);
    x = w.op("float", "*", x, w.op("float", "+", x, "33.33"));
    return ["float", w.target.call("fract", [w.op("float", "*", x, w.op("float", "+", x, x))], "float")];
});

addFormulaNode("procedural/Lines", "1 where the value is an integer and 0 in the rest: thin lines with the same width, in pixels, at any distance",
    {width:1.5}, {width:{step:0.1}}, {float:1}, function(w, a, type, p, is_vertex){
    if(is_vertex) // it has no pixels
        return ["float", "0.0"];
    var turn = w.op("float", "-", w.call("float", "fract", [w.op("float", "-", a, "0.5")]), "0.5");
    var size = w.call("float", "max", [w.call("float", "fwidth", [a]), "0.00001"]);
    var distance = w.op("float", "/", w.call("float", "abs", [turn]), size);
    return ["float", w.target.call("clamp", [w.op("float", "-", number(p.width / 2 + 0.5), distance), "0.0", "1.0"], "float")];
});

addFormulaNode("math/ColorOverflow", "What a channel has over its limit goes to the other two, so the colors that are too bright become white, like something very hot",
    {limit_red:1.0, limit_green:1.0, limit_blue:1.0}, {limit_red:{step:0.01}, limit_green:{step:0.01}, limit_blue:{step:0.01}}, {vec3:1, vec4:1}, function(w, a, type, p){
    var getExtra = function(value, limit){ return w.call("float", "max", [w.op("float", "-", value, number(limit)), "0.0"]); };
    var extra = getExtra(a + ".x", p.limit_red);
    var green = w.op("float", "+", a + ".y", extra);
    var blue = w.op("float", "+", a + ".z", extra);
    extra = getExtra(green, p.limit_green);
    var red = w.op("float", "+", a + ".x", extra);
    blue = w.op("float", "+", blue, extra);
    extra = getExtra(blue, p.limit_blue);
    return ["vec3", "vec3(" + w.op("float", "+", red, extra) + "," + w.op("float", "+", green, extra) + "," + blue + ")"];
}, {vec3:1});

})();

registerFormulaNode("math/Cross", {
    desc: "A vector that is perpendicular to the other two",
    inputs: [{name:"A", type:"vec3"}, {name:"B", type:"vec3"}],
    output: {name:"result", type:"vec3"},
    write: function(w, a, b){ return ["vec3", w.target.call("cross", [a, b], "vec3")]; }
});

registerFormulaNode("math/Atan2", {
    desc: "Angle of the direction x, y, in radians: from -3.1416 to 3.1416. It is 0 to the right and grows counterclockwise",
    inputs: [{name:"y", type:"float", property:"y"}, {name:"x", type:"float", property:"x"}],
    output: {name:"angle", type:"float"},
    properties: {y:0.0, x:1.0},
    options: {y:{step:0.01}, x:{step:0.01}},
    write: function(w, y, x){ return ["float", w.target.call("atan", [y, x], "float")]; }
});

// How much each normal tilts the surface is added, so none of them hides the other, and a flat one changes nothing
registerFormulaNode("math/NormalBlend", {
    desc: "Joins two normals, like the ones of two normal maps: the details of both are kept. For the normal of Output",
    inputs: [{name:"A", type:"vec3", piece:PPixelNormalWS}, {name:"B", type:"vec3", piece:PPixelNormalWS}, {name:"surface", type:"vec3", piece:PPixelNormalWS}],
    output: {name:"normal", type:"vec3"},
    write: function(w, a, b, surface){
        var getTilt = function(normal){ // the limit is for the ones that look to the other side
            var front = w.set("float", w.target.call("dot", [normal, surface], "vec3"));
            return w.op("vec3", "/", normal, w.call("float", "max", [front, "0.05"]));
        };
        var sum = w.op("vec3", "-", w.op("vec3", "+", getTilt(a), getTilt(b)), surface);
        return ["vec3", w.target.call("normalize", [sum], "vec3")];
    }
});

// Colors in some positions, mixed between them
function LGraphGradient()
{
    this.addShaderOutput("color","vec4", {vec4:1});
    this.addShaderOutput("value","float", {float:1});
    this.addShaderInput("position","float", {float:1});
    this.properties = { stops:2 };
    this.options = { stops:{min:2, max:LGraphGradient.MAX_STOPS, step:1, callback:"updateStops", reloadonchange:1} };
    for(var i = 1; i <= LGraphGradient.MAX_STOPS; ++i){
        this.properties["color_"+i] = i == 1 ? "#000000" : "#ffffff";
        this.properties["position_"+i] = i == 1 ? 0 : 1;
        this.options["color_"+i] = {is_color:true};
        this.options["position_"+i] = {step:0.01};
    }
    this.updateStops();

    // values are the ones of each stop, as they are written in the code
    this.shader_piece = new PFormula("gradient", function(w, position, type, stops, values){
        var result = values[0];
        for(var i = 1; i < stops.length; ++i){
            var size = Math.max(0.0001, stops[i].position - stops[i - 1].position);
            var amount = w.op("float", "/", w.op("float", "-", position, PFormula.number(stops[i - 1].position)), PFormula.number(size));
            var params = [result, values[i], w.call("float", "clamp", [amount, "0.0", "1.0"])];
            if(i == stops.length - 1)
                return [type, w.target.call("mix", params, type)];
            result = w.call(type, "mix", params);
        }
    });
}

LGraphGradient.MAX_STOPS = 6;
LGraphGradient.title = "Gradient";
LGraphGradient.desc = "A color for each position. `value` is how bright it is, as a number from 0 to 1";

LGraphGradient.prototype.getCount = function()
{
    return Math.min(LGraphGradient.MAX_STOPS, Math.max(2, Math.round(this.properties.stops) || 2));
}

// only the ones that are used are shown
LGraphGradient.prototype.updateStops = function()
{
    for(var i = 1; i <= LGraphGradient.MAX_STOPS; ++i)
        this.options["color_"+i].hidden = this.options["position_"+i].hidden = i > this.getCount();
}

LGraphGradient.prototype.onConfigure = function()
{
    ShaderNode.prototype.onConfigure.call(this);
    this.updateStops();
}

LGraphGradient.prototype.getStops = function()
{
    var stops = [];
    for(var i = 1; i <= this.getCount(); ++i)
        stops.push({color: LiteGraph.hexToColor(this.properties["color_"+i], true).map(Number), position: Number(this.properties["position_"+i]) || 0});
    return stops.sort(function(a, b){ return a.position - b.position; });
}

LGraphGradient.prototype.processInputCode = function(scope)
{
    this.codes = []; // without its input the node has no code
    var input = this.getInputCode(0);
    if(!input)
        return;
    var that = this;
    var stops = this.getStops();
    var getCode = function(name, type, values){
        var code = that.shader_piece.getCode({
            out_var:that.getVarName(name),
            args:[input.getOutputVar(), type, stops, values],
            scope:scope,
            order:that.order
        });
        code.merge(input);
        return code;
    };
    this.codes[0] = getCode("gradient", "vec4", stops.map(function(stop){ return EZShaderLib.target.color(stop.color); }));
    // it is a number and not a color, so the target does not convert it
    this.codes[1] = getCode("gradient_value", "float", stops.map(function(stop){
        return PFormula.number(0.2126 * stop.color[0] + 0.7152 * stop.color[1] + 0.0722 * stop.color[2]);
    }));
}

LGraphGradient.prototype.onDrawBackground = function(ctx)
{
    if(this.flags.collapsed)
        return;
    var y = this.size[1] - (this.preview_height || 0) - 12, width = this.size[0] - 20;
    var gradient = ctx.createLinearGradient(10, 0, 10 + width, 0);
    var stops = this.getStops();
    var first = Math.min(0, stops[0].position);
    var last = Math.max(1, stops[stops.length - 1].position);
    stops.forEach(function(stop){
        gradient.addColorStop((stop.position - first) / (last - first), "rgb(" + stop.color.slice(0, 3).map(function(value){ return Math.round(value * 255); }).join(",") + ")");
    });
    ctx.fillStyle = gradient;
    ctx.fillRect(10, y, width, 8);
}

LGraphGradient.prototype.computeSize = function()
{
    var size = LGraphNode.prototype.computeSize.apply(this, arguments);
    size[1] += 14 + (this.preview_height || 0); // for the image of the colors, and the preview
    return size;
}

LiteGraph.registerShaderNodeType("procedural/"+LGraphGradient.title, LGraphGradient);

// The coordinates of the patterns, the ones of the mesh if there is nothing connected
function getPatternInputs(node, scope)
{
    var coordinate = node.getInputCode(0) || PUVs.getCode({order:node.order-1, scope:scope});
    var time = node.getInputCode(1); // it does not move without it
    return {
        coordinate: coordinate.getOutputVar(),
        time: time ? time.getOutputVar() : "0.0",
        type: node.getInputCode(0) ? node.getConnectedType(0) : "vec2",
        mergeIn: function(code){
            code.merge(coordinate);
            if(time)
                code.merge(time);
        }
    };
}

// With a vec3, like a position, they are solid: they do not need texture coordinates
var pattern_coordinates = {vec2:1, vec3:1};

// graphs saved before only accepted a vec2
function updatePatternInput()
{
    ShaderNode.prototype.onConfigure.call(this);
    this.inputs[0].types = pattern_coordinates;
}

function LGraphNoise()
{
    this.addShaderOutput("result","float", {float:1});
    this.addShaderInput("coordinate","vec2", pattern_coordinates);
    this.addShaderInput("time","float", {float:1});
    this.properties = { Scale:5.0,
                        Octaves:3 };
    this.options = {    Scale:{step:0.1},
                        Octaves:{min:1, max:6, step:1}
    };
    this.shader_piece = new PProcedural("noise", "noise", "fractalNoise");
}

LGraphNoise.title = "Noise";
LGraphNoise.desc = "Smooth random pattern, from 0 to 1. Time changes its shape";

LGraphNoise.prototype.uv_input = 0;
LGraphNoise.prototype.onConfigure = updatePatternInput;

LGraphNoise.prototype.processInputCode = function(scope)
{
    var inputs = getPatternInputs(this, scope);
    var octaves = Math.min(6, Math.max(1, Math.round(this.properties.Octaves)));
    var code = this.codes[0] = this.shader_piece.getCode({
        out_var:this.getVarName("noise"),
        args:[inputs.coordinate, Number(this.properties.Scale).toFixed(3), octaves.toFixed(1), inputs.time, inputs.type],
        scope:scope,
        order:this.order
    });
    inputs.mergeIn(code);
}

LiteGraph.registerShaderNodeType("procedural/"+LGraphNoise.title, LGraphNoise);

function LGraphVoronoi()
{
    this.addShaderOutput("distance","float", {float:1});
    this.addShaderOutput("edge","float", {float:1});
    this.addShaderOutput("cell","float", {float:1});
    this.addShaderInput("coordinate","vec2", pattern_coordinates);
    this.addShaderInput("time","float", {float:1});
    this.properties = { Scale:5.0,
                        Jitter:1.0 };
    this.options = {    Scale:{step:0.1},
                        Jitter:{min:0, max:1, step:0.01}
    };
    this.shader_piece = new PProcedural("voronoi", "voronoi", "voronoi");
    this.solid_piece = new PProcedural("voronoi3", "voronoi", "voronoi3");
}

LGraphVoronoi.title = "Voronoi";
LGraphVoronoi.desc = "Cells: distance to their point, distance to their edge, and a random number for each one. Time moves them";

LGraphVoronoi.prototype.uv_input = 0;
LGraphVoronoi.prototype.onConfigure = updatePatternInput;

LGraphVoronoi.prototype.processInputCode = function(scope)
{
    var inputs = getPatternInputs(this, scope);
    var code = (inputs.type == "vec3" ? this.solid_piece : this.shader_piece).getCode({
        out_var:this.getVarName("voronoi"),
        args:[inputs.coordinate, Number(this.properties.Scale).toFixed(3), inputs.time, Number(this.properties.Jitter).toFixed(3), inputs.type],
        scope:scope,
        order:this.order
    });
    inputs.mergeIn(code);
    this.codes = ["x", "y", "z"].map(function(channel){
        var output = code.clone();
        output.output_var = code.getOutputVar()+"."+channel;
        return output;
    });
}

LiteGraph.registerShaderNodeType("procedural/"+LGraphVoronoi.title, LGraphVoronoi);

function LGraphHeightToNormal()
{
    this.addShaderOutput("normal","vec3", {vec3:1});
    this.addShaderInput("height","float", {float:1});
    this.properties = { Strength:0.1 };
    this.options = { Strength:{step:0.01} };
    this.shader_piece = new PProcedural("height_to_normal", "heightToNormal", null, {v_pos:1, v_normal:1});
}

LGraphHeightToNormal.title = "HeightToNormal";
LGraphHeightToNormal.desc = "Normal of a surface with a height, for the normal of Output. Strength is how tall it is";

LGraphHeightToNormal.prototype.processInputCode = function(scope)
{
    this.codes = []; // without a height there is nothing to change
    var height = this.getInputCode(0);
    if(!height)
        return;
    var next = ["dFdx", "dFdy"].map(function(derivative){
        if(scope == CodePiece.VERTEX)
            return null;
        return PProcedural.addNextPixel(height, derivative);
    });
    var code = this.codes[0] = this.shader_piece.getCode({
        out_var:this.getVarName("bump"),
        args:[height.getOutputVar(), next[0], next[1], Number(this.properties.Strength).toFixed(4)],
        scope:scope,
        order:this.order
    });
    code.merge(height);
}

LiteGraph.registerShaderNodeType("procedural/"+LGraphHeightToNormal.title, LGraphHeightToNormal);

// The inputs of Output accept several types, but what a material gives has always the same one. It adds no lines to the code.
function LGraphConvert()
{
    this.addShaderInput("value","", {float:1, vec2:1, vec3:1, vec4:1});
    this.addShaderOutput("value","vec3", {vec3:1});
    this.properties = { type:"vec3" };
    this.options = { type:{hidden:1} };
}

LGraphConvert.title = "Convert";
LGraphConvert.desc = "To the type of an input of Output";
LGraphConvert.skip_list = true;

LGraphConvert.prototype.processInputCode = function()
{
    var code = this.getInputCode(0);
    if(!code){
        this.codes[0] = EZShaderLib.EMPTY_CODE;
        return;
    }
    this.codes[0] = code.clone();
    this.codes[0].output_var = EZShaderLib.convertType(code.getOutputVar(), this.getConnectedType(0), this.properties.type);
};

LiteGraph.registerShaderNodeType("materials/"+LGraphConvert.title, LGraphConvert);

// The normal before Output changes it. PixelNormalWS would be calculated only once, so after this it would never have the new one.
function LGraphMeshNormal()
{
    this.addShaderOutput("normal","vec3", {vec3:1});
}

LGraphMeshNormal.title = "MeshNormal";
LGraphMeshNormal.desc = "For the materials without a normal";
LGraphMeshNormal.skip_list = true;

LGraphMeshNormal.prototype.processInputCode = function()
{
    this.codes[0] = new ShaderCode(null, null, "normal");
};

LiteGraph.registerShaderNodeType("materials/"+LGraphMeshNormal.title, LGraphMeshNormal);

// These two are only in the temporary graphs of material_expansion.js

// The channels of a material, calculated in a function. What is connected to its inputs, except UVs, is the code of the function.
function LGraphMaterialCall()
{
    this.addShaderInput("UVs","vec2", {vec2:1});
    this.properties = { name:"", channels:[] }; // channels: [{name, type}], each one has an input and an output
}

LGraphMaterialCall.title = "MaterialCall";
LGraphMaterialCall.desc = "The function of a material";
LGraphMaterialCall.skip_list = true;

LGraphMaterialCall.prototype.getChannelInput = function(output)
{
    return output + 1;
};

LGraphMaterialCall.prototype.processInputCode = function(scope)
{
    var that = this;
    var uvs = this.getInputCode(0);
    this.codes = this.properties.channels.map(function(channel, i){
        var slot = that.getChannelInput(i);
        var code = that.getInputCode(slot);
        return code ? ShaderCode.createCall({
            name: that.properties.name,
            channel: channel.name,
            type: channel.type,
            code: code,
            value: EZShaderLib.convertType(code.getOutputVar(), that.getConnectedType(slot), channel.type),
            uvs: uvs,
            scope: scope,
            order: that.order
        }) : EZShaderLib.EMPTY_CODE;
    });
};

LiteGraph.registerShaderNodeType("materials/"+LGraphMaterialCall.title, LGraphMaterialCall);

// The parameter of the function with the texture coordinates
function LGraphMaterialUVs()
{
    this.addShaderOutput("UVs","vec2", {vec2:1});
}

LGraphMaterialUVs.title = "MaterialUVs";
LGraphMaterialUVs.desc = "The texture coordinates that a material gets";
LGraphMaterialUVs.skip_list = true;

LGraphMaterialUVs.prototype.processInputCode = function()
{
    this.codes[0] = new ShaderCode(null, null, CodePiece.UVS);
};

LiteGraph.registerShaderNodeType("materials/"+LGraphMaterialUVs.title, LGraphMaterialUVs);

/**
 * Another graph, used as a node. Its copy is in graph.materials, see material_expansion.js. Its global nodes are properties here.
 */
function LGraphMaterial()
{
    this.addShaderInput("UVs","vec2", {vec2:1});
    this.addShaderOutput("material","Material", {Material:1}); // everything that it has, for Output and MaterialMix
    this.properties = { material:"", images:{} };
    this.options = { material:{is_graph:1}, images:{hidden:1} };
    this.parameters = [];
}

LGraphMaterial.title = "Material";
LGraphMaterial.desc = "Another graph, with its globals as properties. Choose which one in its properties";

LGraphMaterial.prototype.uv_input = 0;

// What the page does for the nodes:
//   pickImage(kind, image)   asks for an image, "texture" or "cubemap", and writes its name and its texture_url
//   chooseGraph(node)        asks for another graph, and calls graph.addMaterial and node.setMaterial
//   update(node)             reads the material again, and calls graph.updateMaterial
//   turnIntoNodes(node)
LGraphMaterial.actions = {
    pickImage: function(kind, image){},
    chooseGraph: null,
    update: null,
    turnIntoNodes: function(node){ node.graph.turnIntoNodes(node); }
};

LGraphMaterial.prototype.onConfigure = function()
{
    ShaderNode.prototype.onConfigure.call(this);
    this.readMaterial();
};

LGraphMaterial.prototype.onAdded = function()
{
    this.readMaterial(); // a clone
};

// Changes the graph. The links of the outputs that both have are kept, and the title if a person wrote it
LGraphMaterial.prototype.setMaterial = function(name)
{
    var previous = this.properties.material;
    if(name != previous){
        this.removeParameters(this.parameters);
        this.parameters = [];
        this.properties.images = {};
    }
    this.properties.material = name;
    if(this.title == LGraphMaterial.title || this.title == previous)
        this.title = name;
    this.readMaterial();
    if(name != previous)
        this.size = this.computeSize();
};

LGraphMaterial.prototype.removeParameters = function(parameters)
{
    parameters.forEach(function(parameter){
        delete this.properties[parameter.key];
        delete this.options[parameter.key];
    }, this);
};

// Takes the outputs and the properties of its material
LGraphMaterial.prototype.readMaterial = function()
{
    this.options.material = {is_graph:1}; // it was hidden in the first version
    var material = this.graph && this.graph.getMaterial(this.properties.material);
    if(!material)
        return;
    var that = this;
    var description = ShaderGraph.describeMaterial(material.graph);

    for(var i = this.outputs.length - 1; i > 0; --i)
        if(!description.channels[this.outputs[i].name])
            this.removeOutput(i);
    Object.keys(description.channels).forEach(function(name){
        var type = description.channels[name].type;
        var types = {};
        types[type] = 1;
        var output = that.outputs[that.findOutputSlot(name)];
        if(!output)
            that.addShaderOutput(name, type, types);
        else if(output.type != type)
            Object.assign(output, {type: type, types: types});
    });

    this.removeParameters(this.parameters.filter(function(parameter){ // of the previous version
        return !description.parameters.some(function(other){ return other.key == parameter.key; });
    }));
    this.parameters = description.parameters;
    var images = this.properties.images = this.properties.images || {};
    this.parameters.forEach(function(parameter){
        var key = parameter.key;
        if(parameter.image){
            images[key] = images[key] || Object.assign({}, parameter.value);
            that.properties[key] = function(){ LGraphMaterial.actions.pickImage(parameter.image, images[key]); };
        } else if(typeof that.properties[key] != typeof parameter.value){
            that.properties[key] = parameter.value;
        }
        that.options[key] = Object.assign({}, parameter.options);
    });
    var size = this.computeSize();
    this.size = [Math.max(this.size[0], size[0]), Math.max(this.size[1], size[1])];
};

// The ones that are uniforms can change without writing the shader again
LGraphMaterial.prototype.isLiveProperty = function(name)
{
    return this.parameters.some(function(parameter){ return parameter.key == name && !parameter.image; });
};

LGraphMaterial.prototype.getChannels = function()
{
    var material = this.graph && this.graph.getMaterial(this.properties.material);
    var channels = material ? ShaderGraph.describeMaterial(material.graph).channels : {};
    var result = {};
    for(var name in channels)
        result[name] = {type: channels[name].type, actual: channels[name].type};
    return result;
};

LGraphMaterial.prototype.getExtraMenuOptions = function()
{
    var that = this;
    var actions = LGraphMaterial.actions;
    var is_empty = !this.properties.material;
    return [
        {content:"Choose graph", disabled:!actions.chooseGraph, callback:function(){ actions.chooseGraph(that); }},
        {content:"Update", disabled:is_empty || !actions.update, callback:function(){ actions.update(that); }},
        {content:"Turn into nodes", disabled:is_empty, callback:function(){ actions.turnIntoNodes(that); }}
    ];
};

LGraphMaterial.prototype.onDblClick = function()
{
    if(LGraphMaterial.actions.chooseGraph)
        LGraphMaterial.actions.chooseGraph(this);
};

LiteGraph.registerShaderNodeType("materials/"+LGraphMaterial.title, LGraphMaterial);
window.LGraphMaterial = LGraphMaterial;

// From one material to another. It has no code: it is a Mix for each channel, see material_expansion.js
function LGraphMaterialMix()
{
    this.addShaderOutput("material","Material", {Material:1});
    this.addShaderInput("A","Material", {Material:1});
    this.addShaderInput("B","Material", {Material:1});
    this.addShaderInput("alpha","float", {float:1});
    this.properties = { alpha:0.5 };
    this.options = { alpha:{min:0, max:1, step:0.01} };
}

LGraphMaterialMix.title = "MaterialMix";
LGraphMaterialMix.desc = "Mix of two materials: only A if alpha is 0, and only B if it is 1";

LGraphMaterialMix.prototype.getChannels = function()
{
    var channels = {};
    for(var i = 0; i < 2; ++i){
        var node = this.getInputNode(i);
        var others = node && node.getChannels ? node.getChannels() : {};
        for(var name in others)
            if(!channels[name] || others[name].type == "vec3")
                channels[name] = others[name];
    }
    return channels;
};

LGraphMaterialMix.prototype.onDrawBackground = function()
{
    this.inputs[2].label = "alpha" + (this.isInputConnected(2) ? "" : "="+this.properties.alpha.toFixed(3));
};

LiteGraph.registerShaderNodeType("materials/"+LGraphMaterialMix.title, LGraphMaterialMix);

/**
 * A point of a link, to take it around other nodes or to divide it near where it is used. It accepts any type, also materials.
 * It is not in the shader: what it is connected to is used instead, see ShaderGraph.bypassReroutes.
 */
function LGraphReroute()
{
    this.addShaderInput("", "", {});
    this.addShaderOutput("", "", {});
    this.size = this.computeSize();
}

LGraphReroute.title = "Reroute";
LGraphReroute.desc = "A point of a link, to keep the graph tidy. It gives the same that it gets, and it is not in the shader";
LGraphReroute.title_mode = LiteGraph.NO_TITLE;
LGraphReroute.resizable = false;
LGraphReroute.collapsable = false;

LGraphReroute.prototype.computeSize = function()
{
    return [46, LiteGraph.NODE_SLOT_HEIGHT + 1];
};

LGraphReroute.prototype.getConnectionPos = function(is_input, slot, out)
{
    out = LGraphNode.prototype.getConnectionPos.call(this, is_input, slot, out);
    out[1] = this.pos[1] + this.size[1] * 0.5;
    return out;
};

// Where the value comes from, through other reroutes: {node, slot}. null if there is nothing
LGraphReroute.prototype.getOrigin = function()
{
    var node = this;
    var visited = {};
    while(node && node.is_reroute){
        var link = !visited[node.id] && node.graph && node.graph.links[node.inputs[0].link];
        if(!link)
            return null;
        visited[node.id] = true;
        node = node.graph.getNodeById(link.origin_id);
        if(node && !node.is_reroute)
            return node.outputs && node.outputs[link.origin_slot] ? {node: node, slot: link.origin_slot} : null;
    }
    return null;
};

LGraphReroute.prototype.is_reroute = true;

// The types are the ones of the origin
LGraphReroute.prototype.updateTypes = function()
{
    var origin = this.getOrigin();
    var output = origin && origin.node.outputs[origin.slot];
    var types = output && origin.node.is_shader_node ? origin.node.getTypesFromOutputSlot(output) : null;
    this.outputs[0].type = this.inputs[0].type = output ? output.type : "";
    this.outputs[0].types = Object.assign({}, types);
};

LGraphReroute.prototype.compareNodeTypes = function(origin_node, output, slot)
{
    return !!origin_node.is_shader_node;
};

// It can be connected to anything that the next nodes accept
LGraphReroute.prototype.acceptsConnection = function(origin_node, output, slot)
{
    var source = origin_node.is_reroute ? origin_node.getOrigin() : {node: origin_node, slot: origin_node.outputs.indexOf(output)};
    if(!origin_node.is_shader_node)
        return false;
    if(!source || !this.graph) // there is no value yet
        return true;
    var visited = {};
    return (function accept(reroute){
        if(visited[reroute.id])
            return true;
        visited[reroute.id] = true;
        return (reroute.outputs[0].links || []).every(function(id){
            var link = reroute.graph.links[id];
            var target = link && reroute.graph.getNodeById(link.target_id);
            if(!target || !target.is_shader_node)
                return true;
            return target.is_reroute ? accept(target) : target.acceptsConnection(source.node, source.node.outputs[source.slot], link.target_slot);
        });
    })(this);
};

LGraphReroute.prototype.getChannels = function()
{
    var origin = this.getOrigin();
    return origin && origin.node.getChannels ? origin.node.getChannels() : {};
};

LGraphReroute.prototype.onDrawForeground = function(ctx)
{
    ctx.strokeStyle = LiteGraph.LINK_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, this.size[1] / 2);
    ctx.lineTo(this.size[0] - 12, this.size[1] / 2);
    ctx.stroke();
};

LiteGraph.registerShaderNodeType("tools/"+LGraphReroute.title, LGraphReroute);

/**
 * What each node is for, longer than its `desc`. It is for the people that use the nodes and for the agents that build graphs, that
 * only know what is written here. The editor joins it with the slots and the properties that the node really has.
 *
 *   use         when to use it, and what is not obvious
 *   inputs      in the order of the slots: [name, text]. The name is the one that is seen in the node. If the node gives nothing
 *               without an input, the third one is true
 *   outputs     the same, without the third one
 *   properties  {name: text}
 *
 * A new node in the palette has to be here, there is a test for it.
 */
(function(){

var ANY = "a number or a vector. All the vectors of a node have the same size";

function addHelp(type, help)
{
    var node = LiteGraph.registered_node_types[type];
    if(!node)
        throw new Error("There is no node for the help of " + type);
    node.help = {use: help.use, inputs: help.inputs || [], outputs: help.outputs || [], properties: help.properties || {}};
}

// A and B, that are properties if nothing is connected
function addOperation(type, use, a, b, result, names)
{
    names = names || ["A", "B"];
    addHelp(type, {use: use,
        inputs: [[names[0], a + ". Without a link it is the property A"], [names[1], b + ". Without a link it is the property B"]],
        outputs: [["Result", result]],
        properties: {A: "value of " + names[0] + " if nothing is connected to it", B: "value of " + names[1] + " if nothing is connected to it"}
    });
}

function addFunction(type, use, input, result, properties)
{
    addHelp(type, {use: use, inputs: [["A", input, true]], outputs: [["result", result]], properties: properties});
}

//*********************************************************************************
// Output
//*********************************************************************************

addHelp("core/Output", {
    use: "The material. Every graph has exactly one. What is not connected has the default value of three.js. Each kind of material only uses some of the inputs, and the others are ignored: " +
        "Standard and Physical are the realistic ones, with metalness and roughness",
    inputs: [
        ["albedo", "base color, a vec3 or a vec4. For a metal it is the color of its reflections. White without a link"],
        ["normal", "direction of the surface, from HeightToNormal or from the Color of a TextureSample with texture_type `Normal map`. The one of the mesh without a link"],
        ["emission", "light that the surface gives, added to the rest. A color, multiplied to make it stronger. It does not light other objects"],
        ["specular", "strength of the reflections, from 0 to 1. Only Physical and Phong"],
        ["gloss", "only Phong: how small the highlight is, from 1 (wide) to 200 (a point). 30 without a link"],
        ["alpha", "opacity, from 0 to 1. It is only seen with `blending` on, in the scene"],
        ["alpha clip", "the pixels where it is less than `alpha_threshold`, that is 0.5, are not drawn. For holes with a hard edge"],
        ["refraction", "index of refraction: 1.33 is water, 1.5 glass and 2.4 diamond. Connecting it makes the material see-through. Only Physical"],
        ["vertex offset", "moves the vertices. A number moves them along the normal and a vec3 in any direction. The meshes measure about 1, so 0.05 is already a lot. What is connected is calculated in the vertices, so small details are lost"],
        ["metalness", "0 is not a metal and 1 is a metal. Values between them are only for the borders. 0 without a link"],
        ["roughness", "0 is a mirror and 1 is matte. What makes materials believable is that it changes along the surface. 1 without a link"],
        ["ao", "ambient occlusion: 0 in the deep parts, that get less light from the environment, and 1 in the rest"],
        ["clearcoat", "a transparent layer of varnish over the material, from 0 to 1. For car paint, wet surfaces and lacquered wood"],
        ["clearcoat roughness", "roughness of that layer"],
        ["sheen", "color of the soft light at the edges of cloth and velvet"],
        ["sheen roughness", "roughness of the sheen"],
        ["iridescence", "colors that change with the angle, like in a soap bubble or oil, from 0 to 1"],
        ["transmission", "how much light goes through, from 0 to 1. For glass and water. The albedo tints it. It is better than alpha for them"],
        ["thickness", "how much material the light goes through, for the refraction. About 0.5 for these meshes"],
        ["material", "everything from a Material or MaterialMix node. What is connected to another input replaces that part"]
    ],
    properties: {
        based_on: "address or name of the work that the graph is based on, it is shown over the preview",
        instances: "how many copies of the mesh are drawn. They are in the same place until `vertex offset` moves them, see InstanceID and InstanceGrid"
    }
});

//*********************************************************************************
// Constants
//*********************************************************************************

var IS_GLOBAL = "true to change it from outside: it is in the properties of the material and it is a uniform in the exported file";
var GLOBAL_NAME = "its name there, if it is global";

addHelp("constants/Color", {use: "A color that is always the same. It is chosen as in any color picker, and used in linear light",
    outputs: [["color", "a vec4, its alpha is 1"]],
    properties: {color: "like #ff8800", is_global: IS_GLOBAL, global_name: GLOBAL_NAME}});
addHelp("constants/Number", {use: "A number that is always the same. Many nodes do not need it: they have a property for the input that is not connected",
    outputs: [["value", "the number"]], properties: {value: "the number", is_global: IS_GLOBAL, global_name: GLOBAL_NAME}});
addHelp("constants/ConstVec2", {use: "Two numbers, like a position in the texture coordinates",
    outputs: [["value", "a vec2"]], properties: {v1: "x", v2: "y", is_global: IS_GLOBAL, global_name: GLOBAL_NAME}});
addHelp("constants/ConstVec3", {use: "Three numbers, like a direction. For a color it is better to use Color",
    outputs: [["value", "a vec3"]], properties: {v1: "x", v2: "y", v3: "z", is_global: IS_GLOBAL, global_name: GLOBAL_NAME}});
addHelp("constants/ConstVec4", {use: "Four numbers",
    outputs: [["value", "a vec4"]], properties: {v1: "x", v2: "y", v3: "z", v4: "w", is_global: IS_GLOBAL, global_name: GLOBAL_NAME}});
addHelp("constants/Time", {use: "Animates anything. Multiply it to change the speed. With Sin or PingPong it goes and comes back",
    outputs: [["time", "seconds, it always grows"]]});
addHelp("constants/FrameTime", {use: "It is almost never needed: for an animation use Time",
    outputs: [["time", "seconds between the last two frames"]]});
addHelp("constants/InstanceID", {use: "Makes each copy of the mesh different, when `instances` of Output is more than 1. With Random each copy has its own size, color or height",
    outputs: [["id", "0, 1, 2... It is 0 with only one copy"]]});

//*********************************************************************************
// Coordinates
//*********************************************************************************

addHelp("coordinates/TextureCoords", {use: "Where each point is in the images. Textures and patterns already use it if nothing is connected, so it is only needed to repeat them or to make something with the position",
    outputs: [["UVs", "a vec2, from 0 to 1 along the mesh, multiplied by the tiling"]],
    properties: {UTiling: "how many times it is repeated horizontally", VTiling: "how many times it is repeated vertically"}});
addHelp("coordinates/VertexPositionLocal", {use: "Position in the object. For patterns that go through the object like in a stone or wood, without seams, and that move with it. Also for gradients: separate its y with VecToComps",
    outputs: [["vec3", "from about -0.5 to 0.5 in each axis, with the center of the mesh in 0. y is up"]]});
addHelp("coordinates/VertexPositionWS", {use: "Position in the world. The pattern stays still if the object moves. In most cases VertexPositionLocal is better",
    outputs: [["vec3", "in the units of the scene. y is up"]]});
addHelp("coordinates/NormalLocal", {use: "Direction of the surface in the object. Its y is 1 where the surface looks up, so with SmoothStep it is a mask for moss, snow or dust",
    outputs: [["normal", "a vec3 of length 1, from -1 to 1 in each axis"]]});
addHelp("coordinates/PixelNormalWS", {use: "Direction of the surface in the world, with the normal map if there is one. For masks that depend on where it looks",
    outputs: [["Pixel Normal", "a vec3 of length 1, from -1 to 1 in each axis"]]});
addHelp("coordinates/CameraToPixelWS", {use: "Direction in which the camera looks at each point. With Reflect and TextureSampleCube it makes reflections. For the brightness of the edges use Fresnel",
    outputs: [["Camera To Pixel", "a vec3 in the world"]]});
addHelp("coordinates/Depth", {use: "How far the surface is from the camera, to fade it with the distance",
    outputs: [["float", "grows with the distance"]]});
addHelp("coordinates/SceneDepth", {use: "For water and for the foam where it touches something: the distance to what is behind is small there. It only works in node materials, and the mesh `pool` has something to see behind",
    outputs: [["distance", "in the units of the scene, or from 0 to 1 in the mode `Camera 0-1`"]],
    properties: {mode: "`Behind surface`: from the surface to what is behind it. `From camera`: from the camera to what is behind. `Camera 0-1`: the same between its near and far planes"}});
addHelp("coordinates/InstanceGrid", {use: "Places the copies of the mesh. Write Columns x Rows in `instances` of Output, and connect `position` to `vertex offset`, added to any other movement",
    outputs: [["position", "a vec3 for `vertex offset`"], ["column", "number of the column of the copy, from 0"], ["row", "number of its row, from 0"]],
    properties: {Columns: "copies in x", Rows: "copies in z", Spacing: "distance between them. The meshes measure about 1"}});
addHelp("coordinates/CompsToVec", {use: "Makes a vector from numbers, like a vec2 for the coordinates of a pattern or a vec3 to move the vertices. It has as many as the last one connected",
    inputs: [["x", "a number"], ["y", "a number"], ["z", "a number"], ["v", "a number, the fourth one"]],
    outputs: [["result", "a vec2 with x and y, a vec3 with z too, and a vec4 with v. What is not connected before the last one is 0"]]});
addHelp("coordinates/VecToComps", {use: "Takes the numbers of a vector, like the height of a position or the red of a color",
    inputs: [["vec", "a vector", true]],
    outputs: [["x", "the first one, or the red"], ["y", "the second one, or the green"], ["z", "the third one, or the blue"], ["v", "the fourth one, or the alpha"]]});
addHelp("coordinates/VecToVec", {use: "Changes the size of a vector, for example to take the x and y of a position as coordinates of an image",
    inputs: [["vec", "a number or a vector", true]],
    outputs: [["number", "only the first one"], ["vec2", "the first two"], ["vec3", "the first three"], ["vec4", "the four"]]});

//*********************************************************************************
// Textures
//*********************************************************************************

var COLOR_SPACE = "`Auto` finds it in the connections. `Color` for an image with colors, and `Data` for a mask, a height or a roughness";

addHelp("texture/TextureSample", {use: "An image. The ones with names that end in _height, _spec or _normal are data that goes with the color image of the same name",
    inputs: [["UVs", "a vec2, from TextureCoords, Panner or calculated. The ones of the mesh without a link"]],
    outputs: [["Texture", "not used, take Color or a channel"], ["Color", "a vec4. With `Normal map` it is the normal, ready for the one of Output"],
        ["R", "red, or the value of a grey image"], ["G", "green"], ["B", "blue"], ["A", "alpha"]],
    properties: {
        name: "the image, one of the editor or one that the person dropped in the node",
        texture_type: "`Color`, or `Normal map` for the images with normals",
        normal_map_type: "how the normals are saved. Almost always `Tangent space`",
        color_space: COLOR_SPACE,
        is_global: IS_GLOBAL, global_name: GLOBAL_NAME
    }});
addHelp("texture/TextureSampleCube", {use: "The environment as an image, for reflections that are made by hand. Standard and Physical already reflect it with a low roughness, so they do not need this",
    inputs: [["vec3", "direction in which it is read, like the one of Reflect. The reflection of the camera without a link"]],
    outputs: [["Cubemap", "not used, take Color"], ["Color", "a vec4"]],
    properties: {name: "one of the cubemaps of the editor, or `cube_default` for the environment of the scene", color_space: COLOR_SPACE, is_global: IS_GLOBAL, global_name: GLOBAL_NAME}});

//*********************************************************************************
// Patterns
//*********************************************************************************

var COORDINATE = "a vec2 is flat, like TextureCoords. A vec3 is solid and has no seams, like VertexPositionLocal. The texture coordinates of the mesh without a link";

addHelp("procedural/Noise", {use: "The base of natural materials: clouds, dirt, rust, stains, and how the roughness changes. Most of its values are between 0.3 and 0.7, so use SmoothStep or Remap after it to have more contrast",
    inputs: [["coordinate", COORDINATE + ". Add another noise to it to twist the pattern"], ["time", "changes its shape without moving it. Still without a link"]],
    outputs: [["result", "from 0 to 1"]],
    properties: {Scale: "how many details there are: 3 is large stains and 40 is grain", Octaves: "1 is soft, and 6 has small details inside of the large ones. More is slower"}});
addHelp("procedural/Voronoi", {use: "Cells: stones, tiles, scales, leather, cracks, or the light under water",
    inputs: [["coordinate", COORDINATE], ["time", "moves the cells. Still without a link"]],
    outputs: [["distance", "0 in the center of each cell, and up to about 0.8 far from it"],
        ["edge", "0 in the borders, and up to about 0.5 inside. With SmoothStep between 0 and 0.05 it is a mask with the joints in black"],
        ["cell", "a random number for each cell, from 0 to 1, the same in all of it. To give each one another color or height"]],
    properties: {Scale: "how many cells there are", Jitter: "0 is a regular grid, and 1 has the cells anywhere"}});
addHelp("procedural/Gradient", {use: "Turns a number into colors: the best way to color a noise or a mask with more than two colors",
    inputs: [["position", "the number, each color is at its position", true]],
    outputs: [["color", "a vec4"], ["value", "how bright the color is, from 0 to 1"]],
    properties: {stops: "how many colors there are, from 2 to 6",
        color_1: "the first color, and the same for color_2... Only the first `stops` are used", position_1: "the number where color_1 is, and the same for position_2..."}});
addHelp("procedural/HeightToNormal", {use: "Relief without moving the vertices: turns any pattern into the normal of Output. Use the same height for the color, the roughness and the ao, so they match",
    inputs: [["height", "a number: 1 is high and 0 is low", true]],
    outputs: [["normal", "for the normal of Output"]],
    properties: {Strength: "how tall it is, in the units of the scene. 0.01 to 0.05 for most materials. With small patterns it has to be lower"}});
addHelp("procedural/Lines", {use: "Thin lines, like a grid or a hologram: multiply TextureCoords or a position, and take one of its numbers",
    inputs: [["A", "a number. There is a line each time that it is an integer", true]],
    outputs: [["result", "1 in the lines and 0 in the rest"]], properties: {width: "in pixels, the same at any distance"}});

//*********************************************************************************
// Math
//*********************************************************************************

addOperation("math/Add", "Moves a value, or joins two lights or two patterns", ANY, ANY, "A + B");
addOperation("math/Sub", "Moves a value down, or takes one pattern from another one", ANY, ANY, "A - B. It can be negative");
addOperation("math/Mul", "Makes a value stronger or weaker, tints a color, or applies a mask: where the mask is 0 the result is 0. An input that is not connected is 0 if its property is not changed", ANY, ANY, "A * B");
addOperation("math/Div", "Divides a value. B can't be 0", ANY, ANY, "A / B");
addOperation("math/Dot", "Compares two directions, like the normal and the one of the light", ANY, ANY, "a number: 1 if they are the same direction, 0 if they are at 90 degrees and -1 if they are opposite");
addOperation("math/Pow", "Makes a value from 0 to 1 darker, and keeps its bright parts. To leave only the peaks of a noise, or a smaller highlight", "the value, it can't be negative", "the exponent: more than 1 makes it darker and less than 1 brighter", "value raised to exp", ["Value", "Exp"]);
addOperation("math/Distance", "For circles and spheres: the distance to a point", ANY, ANY, "a number, never negative");
addOperation("math/Max", "Joins two masks, or keeps a value over a minimum", ANY, ANY, "the bigger one");
addOperation("math/Min", "What two masks have in common, or keeps a value under a maximum", ANY, ANY, "the smaller one");
addOperation("math/Mod", "Repeats a value", ANY, "how often it is repeated, not 0", "from 0 to B, again and again");
addOperation("math/Step", "A mask with a hard edge. SmoothStep is the same with a soft one, and it usually looks better", "where it changes", "the value", "0 if the value is less than the edge, and 1 if not", ["edge", "value"]);

addHelp("math/Mix", {use: "From one color or value to another with a mask. It is how layers are made: stone and moss, paint and rust. Use the same mask for the color, the roughness and the metalness",
    inputs: [["A", "what is seen where alpha is 0: " + ANY, true], ["B", "what is seen where alpha is 1, of the same type as A", true], ["alpha", "the mask, a number from 0 to 1. Without a link it is the property alpha"]],
    outputs: [["Result", "of the type of A and B"]], properties: {alpha: "the mask if nothing is connected"}});
addHelp("math/SmoothStep", {use: "The best way to make a mask from a pattern: it chooses which part of it is seen and how soft its edge is. With close limits the edge is hard. For the opposite, use OneMinus after it",
    inputs: [["lower", "where it starts. Without a link it is the property lower"], ["upper", "where it ends. Without a link it is the property upper"], ["C", "the value", true]],
    outputs: [["Result", "0 under lower, 1 over upper, and soft between them"]], properties: {lower: "where it starts", upper: "where it ends, it has to be bigger than lower. It is 1.5 at the beginning, so it almost always has to be changed"}});
addHelp("math/Clamp", {use: "Keeps a value inside some limits, like 0.05 to 1 for a roughness",
    inputs: [["x", "the value: " + ANY], ["min", "without a link it is the property min"], ["max", "without a link it is the property max"]],
    outputs: [["Result", "the value, or the limit that it passed"]], properties: {min: "the lowest value", max: "the highest value. It is 1.5 at the beginning"}});
addHelp("math/If", {use: "Chooses between three values. Mix with a mask looks better in most cases, because it has soft edges",
    inputs: [["A", "a number. 0 without a link"], ["B", "a number. 0 without a link"], ["A>B", "the result if A is bigger. 0 without a link"], ["A<B", "the result if A is smaller. 0 without a link"], ["A==B", "the result if they are equal. 0 without a link"]],
    outputs: [["result", "one of the last three inputs"]]});
addHelp("math/Fresnel", {use: "Brighter edges: rim light, glass, velvet, force fields, or more reflection at the sides",
    inputs: [["normal", "another normal. The one of the surface without a link"], ["exp", "how thin the edge is: 1 is wide and 5 is thin. 1 without a link"]],
    outputs: [["result", "0 where the surface looks at the camera, and 1 at the edges"]]});
addHelp("math/Reflect", {use: "Direction of a reflection, for TextureSampleCube",
    inputs: [["normal", "like PixelNormalWS", true], ["vector", "the direction that arrives, like CameraToPixelWS", true]],
    outputs: [["reflect vector", "a vec3"]]});
addHelp("math/Panner", {use: "Moves an image or a pattern without end, like water or clouds. Connect it to the coordinates of a texture or a pattern",
    inputs: [["coordinate", "a vec2. The texture coordinates without a link"], ["time", "the time by itself without a link. Connect another number to control it"]],
    outputs: [["output", "a vec2"]],
    properties: {SpeedX: "times per second that it goes around horizontally. 0.05 is slow and 1 is very fast", SpeedY: "the same, vertically"}});

addFunction("math/Abs", "Folds a value at 0. With the position it makes both sides the same", ANY, "never negative");
addFunction("math/Cos", "A wave, like Sin but starting at 1", "an angle in radians: " + ANY, "from -1 to 1");
addFunction("math/Sin", "A wave: with Time it is a movement that goes and comes back, and with a position it is soft stripes. Use Remap to take it from -1..1 to 0..1", "an angle in radians. Multiply it by 6.28 to have one wave for each unit", "from -1 to 1");
addFunction("math/Exp2", "2 raised to A. With a negative number it goes to 0 softly, like the light inside of water", ANY, "always positive");
addFunction("math/Fract", "Repeats a value from 0 to 1. With a position multiplied by 5 there are 5 tiles", ANY, "from 0 to 1, without reaching it");
addFunction("math/Floor", "Steps: makes the same value for a whole tile, or a few flat colors of a gradient", ANY, "the integer under it");
addFunction("math/FWidth", "Edges that are as thin as a pixel at any distance: use it as the limits of SmoothStep", ANY, "how much the value changes in a pixel, very small");
addFunction("math/Length", "Distance to the center, for circles. Of a vec2 or a vec3", "a vector", "a number, never negative");
addFunction("math/Normalize", "Leaves only the direction of a vector", "a vector, not 0", "the same direction with length 1");
addFunction("math/OneMinus", "The opposite of a mask", ANY + ", usually from 0 to 1", "1 - A");
addFunction("math/Remap", "Takes a value from one range to another, like a noise from 0..1 to a roughness of 0.3..0.6, or a sine from -1..1 to 0..1", ANY, "the value in the new range",
    {from_min: "the value that becomes to_min", from_max: "the value that becomes to_max", to_min: "the new minimum", to_max: "the new maximum. It can be less than to_min, to turn it around", limit: "true so it never leaves the new range"});
addFunction("math/PingPong", "Goes up and down in a straight line. With Time it is an animation that comes back", "a number that grows, like Time", "from 0 to length", {length: "where it turns around"});
addFunction("math/Random", "A different number for each copy of the mesh, or for each tile with Floor before it", "a number", "from 0 to 1, always the same for the same number", {seed: "another one gives other numbers"});
addFunction("math/ColorOverflow", "For fire, lava and energy: multiply a color by more than 1 and this makes its brightest part white. Connect it to the emission", "a color, that can be more than 1", "a vec3",
    {limit_red: "from where the red goes to the other colors", limit_green: "the same for the green", limit_blue: "the same for the blue"});

addFunction("math/Ceil", "Steps, like Floor but rounding up", ANY, "the integer over it");
addFunction("math/Round", "Steps, where each one is around its integer", ANY, "the nearest integer");
addFunction("math/Sign", "Only if a value is positive or negative. For a mask use Step, that gives 0 and 1", ANY, "-1, 0 or 1");
addFunction("math/Sqrt", "Makes a value from 0 to 1 brighter, and its dark parts the most. It is the opposite of Pow with 2", ANY + ". It can't be negative", "the square root");
addFunction("math/Log", "Makes very large values comparable with small ones. It is rarely needed for a material", ANY + ", over 0", "the natural logarithm, that is negative under 1");
addFunction("math/Tan", "For angles. It has no limit near 1.57, so Sin is better for waves", "an angle in radians: " + ANY, "any number");

addHelp("math/Cross", {use: "A direction at 90 degrees of other two, like the one that goes along the surface from its normal and the up vector",
    inputs: [["A", "a vec3", true], ["B", "a vec3, in another direction than A", true]],
    outputs: [["result", "a vec3, its length is not 1: use Normalize. Changing A and B turns it around"]]});
addHelp("math/Atan2", {use: "The angle around a point, for rays, spirals and things that turn. Take 0.5 from the texture coordinates first, so the center is in the middle. With Remap from -3.1416..3.1416 to 0..1 it goes around once",
    inputs: [["y", "a number. Without a link it is the property y"], ["x", "a number. Without a link it is the property x"]],
    outputs: [["angle", "in radians, from -3.1416 to 3.1416"]], properties: {y: "value of y if nothing is connected to it", x: "value of x if nothing is connected to it"}});
addHelp("math/NormalBlend", {use: "Small details over a large relief: joins two normals and keeps both. Mix would make them flatter",
    inputs: [["A", "a normal, from HeightToNormal or a normal map. The one of the surface without a link"], ["B", "the other normal. The one of the surface without a link"],
        ["surface", "the normal from which both are tilted. The one of the surface without a link, and it is almost never another one"]],
    outputs: [["normal", "for the normal of Output"]]});

//*********************************************************************************
// Colors
//*********************************************************************************

addHelp("color/Desaturate", {use: "Takes the color out of an image or a pattern, for old and dusty things, or to color it again with a Gradient",
    inputs: [["color", "a vec3 or a vec4", true], ["amount", "0 changes nothing and 1 is grey. Without a link it is the property amount"]],
    outputs: [["color", "a vec3"]], properties: {amount: "the amount if nothing is connected"}});
addHelp("color/Posterize", {use: "Flat levels of color, for a cartoon or a poster",
    inputs: [["color", "a vec3 or a vec4, from 0 to 1", true]], outputs: [["color", "a vec3"]], properties: {steps: "how many levels each channel has"}});
addHelp("color/RGBToHSL", {use: "To change only the hue, the saturation or the lightness of a color: take them with VecToComps, change one, join them with CompsToVec, and go back with HSLToRGB",
    inputs: [["rgb", "a color, a vec3 or a vec4 from 0 to 1", true]], outputs: [["hsl", "a vec3 from 0 to 1: x is the hue, y the saturation and z the lightness"]]});
addHelp("color/HSLToRGB", {use: "A color from its hue. With a number that changes in x it is a rainbow, and with Random each copy or tile has another hue",
    inputs: [["hsl", "a vec3 from 0 to 1: x is the hue, y the saturation and z the lightness. 0.5 is the lightness with the purest color", true]], outputs: [["rgb", "a vec3"]]});

//*********************************************************************************
// More coordinates
//*********************************************************************************

var CENTER = {center_x: "horizontal position of the center, 0.5 is the middle", center_y: "vertical position of the center, 0.5 is the middle"};

addHelp("coordinates/FrontFacing", {use: "A mask for the two sides of a surface, like a leaf or a cloth. Use `two_sided` in the scene, or the back is not drawn",
    outputs: [["front", "1 in the front and 0 in the back"]]});
addHelp("coordinates/ScreenPosition", {use: "Patterns that stay still in the image while the object moves, like the lines of a screen or a hologram. They do not follow the mesh",
    outputs: [["position", "a vec2, from 0, 0 at the bottom left to 1, 1 at the top right of the image"]]});
addHelp("coordinates/RotateUV", {use: "Turns an image or a pattern. Connect it to its coordinates. With Time multiplied in the angle it spins",
    inputs: [["coordinate", "a vec2. The texture coordinates of the mesh without a link"], ["angle", "in degrees, counterclockwise. Without a link it is the property angle"]],
    outputs: [["coordinate", "a vec2"]], properties: Object.assign({angle: "degrees if nothing is connected"}, CENTER)});
addHelp("coordinates/Twirl", {use: "A whirlpool or a portal: turns an image or a pattern more when it is farther from the center. Connect it to its coordinates",
    inputs: [["coordinate", "a vec2. The texture coordinates of the mesh without a link"], ["angle", "degrees that it turns at a distance of 1. Without a link it is the property angle"]],
    outputs: [["coordinate", "a vec2"]], properties: Object.assign({angle: "degrees if nothing is connected"}, CENTER)});

addHelp("texture/Triplanar", {use: "An image on any mesh without seams or stretched parts, for rocks, walls and terrains. It reads the image three times, so it is slower than TextureSample",
    inputs: [["position", "a vec3 or a vec4. Without a link it is the position in the space of the property"]],
    outputs: [["Texture", "not used, take Color or a channel"], ["Color", "a vec4. With `Normal map` it is the normal, ready for the one of Output"],
        ["R", "red, or the value of a grey image"], ["G", "green"], ["B", "blue"], ["A", "alpha"]],
    properties: {
        name: "the image, one of the editor or one that the person dropped in the node",
        texture_type: "`Color`, or `Normal map` for the images with normals",
        normal_map_type: "not used here",
        color_space: COLOR_SPACE,
        space: "`Object` moves with the mesh. `World` stays still, so the images of several meshes match",
        scale: "how many times the image is repeated in each unit. The meshes measure about 1",
        sharpness: "how fast it goes from one side to the next one: 1 is very soft and 32 is a hard edge",
        is_global: IS_GLOBAL, global_name: GLOBAL_NAME
    }});

//*********************************************************************************
// Materials and tools
//*********************************************************************************

addHelp("materials/Material", {use: "A whole graph as a node, like one of the examples, to use it as a layer. Its outputs are the inputs that its Output uses, and its global nodes are more properties here",
    inputs: [["UVs", "another texture coordinates for everything in it. The ones of the mesh without a link"]],
    outputs: [["material", "everything, for `material` of Output or for MaterialMix"]],
    properties: {material: "the graph, one of the examples"}});
addHelp("materials/MaterialMix", {use: "Two materials with a mask, for all their values at the same time",
    inputs: [["A", "what is seen where alpha is 0, from a Material or another MaterialMix", true], ["B", "what is seen where alpha is 1", true], ["alpha", "the mask, a number from 0 to 1. Without a link it is the property alpha"]],
    outputs: [["material", "for `material` of Output"]], properties: {alpha: "the mask if nothing is connected"}});
addHelp("tools/Reroute", {use: "Only to keep a large graph tidy, it changes nothing",
    inputs: [["input", "anything", true]], outputs: [["output", "the same"]]});

})();
