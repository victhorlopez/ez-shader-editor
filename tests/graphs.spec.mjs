// Every saved graph must load completely and generate the same, valid shader.
import fs from 'node:fs';
import { test, expect } from './editor.mjs';

const folder = new URL('../graphs/', import.meta.url);

// Files that are already broken in v1.0_tfg. None is in the Load menu.
// If one gets fixed its test reports it, and it can leave this list.
const oldNodes = 'uses node types that no longer exist';
const knownIssues = {
    'animated_strips.json': oldNodes,
    'complex.json': oldNodes,
    'material1.json': oldNodes,
    'simple_smoothstep.json': oldNodes,
    'strips.json': oldNodes,
    'terrain.json': oldNodes,
    'material2.json': 'uses textures that are not in the repo',
};

for (const file of fs.readdirSync(folder).filter((name) => name.endsWith('.json'))) {
    test(`graph ${file}`, async ({ editor, page, renderer }) => {
        test.fail(file in knownIssues, knownIssues[file]);
        const saved = JSON.parse(fs.readFileSync(new URL(file, folder), 'utf8'));
        await editor.open(file, file in knownIssues ? 3000 : undefined);

        expect(await editor.nodeTypes()).toEqual(saved.nodes.map((node) => node.type).sort());
        // Nodes of an unknown type are replaced by an empty one, to not lose them when saving.
        expect(await page.evaluate(() => testGraph._nodes.filter((node) => node.has_errors).map((node) => node.type))).toEqual([]);
        const shader = await editor.expectCompiled();
        // Each renderer has its own version of the code
        const name = (renderer === 'ez' ? '' : `${renderer}-`) + file.replace('.json', '');
        if (renderer === 'three-nodes') {
            expect(shader.fragment).toMatchSnapshot(`${name}.js`);
        } else {
            expect(shader.vertex).toMatchSnapshot(`${name}.vert`);
            expect(shader.fragment).toMatchSnapshot(`${name}.frag`);
        }

        // Saving and loading again must not change the result.
        await page.evaluate(() => testGraph.configure(JSON.parse(JSON.stringify(testGraph.serialize()))));
        await editor.apply();
        expect(await editor.expectCompiled()).toEqual(shader);
    });
}
