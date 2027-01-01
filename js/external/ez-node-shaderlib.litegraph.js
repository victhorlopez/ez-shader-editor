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
    this.options.global_name.hidden = !this.options.global_name.hidden;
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
    o.size = [o.size[0], o.size[1]];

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
    if(output.type && output.type == input.type)
        return true;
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
    var code = node && node.codes && node.codes[link.origin_slot];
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
    this.shader_output = null;
    this.material = EZShaderLib.targets["three-nodes"].default_material; // configure replaces it if it is saved
    LGraph.prototype.clear.call(this);
};

ShaderGraph.prototype.onSerialize = function(data)
{
    data.material = this.material;
};

ShaderGraph.prototype.updateExecutionOrder = function()
{
    if(this.removing) // several nodes are being removed, it is called again at the end
        return;
    LGraph.prototype.updateExecutionOrder.call(this);
    this.getShaderNodes().forEach(function(node){ node.processNodePath(); });
    this.checkLinksIntegrity();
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
        });
    return LGraphCanvas.prototype.draw.apply(this, arguments);
};

ShaderGraphCanvas.prototype.drawNode = function(node, ctx)
{
    this.drawNodeSlots(node, ctx);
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
    return options.filter(function(option, i, options){
        // nor the separator after them
        return !(option ? hidden[option.content] : options[i-1] && hidden[options[i-1].content]);
    });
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
LGraphTime.desc = "Time since execution started";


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
LGraphDepth.desc = "Depth of the pixel";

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
    this.shader_piece = new PProcedural("scene_depth", "sceneDepth");
}

LGraphSceneDepth.title = "SceneDepth";
LGraphSceneDepth.desc = "Distance from the surface to what is seen behind it, like the depth of water. Only in node materials: the others can't read the scene, so it is always far";

LGraphSceneDepth.prototype.processInputCode = function(scope)
{
    this.codes[0] = this.shader_piece.getCode({out_var:this.getVarName("scene_depth"), args:[], scope:scope, order:this.order});
}

LiteGraph.registerShaderNodeType("coordinates/"+LGraphSceneDepth.title, LGraphSceneDepth);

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
LGraphUVs.desc = "Texture coordinates";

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
LGraphVertexPosWS.desc = "Vertex position in WS";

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
LGraphShader.desc = "Output Main Node";
LGraphShader.skip_list = true; // every graph has one already


// A float moves the vertices along their normal, and a vec3 in any direction, in the space of the object
LGraphShader.offset_types = {float:1, vec3:1};
LGraphShader.MAX_INSTANCES = 10000;

// Only for the materials of three.js. New ones have to be added at the end: the links of the graphs are saved by position.
LGraphShader.material_inputs = [["metalness","float"], ["roughness","float"], ["ao","float"], ["clearcoat","float"],
    ["clearcoat roughness","float"], ["sheen","vec3"], ["sheen roughness","float"], ["iridescence","float"],
    ["transmission","float"], ["thickness","float"]];

LGraphShader.prototype.addMaterialInputs = function()
{
    for(var i = this.inputs.length - 9; i < LGraphShader.material_inputs.length; ++i){
        var input = LGraphShader.material_inputs[i];
        this.addShaderInput(input[0], input[1], input[1] == "vec3" ? {vec3:1, vec4:1} : {float:1});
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
    var converted = name;
    if(is_vector && type == "float")
        converted = "vec3("+name+")";
    else if(is_vector && type == "vec2")
        converted = "vec3("+name+", 0.0)";
    else if(!is_vector && type != "float")
        converted = name+".x";
    if(converted == name)
        return code;
    code = code.clone();
    code.output_var = converted;
    return code;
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
LGraphCompsToVec.desc = "Components To Vector";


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
LGraphTexture.desc = "textureSample";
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
LGraphCubemap.desc = "textureSampleCube";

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
LGraphVecToComps.desc = "Vector To Components";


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
LGraphVecToVec.desc = "VectorX To VectorY";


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
LGraphAbs.desc = "Abs of input";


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
LGraphCos.desc = "cosine of input";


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
LGraphExp.desc = "Exp of input";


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
LGraphFrac.desc = "fract of input";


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
LGraphNormnalize.desc = "normalize of input";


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
LGraphSin.desc = "sine of input";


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
LGraphAddOp.desc = "Add the inputs";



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
LGraphClamp.desc = "Clamp of input";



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
LGraphDivOp.desc = "div the inputs";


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
LGraphDot.desc = "Dot product the inputs";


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
LGraphFresnel.desc = "Fresnel the input";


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
LGraphIf.desc = "if between A and B";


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
LGraphMix.desc = "mix of input";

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
LGraphMulOp.desc = "Mul the inputs";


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
LGraphPanner.desc = "Moves the input";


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
LGraphPow.desc = "Power of the input";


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
LGraphReflect.desc = "To reflect a vector3";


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
LGraphSmooth.desc = "smoothstep of input";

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
LGraphSubOp.desc = "Substraction of the inputs";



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
    var y = this.size[1] - 12, width = this.size[0] - 20;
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
    size[1] += 14; // for the image of the colors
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
