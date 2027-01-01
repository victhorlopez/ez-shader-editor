import { defineConfig } from '@playwright/test';

const port = Number(process.env.PORT) || 4173;

export default defineConfig({
    testDir: 'tests',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    workers: 4,
    reporter: 'list',
    // Generated shader code does not depend on the platform.
    snapshotPathTemplate: 'tests/snapshots/{arg}{ext}',
    use: {
        baseURL: `http://127.0.0.1:${port}`,
        channel: 'chrome',
        viewport: { width: 1280, height: 720 },
        launchOptions: {
            // Uses the graphics card if there is one, software WebGL otherwise.
            args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu'],
        },
    },
    // Everything has to work the same with any renderer.
    projects: [
        { name: 'ez', use: { renderer: 'ez' } },
        { name: 'three', use: { renderer: 'three' } },
        { name: 'nodes', use: { renderer: 'three-nodes', backend: 'webgl' } },
        // The same code in WebGPU. Without it three.js uses WebGL 2, so it is not an error.
        { name: 'nodes-webgpu', use: { renderer: 'three-nodes' }, testMatch: /(graphs|nodes|materials|previews|live_values|node_values|agent|export|environment)\.spec/ },
    ],
    webServer: {
        command: 'node tests/server.mjs',
        env: { PORT: String(port) },
        url: `http://127.0.0.1:${port}/index.html`,
    },
});
