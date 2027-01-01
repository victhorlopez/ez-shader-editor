// Every saved graph must load completely and generate the same, valid shader.
import fs from 'node:fs';
import { test, expect, canDraw } from './editor.mjs';

const folder = new URL('../graphs/', import.meta.url);

for (const file of fs.readdirSync(folder).filter((name) => name.endsWith('.json'))) {
    test(`graph ${file}`, async ({ editor, page, renderer }) => {
        const saved = JSON.parse(fs.readFileSync(new URL(file, folder), 'utf8'));
        test.skip(!canDraw(renderer, file), 'only the node materials can draw it');
        await editor.open(file);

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
