// ez-render, on top of litegl. See src/editor/renderers.js for what a renderer has to do.
// This is the only file of the editor that can use EZ, GL or the global gl.

const libraries = ['gl-matrix.js', 'litegl.js', 'ez.render.js'].map((name) => new URL(`../external/${name}`, import.meta.url).href);
let loaded = null;

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`${src} could not be loaded`));
        document.head.appendChild(script);
    });
}

// They are plain scripts, each one needs the ones before
function loadLibraries() {
    loaded = loaded || libraries.reduce((previous, src) => previous.then(() => loadScript(src)), Promise.resolve());
    return loaded;
}

export async function create(width, height) {
    await loadLibraries();
    return new EzRenderer(width, height);
}

class EzRenderer {
    constructor(width, height) {
        this.renderer = new EZ.Renderer();
        this.renderer.createCanvas(width, height, 'preview_canvas');
        this.renderer.color = [0.2, 0.2, 0.2, 1];
        this.context = this.renderer.context;
        this.canvas = this.context.canvas;
        this.environment = null;

        this.camera = new EZ.ECamera(45, width / height, 0.1, 1000);
        this.camera.position = [0, 0.5, 2];
        this.camera.target = [0, 0.5, 0];
        this.scene = new EZ.EScene();

        this.main = new EZ.EMesh();
        this.main.shader = 'phong';
        this.main.position = [0, 0.5, 0];
        this.main.render_priority = EZ.PRIORITY_ALPHA;
        this.scene.addChild(this.main);

        this.box = new EZ.EMesh();
        this.box.mesh = 'box';
        this.box.followEntity(this.camera);
        this.box.setSkyBox();
        this.box.shader = 'cubemap';
        this.box.setTexture('cubemap', 'cube_default');
        this.box.scale = [50, 50, 50];
        this.scene.addChild(this.box);

        this.scene.addChild(this.camera);

        this.grid = new EZ.EMesh();
        this.grid.mesh = 'grid';
        this.grid.flags.primitive = this.context.LINES;
        this.grid.scale = [50, 50, 50];
        this.scene.addChild(this.grid);

        this.renderer.addMesh('pool', GL.Mesh.plane({ xz: true, size: 3, detail: 150 }, this.context)); // only the water
        this.renderer.addMesh('floor', GL.Mesh.plane({ xz: true, size: 3, detail: 150 }, this.context));
        this.renderer.addMesh('grass', GL.Mesh.plane({ width: 0.05, height: 0.6, detail: 6 }, this.context)); // only one blade, it has no instances
        this.renderer.addMesh('gem', GL.Mesh.sphere({ size: 0.5 }, this.context)); // it does not have the real one
        this.renderer.addMesh('suzanne', GL.Mesh.fromURL('assets/meshes/suzanne_low.obj'));
        this.renderer.addMesh('torus', GL.Mesh.fromURL('assets/meshes/torus.obj'));
        this.renderer.addMesh('shaderball', GL.Mesh.fromURL('assets/meshes/shaderball.obj'));
        this.context.textures.cube_default = this.createTexture(null, true);
    }

    resize(width, height) {
        this.renderer.resize(width, height);
        this.camera.aspect = width / height;
    }

    async addMesh(name, text) {
        if (typeof text !== 'string') throw new Error('It only reads .obj files');
        this.context.makeCurrent();
        this.renderer.addMesh(name, GL.Mesh.fromData(`${name}.obj`, text, this.context));
    }

    setTexture(name, source, cube) {
        this.context.makeCurrent();
        this.context.textures[name] = this.createTexture(source, cube);
        if (name === this.environment) this.setEnvironment(name);
    }

    createTexture(source, cube) {
        const gl = this.context;
        if (source instanceof ArrayBuffer) return GL.Texture.fromDDSInMemory(source);
        if (!cube) {
            if (!source) return gl.textures.white;
            // WebGL 1 can only repeat or reduce images with sizes that are powers of two
            return GL.Texture.fromImage(source, GL.isPowerOfTwo(source.width) && GL.isPowerOfTwo(source.height)
                ? { minFilter: gl.LINEAR_MIPMAP_LINEAR, wrap: gl.REPEAT } : { minFilter: gl.NEAREST });
        }
        if (source) {
            const is_cross = source.width > source.height;
            const size = is_cross ? source.width / 4 : source.width;
            const options = { minFilter: GL.isPowerOfTwo(size) ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR };
            if (is_cross) options.is_cross = 1;
            const texture = GL.Texture.cubemapFromImage(source, options);
            if (texture) return texture;
        }
        const texture = new GL.Texture(1, 1, { texture_type: gl.TEXTURE_CUBE_MAP });
        texture.bind();
        for (let i = 0; i < 6; ++i) {
            gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([34, 34, 34, 255]));
        }
        texture.unbind();
        return texture;
    }

    setEnvironment(name) {
        this.environment = name;
        if (this.context.textures[name]) this.context.textures.cube_default = this.context.textures[name];
    }

    setMaterial(shader) {
        this.context.makeCurrent();
        const { shaders } = this.context;
        this.main.shader = 'current';
        this.main.clearTextures();
        try {
            if (!shader) throw new Error('There is no shader');
            shaders.current = new GL.Shader(shader.vertex_code, shader.fragment_code);
            shaders.current.globals = shader.globals;
        } catch (error) {
            shaders.current = shaders.phong;
            return String(error.message || error);
        }
        // EMesh adds "u_" and "_texture" to the names
        for (const { uniform, name } of shader.samplers) this.main.setTexture(uniform.slice(2, -'_texture'.length), name || 'white');
        return null;
    }

    render(view) {
        this.main.mesh = view.mesh;
        this.main.flags = view.flags;
        this.grid.visible = view.show_grid;
        this.box.visible = view.show_skybox;
        this.renderer.render(this.scene, this.camera);
    }

    dispose() {
        this.canvas.remove();
        const extension = this.context.getExtension('WEBGL_lose_context');
        if (extension) extension.loseContext();
    }
}
