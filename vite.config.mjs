// Builds src/ to js/editor.bundle.js and css/editor.css. They are saved in git, so the page works without building it.
// npm run build and npm run check use this, see build.mjs.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    plugins: [react(), tailwindcss()],
    define: { 'process.env.NODE_ENV': '"production"' },
    publicDir: false,
    build: {
        outDir: '.',
        emptyOutDir: false, // it is the folder of the project!
        lib: { entry: 'src/main.jsx', formats: ['es'], fileName: () => 'js/editor.bundle.js', cssFileName: 'css/editor' },
    },
});
