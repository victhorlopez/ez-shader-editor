import { defineConfig } from '@playwright/test';

const port = Number(process.env.PORT) || 4173;

export default defineConfig({
    testDir: 'tests',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    workers: 8, // more than this is not faster with 16 threads: it is the processor that limits them
    reporter: 'list',
    // Generated shader code does not depend on the platform.
    snapshotPathTemplate: 'tests/snapshots/{arg}{ext}',
    use: {
        baseURL: `http://127.0.0.1:${port}`,
        channel: 'chrome',
        viewport: { width: 1280, height: 720 },
        launchOptions: {
            // Uses the graphics card if there is one, software WebGL otherwise.
            args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu',
                // Nothing of other servers is loaded. Aborting it with a route would be slower, and without the cache of the browser.
                '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'],
        },
    },
    // Everything has to work the same with any renderer.
    projects: [
        { name: 'ez', use: { renderer: 'ez' } },
        { name: 'three', use: { renderer: 'three' } },
        { name: 'nodes', use: { renderer: 'three-nodes', backend: 'webgl' } },
        // The same code in WebGPU. Without it three.js uses WebGL 2, so it is not an error.
        { name: 'nodes-webgpu', use: { renderer: 'three-nodes' }, testMatch: /(graphs|nodes|materials|previews|live_values|node_values|agent|export|restart|environment|postprocess|idle)\.spec/ },
    ],
    webServer: {
        command: 'node tests/server.mjs',
        env: { PORT: String(port) },
        url: `http://127.0.0.1:${port}/index.html`,
    },
});
