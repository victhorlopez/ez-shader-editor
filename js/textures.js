/**
 * Images used by the graph and the environment. They are loaded here once, so the nodes can draw them and
 * each renderer can make its own textures from them.
 */
var vik = vik || {};

vik.textures = (function () {
    var module = {};
    var entries = {}; // name: {cube, source}, source is null while it is loading
    var renderer = null;
    var environment = null;

    function add(name, is_cube) {
        var entry = entries[name] = {cube: !!is_cube, source: null};
        update(name);
        return entry;
    }

    function update(name) {
        if (renderer)
            renderer.setTexture(name, entries[name].source, entries[name].cube);
    }

    function loadImage(name, entry, url, onComplete) {
        var image = new Image();
        image.onload = function () {
            if (entries[name] === entry) { // it was not replaced while loading
                entry.source = image;
                update(name);
                LiteGraph.dispatchEvent("graphCanvasChange", null, null);
            }
            if (onComplete) onComplete();
        };
        image.onerror = onComplete || null;
        image.src = url;
    }

    module.load = function (name, url, is_cube) {
        // graphs give the environment a url, but it is the one chosen in the properties
        if (entries[name] || !url || name == "cube_default")
            return;
        loadImage(name, add(name, is_cube), url);
    };

    module.loadFile = function (name, file, is_cube) {
        var entry = add(name, is_cube);
        if (/\.dds$/i.test(file.name)) {
            var reader = new FileReader();
            reader.onload = function () {
                entry.source = reader.result;
                update(name);
            };
            reader.readAsArrayBuffer(file);
            return;
        }
        var url = URL.createObjectURL(file);
        loadImage(name, entry, url, function () { URL.revokeObjectURL(url); });
    };

    module.getImage = function (name) {
        var entry = entries[name == "cube_default" ? environment : name];
        return entry && !entry.cube && entry.source instanceof Image ? entry.source : null;
    };

    module.setEnvironment = function (name, url) {
        environment = name;
        module.load(name, url, true);
        if (renderer)
            renderer.setEnvironment(name);
    };

    // gives a new renderer everything that is loaded
    module.setRenderer = function (new_renderer) {
        renderer = new_renderer;
        Object.keys(entries).forEach(update);
        if (environment)
            renderer.setEnvironment(environment);
    };

    LiteGraph.shader_textures = module;
    return module;
})();
