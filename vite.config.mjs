// Builds src/ to js/editor.bundle.js and css/editor.css. They are not in git.
// npm run build uses this, see build.mjs.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { config_file, writeTheme } from './theme.mjs';

// Before each build, also the ones of npm run watch
const theme = {
    name: 'theme',
    enforce: 'pre',
    async buildStart() {
        this.addWatchFile(config_file);
        await writeTheme();
    },
};

export default defineConfig({
    plugins: [theme, react(), tailwindcss()],
    define: { 'process.env.NODE_ENV': '"production"' },
    publicDir: false,
    build: {
        outDir: '.',
        emptyOutDir: false, // it is the folder of the project!
        lib: { entry: 'src/main.jsx', formats: ['es'], fileName: () => 'js/editor.bundle.js', cssFileName: 'css/editor' },
        rollupOptions: {
            external: /^ez-node-shaderlib/, // index.html says where it is
            output: { chunkFileNames: 'js/gallery.[name].bundle.js' }, // the only part that is downloaded later, see src/editor/gallery.js
        },
    },
});
