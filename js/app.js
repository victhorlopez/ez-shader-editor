/**
 * Created by vik on 15/01/2015.
 */


var vik = vik || {};
vik.app = vik.app || {};
vik.ui = vik.ui || {};

// Sizes and colors of the graphs saved until now, with others their nodes would overlap
Object.assign(LiteGraph, {
    NODE_TITLE_HEIGHT: 16,
    NODE_TITLE_TEXT_Y: 13,
    NODE_SLOT_HEIGHT: 15,
    NODE_TITLE_COLOR: "#222",
    NODE_SELECTED_TITLE_COLOR: "#000",
    NODE_DEFAULT_COLOR: "#6E6E6E",
    NODE_DEFAULT_BGCOLOR: "#444",
    NODE_DEFAULT_BOXCOLOR: "#AEF",
    LINK_COLOR: "#CAA"
});

vik.app = (function () {
    var module = {};
    var gcanvas = null;
    var graph = null;
    var renderer = null; // see js/renderers.js
    var renderer_id = null;
    var pixel_ratio = window.devicePixelRatio;
    var dropped_mesh = null; // content of the .obj dropped on the preview
    // what the preview shows, renderers read it on each frame
    var view = {
        mesh: "lee",
        flags: {flip_normals: false, depth_test: true, depth_write: true, blending: false, blending_mode: "additive", two_sided: false},
        show_grid: true,
        show_skybox: true
    };
    module.view = view;
    module.material_error = null; // what is wrong in the shader of the preview, if it does not compile
    var live_update = true;
    var scene_default_properties =  {
        // lighting options
        color: "#ffffff",
        light_dir_x: 1.0,
        light_dir_y: 1.0,
        light_dir_z: 1.0,
        alpha_threshold:0.5,
        environment_name: "default"
    };
    module.scene_properties = scene_default_properties;

    module.CUBEMAPS_PATH = "assets/textures/cubemap/";
    module.TEXTURES_PATH = "assets/textures/texture/";


    module.init = function () {
        vik.ui.init();
        loadContent();
        loadListeners();

        var params = new URLSearchParams(document.location.search);
        module.setRenderer(known(params.get("renderer"), vik.renderers) || readChoice("export", vik.renderers) || "three-nodes").then(function () {
            module.changeGraph(params.get("graph") || "lee.json");
        });
    }

    function known(id, options) {
        return Object.prototype.hasOwnProperty.call(options, id) ? id : null;
    }

    // The choices of the menus are remembered, unless the browser does not allow it
    function readChoice(name, options) {
        try {
            return known(localStorage.getItem("ez-shader-editor." + name), options);
        } catch (err) {
            return null;
        }
    }

    function saveChoice(name, id) {
        try {
            localStorage.setItem("ez-shader-editor." + name, id);
        } catch (err) {}
    }

    var renderer_request = 0;

    /**
     * Changes the engine that draws the preview. The graph, the mesh and the properties stay the same.
     * If the new one can't start the current one is kept.
     */
    module.setRenderer = function (id) {
        var request = ++renderer_request;
        var container = $("#layout_layout2_panel_main div.w2ui-panel-content");
        return vik.renderers[id].load().then(function (engine) {
            return engine.create(container.width(), container.height());
        }).then(function (new_renderer) {
            if (request != renderer_request) { // another one was chosen in the meantime
                new_renderer.dispose();
                return;
            }
            if (renderer)
                renderer.dispose();
            renderer = new_renderer;
            renderer_id = id;
            container.append(renderer.canvas);
            if (dropped_mesh)
                renderer.addMesh("drop_mesh", dropped_mesh);
            vik.textures.setRenderer(renderer);
            graph.shader_target = EZShaderLib.targets[vik.renderers[id].target];
            vik.ui.setSelected("renderer", id);
            updateMaterialMenu();
            module.compile(true, true);
        }).catch(function (err) {
            console.error(err);
            if (request != renderer_request)
                return;
            vik.ui.setSelected("renderer", renderer_id);
            var fallback = vik.renderers[id].fallback;
            if (!renderer && fallback) // a preview is always needed
                return module.setRenderer(fallback);
            w2alert(vik.renderers[id].label + " could not start: " + (err.message || err));
        });
    }

    module.chooseRenderer = function (id) {
        saveChoice("export", id);
        return module.setRenderer(id);
    }

    // The material of the graph, only the node materials have it
    module.chooseMaterial = function (id) {
        graph.material = id;
        module.compile(true, true);
    }

    function updateMaterialMenu() {
        var target = EZShaderLib.targets["three-nodes"];
        if (!target.materials[graph.material]) // from a file with something else
            graph.material = target.default_material;
        vik.ui.setSelected("material", graph.material);
        vik.ui.setVisible("material", graph.shader_target === target);
    }

    function loadContent() {

        // litegraph
        graph = new ShaderGraph();
        graph.scene_properties = scene_default_properties;
        module.scene_properties = graph.scene_properties;

        graph.onUpdateExecutionOrder = function () {
            module.compile(false, true);
        }

        graph.onNodeRemoved = function (node) {
            vik.ui.removeNode(node);
        }


        createCanvas();
        vik.textures.setEnvironment("miramar_large", module.CUBEMAPS_PATH + "miramar_large.jpg");

        function render() {
            requestAnimationFrame(render);
            if (renderer)
                renderer.render(view);
        }
        render();

    }
    function addEnvironmentGlobals(shader) {

        shader.globals["light_dir"] = {name:"u_light_dir", value: module.scene_properties , getValue:function(){return [this.value.light_dir_x,this.value.light_dir_y,this.value.light_dir_z]}};
        shader.globals["light_color"] = {name:"u_light_color", is_color: true, value: module.scene_properties , getValue:function(){return LiteGraph.hexToColor(this.value["color"], true)}};
        shader.globals["alpha_threshold"] = {name:"u_alpha_threshold", value: module.scene_properties , getValue:function(){return this.value.alpha_threshold}};
    }

    module.compile = function (force_compile, draw) {
        if (renderer && (live_update || force_compile)) {

            var error = null;
            graph.shader_output = null;
            try {
                graph.runStep(1);
            } catch (err) { // the target refuses to write something in the graph
                error = err.message || String(err);
            }

            var shader = graph.shader_output;
            if (shader)
                addEnvironmentGlobals(shader);
            module.material_error = renderer.setMaterial(shader);
            if (error) {
                module.material_error = error;
                console.error(error);
            }
            if (shader && module.material_error) {
                console.log(shader.material_code || "vertex:\n" + shader.vertex_code + "\nfragment:\n" + shader.fragment_code);
                console.error(module.material_error);
            }
            updateCode();

            if (draw)
                gcanvas.draw(true, true);
        }
    }

    module.draw = function () {
        gcanvas.draw(true, true);
    }

    function updateCode() {
        var shader = graph.shader_output;
        if (!shader)
            return;
        var code_div = $("#code");
        code_div.height(code_div.parent().parent().height() - 30);
        var label = " (" + graph.shader_target.label + ")";
        var parts = shader.material_code ? [["Material Code", "material_code", "javascript"]]
            : [["Vertex Code", "vertex_code", "glsl"], ["Fragment Code", "fragment_code", "glsl"]];
        code_div[0].innerHTML = '<div class="dg"><ul>' + parts.map(function (part) {
            return '<li class="code-title">' + part[0] + label + '</li>' +
                '<pre><code class="' + part[2] + '" id="' + part[1] + '"></code></pre>';
        }).join("") + '</ul></div>';
        parts.forEach(function (part) {
            var element = document.getElementById(part[1]);
            element.textContent = shader[part[1]];
            hljs.highlightBlock(element);
        });
    }

    module.resize = function () {
        var parent = $("#layout_main_layout_panel_main div.w2ui-panel-content");
        var w = parent.width();
        var h = parent.height();
        gcanvas.resize(w, h);

        if (renderer) {
            parent = $(renderer.canvas.parentNode);
            w = parent.width();
            h = parent.height();
            if (w > 0 && h > 0 && (w != renderer.canvas.clientWidth || h != renderer.canvas.clientHeight || window.devicePixelRatio != pixel_ratio))
            {
                pixel_ratio = window.devicePixelRatio; // it changes with the zoom of the browser
                renderer.resize(w, h);
            }
        }
        vik.ui.onResize();
    }

    module.setLiveUpdate = function (value) {
        live_update = value;
        if (live_update) module.compile();
    }

    function createCanvas() {
        var container = $("#layout_main_layout_panel_main div.w2ui-panel-content");
        var h = container.height();
        var w = container.width();
        container.append("<canvas id='graph' class='graph' width='" + w + "' height='" + h + "'></canvas>");
        gcanvas = new ShaderGraphCanvas(document.getElementById("graph"), graph);
        gcanvas.background_image = "img/grid.png";
        gcanvas.resize(w, h);

        // double click on the background to search a node, without the ones that are not in the palette
        gcanvas.onSearchBox = function (helper, text) {
            text = text.toLowerCase();
            return Object.keys(LiteGraph.registered_node_types).filter(function (type) {
                return !LiteGraph.registered_node_types[type].skip_list && type.toLowerCase().indexOf(text) !== -1;
            });
        }

        gcanvas.onNodeSelected = function (node) {
            vik.ui.updateLeftPanel(node);
        }

        gcanvas.onDropFile = function (data, filename, file) {
            var ext = LGraphCanvas.getFileExtension(filename);
            if (ext == "json") {
                var obj = JSON.parse(data);
                graph.configure(obj);
                view.mesh = obj.mesh || view.mesh;
                updateMaterialMenu();
                vik.ui.reset();
                if (!live_update) module.compile(true, true);
            }
        }
    }

    module.changeGraph = function (graph_name) {
        function onPreConfigure(data) {
            view.mesh = data.mesh || view.mesh;
            view.flags = data.node_flags || view.flags;
            module.scene_properties = graph.scene_properties = data.scene_properties || scene_default_properties;

        }
        function onComplete(data) {
            updateMaterialMenu();
            vik.ui.reset(graph._nodes);
            if (!live_update) module.compile(true, true); // a graph just opened is always shown
        }
        graph.loadFromURL("graphs/" + graph_name, onPreConfigure, onComplete);
    }

    function loadListeners() {

        window.addEventListener("contentChange", function () {
            if (live_update)
                module.compile();
            else
                module.draw();
        });

        window.addEventListener("graphCanvasChange", function () {
            gcanvas.draw(true, true);
        });


        w2ui['main_layout'].on('resize', function (target, data) {
            data.onComplete = function () {
                module.resize();
            }
        });
        w2ui['layout2'].on('resize', function (target, data) {
            data.onComplete = function () {
                module.resize();
            }
        });

        w2ui['layout3'].on('resize', function (target, data) {
            data.onComplete = function () {
                module.resize();
            }
        });

        var clean_graph = document.getElementById("clean_graph");
        clean_graph.addEventListener("click", function () {
            w2confirm('Are you sure you want to delete the graph?', function (btn) {
                if (btn == "Yes") {
                    graph.clear();
                    module.changeGraph("empty_graph.json");
                }
            })

        });

        var apply_button = document.getElementById("apply");
        apply_button.addEventListener("click", function () {
            module.compile(true);
        });

        var code_downloader = document.getElementById("download_code");
        code_downloader.addEventListener("click", function () {
            var json = graph.serialize();
            json.mesh = view.mesh;
            json.node_flags = view.flags;
            json.scene_properties = graph.scene_properties;
            var data = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(json));
            this.href = data;
            return true;
        });

        document.getElementById("export_code").addEventListener("click", function (event) {
            var shader = graph.shader_output;
            if (!shader) {
                event.preventDefault();
                return;
            }
            var file = graph.shader_target.exportFile(shader, view.flags);
            this.download = file.name;
            this.href = "data:text/javascript;charset=utf-8," + encodeURIComponent(file.content);
        });

        document.getElementById("renderer_select").addEventListener("change", function () {
            module.chooseRenderer(this.value);
        });

        document.getElementById("material_select").addEventListener("change", function () {
            module.chooseMaterial(this.value);
        });

        var live_update_el = document.getElementById("live_update");
        live_update_el.addEventListener("click", function () {
            var div = this.parentNode;
            var icon = this.getElementsByTagName('i')[0];
            if (live_update) {
                div.className = div.className.replace(/pressed\b/, '');
                icon.className = icon.className.replace(/spin\b/, '');
                module.setLiveUpdate(false);

            } else {
                div.className = div.className + " pressed";
                icon.className = icon.className + "spin";
                module.setLiveUpdate(true);
            }

        });

        var change_layout_but = document.getElementById("change_layout");
        change_layout_but.addEventListener("click", function () {

            if (this.childNodes[1].nodeValue == "Full Screen") {
                this.childNodes[1].nodeValue = "Edit Graph";
            } else {
                this.childNodes[1].nodeValue = "Full Screen";
            }
            vik.ui.changeLayout();
        });

        var code_loader = document.getElementById("load_graph");
        code_loader.addEventListener("click", function () {

            function onComplete(list) {

                w2popup.open({
                    title: 'Load Graph',
                    width: 640,
                    height: 560,
                    body: '<div class="w2ui-inner-popup">' + list + '</div>'
                });

                var list_nodes = document.getElementById("popup-list").childNodes;
                for (var i = list_nodes.length - 1; i >= 0; --i) {
                    list_nodes[i].addEventListener("click", function () {
                        var graph_name = this.id.toLowerCase();
                        module.changeGraph(graph_name + ".json");
                        w2popup.close();

                    });
                }
            }


            var request = new XMLHttpRequest();
            request.open('GET', "graphs/list.txt");
            request.onreadystatechange = function () {
                if (request.readyState == 4 && request.status == 200) {
                    var txt = request.responseText.split(/\r?\n/);
                    // the images are made with: npm run thumbnails
                    var html = '<div class="dg graph-popup"><ul id="popup-list">';
                    for (var i in txt) {
                        html += '<li class="cr function" id="' + txt[i] + '"><div class="graph-image"><img src="graphs/thumbs/' + txt[i].toLowerCase() + '.jpg" alt="" loading="lazy" onerror="this.remove()"></div>' +
                            '<span class="property-name">' + txt[i].replace(/_/g, ' ') + '</span></li>';
                    }
                    html += '</ul></div>';
                    onComplete(html);
                }
            }
            request.send();
        });

        var info_but = document.getElementById("about");
        info_but.addEventListener("click", function () {

            w2popup.load({ url: 'readme.html', showMax: true,
                width     : 800,
                height    : 600});

        });


        var mesh_buttons = document.getElementById("mesh-changer").childNodes;
        for (var i = 0; i < mesh_buttons.length; i++) {
            mesh_buttons[i].childNodes[0].addEventListener("click", function () {
                if (this.id == "grid") {
                    view.show_grid = !view.show_grid;
                } else if (this.id == "cubemap") {
                    view.show_skybox = !view.show_skybox;
                } else if (this.id != "") {
                    view.mesh = this.id;
                }
            });
        }

        $(".search").on("input", function () {
            var value = $(this).val().toLowerCase();
            $("#layout_layout3_panel_main #palette .property-name").each(function (index) {
                if ($(this).html().toLowerCase().indexOf(value) >= 0 || value == "") {
                    $(this).parent().parent().show();
                }
                else {
                    $(this).parent().parent().hide();
                }
            });

            $("#layout_layout3_panel_main #palette .folder ul").each(function (index) {
                $(this).show();
                if ($(this).children(':visible').length <= 1)
                    $(this).hide();
            });
        });

        var doc = document.getElementById("layout_layout2_panel_main");
        doc.ondragover = function () { this.className = 'hover'; return false; };
        doc.ondragend = function () { this.className = ''; return false; };
        doc.ondrop = function (event) {

            var file = event.dataTransfer.files[0];
            if (!file || !renderer || !/\.obj$/i.test(file.name))
                return false;
            var reader = new FileReader();
            reader.onload = function (event) {
                renderer.addMesh("drop_mesh", event.target.result);
                dropped_mesh = event.target.result;
                view.mesh = "drop_mesh";
            };
            reader.readAsText(file);
            return false;
        };


    }

    return module;
})();
