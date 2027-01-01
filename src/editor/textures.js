/**
 * Images used by the graph and the environment. They are loaded here once, so the nodes can draw them and
 * each renderer can make its own textures from them.
 */
export class Textures {
    entries = {}; // name: {id, cube, source}, source is null while it is loading
    renderer = null;
    last_id = 0;
    environment = null;
    environment_hdr = null; // the address of its .hdr

    // onLoad is called when there is a new image to draw in the graph
    constructor(onLoad) {
        this.onLoad = onLoad;
    }

    add(name, is_cube) {
        const entry = this.entries[name] = { id: ++this.last_id, cube: !!is_cube, source: null };
        this.update(name);
        return entry;
    }

    update(name) {
        this.renderer?.setTexture(name, this.entries[name].source, this.entries[name].cube);
    }

    loadImage(name, entry, url, onComplete) {
        const image = new Image();
        image.onload = () => {
            if (this.entries[name] === entry) { // it was not replaced while loading
                entry.source = image;
                this.update(name);
                this.onLoad();
            }
            onComplete?.();
        };
        image.onerror = onComplete || null;
        image.src = url;
    }

    load(name, url, is_cube) {
        // graphs give the environment a url, but it is the one chosen in the properties
        if (this.entries[name] || !url || name === 'cube_default') return;
        this.loadImage(name, this.add(name, is_cube), url);
    }

    loadFile(name, file, is_cube) {
        const entry = this.add(name, is_cube);
        if (/\.dds$/i.test(file.name)) {
            const reader = new FileReader();
            reader.onload = () => {
                entry.source = reader.result;
                this.update(name);
            };
            reader.readAsArrayBuffer(file);
            return;
        }
        entry.file = file;
        const url = URL.createObjectURL(file);
        this.loadImage(name, entry, url, () => URL.revokeObjectURL(url));
    }

    // Waits until some images are loaded. Returns false if they already were. The ones that do not exist never are, so it has a limit
    async wait(names, limit = 5000) {
        const isLoading = () => names.some((name) => {
            const entry = this.entries[name === 'cube_default' ? this.environment : name];
            return entry && !entry.source;
        });
        if (!isLoading()) return false;
        for (const end = performance.now() + limit; isLoading() && performance.now() < end;) await new Promise((resolve) => setTimeout(resolve, 50));
        return true;
    }

    getImage(name) {
        const entry = this.entries[name === 'cube_default' ? this.environment : name];
        return entry && !entry.cube && entry.source instanceof Image ? entry.source : null;
    }

    // The image with its file: {name, image, blob, cube}, or null if it is not there or its file can't be read
    async getFile(name) {
        name = name === 'cube_default' ? this.environment : name;
        const entry = this.entries[name];
        if (!(entry?.source instanceof Image)) return null;
        try {
            const blob = entry.file || await fetch(entry.source.src).then((response) => response.ok ? response.blob() : null);
            return blob && { name, image: entry.source, blob, cube: entry.cube };
        } catch {
            return null; // the server of the image does not allow it
        }
    }

    // changes when there is another image with the same name
    getState(name) {
        name = name === 'cube_default' ? this.environment : name;
        return [name, this.entries[name]?.source ? this.entries[name].id : 0];
    }

    // hdr_url is the same environment in a .hdr, or null. Only the renderers that can use it load it
    setEnvironment(name, url, hdr_url = null) {
        this.environment = name;
        this.environment_hdr = hdr_url;
        this.load(name, url, true);
        this.renderer?.setEnvironment(name, hdr_url);
    }

    // gives a new renderer everything that is loaded
    setRenderer(renderer) {
        this.renderer = renderer;
        Object.keys(this.entries).forEach((name) => this.update(name));
        if (this.environment) renderer.setEnvironment(this.environment, this.environment_hdr);
    }
}
