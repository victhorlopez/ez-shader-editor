// Static file server for the tests. EDITOR_ROOT serves another copy of the editor.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(process.env.EDITOR_ROOT || fileURLToPath(new URL('..', import.meta.url)));
const types = {
    '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

http.createServer((request, response) => {
    let pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    // as in the site, where the editor is in /editor/ and its documentation next to it
    pathname = pathname.replace(/^\/editor\//, '/').replace(/^\/docs\//, '/docs-html/');
    const file = path.join(root, pathname);
    if (!file.startsWith(root + path.sep)) return response.writeHead(403).end();
    fs.readFile(file, (error, data) => {
        if (error) return response.writeHead(404).end();
        response.writeHead(200, { 'content-type': types[path.extname(file)] || 'text/plain' }).end(data);
    });
}).listen(Number(process.env.PORT) || 4173, '127.0.0.1');
