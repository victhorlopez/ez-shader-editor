/**
 * index.html
 *
 *   entry          the file with the code, or
 *   script         the code itself
 *   three_version  if three.js comes from a CDN. Without it, it is in node_modules
 */
export function writePage({ entry, script, three_version }) {
    const url = `https://cdn.jsdelivr.net/npm/three@${three_version}`;
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Made with ez-shader-editor</title>
    <style>
        html, body, #root { height: 100%; margin: 0; }
        body { overflow: hidden; background: #333; }
        canvas { display: block; }
    </style>
${three_version ? `    <script type="importmap">
    { "imports": {
        "three": "${url}/build/three.module.js",
        "three/webgpu": "${url}/build/three.webgpu.js",
        "three/tsl": "${url}/build/three.tsl.js",
        "three/addons/": "${url}/examples/jsm/"
    } }
    </script>
` : ''}</head>
<body>
    <div id="root"></div>
${script ? `    <script type="module">
${script.replace(/<(\/script|!--)/gi, '<\\$1')}
    </script>` : `${three_version ? '    <!-- Browsers do not load modules from a file: open it with a local server, like: npx serve -->\n' : ''}    <script type="module" src="./${entry}"></script>`}
</body>
</html>
`;
}

export function writePackage(dependencies, development) {
    return `${JSON.stringify({
        name: 'ez-shader-export',
        private: true,
        type: 'module',
        scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
        dependencies,
        devDependencies: { vite: '^8.4.6', ...development },
    }, null, 2)}\n`;
}
