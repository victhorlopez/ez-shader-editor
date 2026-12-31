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
            args: ['--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
        },
    },
    // Everything has to work the same with any renderer.
    projects: ['ez', 'three'].map((renderer) => ({ name: renderer, use: { renderer } })),
    webServer: {
        command: 'node tests/server.mjs',
        env: { PORT: String(port) },
        url: `http://127.0.0.1:${port}/index.html`,
    },
});
