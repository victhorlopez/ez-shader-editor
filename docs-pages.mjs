// The documentation, nodeshaders.com/docs/: a page for each node, from what the editor knows of it, and the guides of docs/*.md.
// npm run build writes it in docs-html/, that is not in git. Do not edit it there:
//
//   a node     its text is in src/litegraph/node_help.js of ez-node-shaderlib, and the rest is read from the node itself
//   a guide    docs/*.md, and its name in GUIDES
//   examples   graphs/catalog/list.json, the pages find which nodes they use
//
// Only this: npm run docs. To see it: node tests/server.mjs, and http://127.0.0.1:4173/docs/
import fs from 'node:fs';
import { Marked } from 'marked';
import { readCatalog } from './catalog.mjs';
import { readNodes } from './docs-pages/nodes.mjs';
import { escape, getGraph, getId, getImage, getTitle } from './materials-page.mjs';

const site = 'https://nodeshaders.com';
const root = new URL('./', import.meta.url);
const output = new URL('docs-html/', root);

// The ones that are seen in the menu, in order
export const GUIDES = [
    { name: 'start', about: 'Make a first material, and use it in three.js.' },
    { name: 'editor', about: 'Patterns, water, volumes, materials inside other graphs, and how to save and share.' },
    { name: 'exporting', about: 'Node materials, GLSL, React Three Fiber, scenes, .glb models and post-processes.' },
    { name: 'agents', about: 'Let ChatGPT, Claude or another agent build the graph that is open.' },
    { name: 'development', about: 'How the editor is made, and how to build, change and test it.' },
];

// In the order of the pages. The build stops if a new category is not here
const CATEGORIES = {
    core: 'What every material ends in.',
    procedural: 'Patterns, water, volumes and other things that are calculated, without images.',
    texture: 'Images on the surface.',
    color: 'To change colors.',
    math: 'Operations with numbers and vectors, to combine and shape everything else.',
    coordinates: 'Where things are: texture coordinates, positions, normals and the camera.',
    constants: 'Values that are written by hand, and time.',
    materials: 'Whole materials as a node, and how to mix them.',
    postprocess: 'The image of the whole scene, and the effects over it.',
    tools: 'To keep a graph tidy.',
};

const MAX_EXAMPLES = 12;

// The same words that the tables and the search use
const KINDS = { 'material': 'materials', 'postprocess': 'post-processes', 'material postprocess': 'materials and post-processes' };

const addDot = (text) => (/[.!?:]$/.test(text) ? text : `${text}.`);
const strip = (html) => html.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39);/g, (all, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[name]).replace(/\s+/g, ' ').trim();
const shorten = (text, length) => (text.length <= length ? text : `${text.slice(0, text.lastIndexOf(' ', length - 1))}…`);

function groupNodes(nodes) {
    const unknown = nodes.find(({ category }) => !CATEGORIES[category]);
    if (unknown) throw new Error(`docs-pages.mjs: write what the category "${unknown.category}" is for in CATEGORIES`);
    return Object.keys(CATEGORIES).map((category) => ({ category, nodes: nodes.filter((node) => node.category === category).sort((a, b) => a.title.localeCompare(b.title, 'en')) }))
        .filter(({ nodes }) => nodes.length);
}

// {type of node: [example]}, the smallest graphs first, because they are easier to understand
function findExamples(catalog) {
    const found = {};
    const graphs = catalog.map((example) => {
        const graph = JSON.parse(fs.readFileSync(new URL(`graphs/${example.name.toLowerCase()}.json`, root), 'utf8'));
        const nodes = [...graph.nodes, ...(example.graphs.length > 1 ? graph.post_process.nodes : [])];
        return { example, count: nodes.length, types: new Set(nodes.map(({ type }) => type)) };
    });
    for (const { example, types } of graphs.sort((a, b) => a.count - b.count)) for (const type of types) (found[type] ??= []).push(example);
    return found;
}

// ---- The texts

// The names of nodes and examples are links. In the texts of the nodes some are without `code`: only the ones that can't be another word
function createLinker(nodes, catalog) {
    const pages = new Map(nodes.map(({ title, page }) => [title, `/docs/${page}`]));
    const examples = new Map(catalog.map((example) => [example.name, `/editor/${getGraph(example)}`]));
    const clear = new RegExp(`\\b(${nodes.map(({ title }) => title).filter((title) => /^[A-Z].*[A-Z]/.test(title)).join('|')})\\b`, 'g');
    const link = (name, html, skip) => {
        const address = !skip?.has(name) && (pages.get(name) || examples.get(name));
        return address ? `<a href="${address}">${html}</a>` : html;
    };
    return {
        code: (name, skip) => link(name, `<code>${escape(name)}</code>`, skip),
        // a text of node_help.js. `skip` has the names that mean something else there
        text: (text, skip) => text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? link(part, `<code>${escape(part)}</code>`, skip)
            : escape(part).replace(clear, (name) => link(name, name, skip)))).join(''),
    };
}

function readGuide({ name, about }, linker) {
    const sections = []; // {id, title}
    const ids = new Set();
    const marked = new Marked({
        renderer: {
            heading({ tokens, depth }) {
                const html = this.parser.parseInline(tokens);
                if (depth === 1) return ''; // the page writes it
                const title = strip(html);
                const id = getId(title).replace(/^-|-$/g, '');
                if (ids.has(id)) throw new Error(`docs/${name}.md: "${title}" is repeated`);
                ids.add(id);
                if (depth === 2) sections.push({ id, title });
                return `<h${depth} id="${id}">${html}</h${depth}>\n`;
            },
            codespan: ({ text }) => linker.code(text),
            link({ href, tokens }) {
                const [, page, hash = ''] = href.match(/^([\w-]+)\.md(#.*)?$/) || [];
                const address = !page ? href : GUIDES.some((guide) => guide.name === page) ? `/docs/${page}.html${hash}`
                    : `https://github.com/nodeshaders/ez-shader-editor/blob/master/docs/${page}.md${hash}`;
                return `<a href="${escape(address)}">${this.parser.parseInline(tokens)}</a>`;
            },
        },
    });
    const text = fs.readFileSync(new URL(`docs/${name}.md`, root), 'utf8').replaceAll('\r\n', '\n');
    const title = text.match(/^# (.+)$/m)?.[1];
    if (!title) throw new Error(`docs/${name}.md has no title`);
    return { name, about, title, page: `${name}.html`, html: marked.parse(text), sections };
}

// ---- The pages

function writePage({ page, title, description, content, menu }) {
    const address = `${site}/docs/${page.replace(/index\.html$/, '')}`;
    return `<!DOCTYPE html>
<!-- Made by npm run build, see docs-pages.mjs -->
<html lang="en" prefix="og: http://ogp.me/ns#">
<head>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1"/>
    <title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}"/>
    <link rel="canonical" href="${address}"/>
    <meta property="og:title" content="${escape(title)}"/>
    <meta property="og:description" content="${escape(description)}"/>
    <meta property="og:image" content="${site}/editor/img/demo.jpg"/>
    <meta property="og:type" content="website"/>
    <meta property="og:url" content="${address}"/>
    <link rel="stylesheet" href="/docs/docs.css"/>
    <script type="module" src="/docs/docs.js"></script>

    <script async src="https://www.googletagmanager.com/gtag/js?id=G-TDDP7WC326"></script>
    <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-TDDP7WC326');
    </script>
</head>
<body>
<header>
    <a class="menu-button" href="#menu">Menu</a>
    <a class="home" href="/docs/">Docs</a>
    <div id="search" role="search" hidden>
        <input type="search" placeholder="Search nodes and guides" aria-label="Search nodes and guides" autocomplete="off"/>
        <ul id="results" hidden></ul>
    </div>
    <a class="gallery" href="/">Gallery</a>
    <a class="open" href="/editor/">Open the editor</a>
</header>
<div class="columns">
<nav id="menu" aria-label="Documentation">
<a class="close" href="#">Close</a>
${menu(page)}
</nav>
<main>
${content}
</main>
</div>
</body>
</html>
`;
}

const createMenu = (guides, groups) => (page) => {
    const link = (address, text) => `<a href="/docs/${address.replace(/index\.html$/, '')}"${address === page ? ' aria-current="page"' : ''}>${escape(text)}</a>`;
    return `<h2>Guides</h2>
${guides.map((guide) => link(guide.page, guide.title)).join('\n')}
<h2>Nodes</h2>
${link('nodes/index.html', 'All the nodes')}
${groups.map(({ category, nodes }) => `<details${nodes.some((node) => node.page === page) ? ' open' : ''}><summary>${category}</summary>
${nodes.map((node) => link(node.page, node.title)).join('\n')}
</details>`).join('\n')}`;
};

// The names of the columns are also in each cell, for the phones, where a row is a block
const writeTable = (id, title, columns, rows) => (!rows.length ? '' : `
<h2 id="${id}">${title}</h2>
<table>
<thead><tr>${columns.map((column) => `<th scope="col">${column}</th>`).join('')}</tr></thead>
<tbody>
${rows.map((cells) => `<tr>${cells.map((cell, i) => (i ? `<td data-name="${columns[i]}">${cell}</td>` : `<th scope="row">${cell}</th>`)).join('')}</tr>`).join('\n')}
</tbody>
</table>`);

function writeValue(value) {
    if (value === '' || value === undefined) return '';
    const color = typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value) ? `<i class="color" style="background:${value}"></i>` : '';
    return `${color}<code>${escape(typeof value === 'object' ? JSON.stringify(value) : String(value))}</code>`;
}

function writeNode(node, examples, linker) {
    const { title, category, what, use, inputs, outputs, properties, kinds } = node;
    // `Color` can be a choice of this node, and not the node with that name
    const skip = new Set([title, ...[...inputs, ...outputs, ...properties].map(({ name }) => name), ...properties.flatMap(({ choices }) => choices || []).map(String)]);
    const text = (value) => (value ? addDot(linker.text(value, skip)) : '');
    const getAbout = ({ name, about }) => {
        const first = name.replace(/_[2-9]$/, '_1');
        return about || first === name ? text(about) : `The same as <code>${first}</code>.`;
    };
    const getValues = ({ min, max, choices }) => (choices ? choices.map((choice) => `<code>${escape(String(choice))}</code>`).join(', ')
        : min !== undefined && max !== undefined ? `${min} to ${max}` : min !== undefined ? `from ${min}` : max !== undefined ? `up to ${max}` : '');
    const shown = examples.slice(0, MAX_EXAMPLES);
    return `<p class="path"><a href="/docs/nodes/">Nodes</a> / <a href="/docs/nodes/#${category}">${category}</a></p>
<h1>${title}</h1>
<p class="what">${text(what)}</p>
<p>${text(use)}</p>
<p class="kinds">Works in <b>${KINDS[kinds.join(' ')]}</b>.</p>
${writeTable('inputs', 'Inputs', ['Name', 'Type', 'What it is'], inputs.map((input) => [escape(input.name), `<code>${escape(input.takes)}</code>${input.required ? ' <span class="required">required</span>' : ''}`, text(input.about)]))}
${writeTable('outputs', 'Outputs', ['Name', 'Type', 'What it is'], outputs.map((output) => [escape(output.name), `<code>${escape(output.gives)}</code>`, text(output.about)]))}
${writeTable('properties', 'Properties', ['Name', 'Default', 'Values', 'What it is'], properties.map((property) => [escape(property.name), writeValue(property.default), getValues(property), getAbout(property)]))}
${shown.length ? `
<h2 id="examples">Examples that use it</h2>
<p>${examples.length > shown.length ? `${examples.length} examples use ${title}. These are the ones with the fewest nodes. ` : ''}Each one opens in the editor.</p>
<ul class="examples">
${shown.map((example) => `<li><a href="/editor/${getGraph(example)}"><img src="/editor/${getImage(example)}" width="128" height="128" loading="lazy" alt=""/>${escape(getTitle(example))}</a></li>`).join('\n')}
</ul>` : ''}`;
}

const writeIndex = (groups, linker, count) => `<h1>Nodes</h1>
<p class="what">The ${count} nodes of the editor, with their inputs, outputs, properties and the examples that use them.</p>
<p class="jump">${groups.map(({ category }) => `<a href="#${category}">${category}</a>`).join(' ')}</p>
${groups.map(({ category, nodes }) => `<h2 id="${category}">${category}</h2>
<p>${CATEGORIES[category]}</p>
<dl class="nodes">
${nodes.map((node) => `<div><dt><a href="/docs/${node.page}">${node.title}</a></dt><dd>${escape(addDot(node.what)).replace(/`([^`]+)`/g, '<code>$1</code>')}</dd></div>`).join('\n')}
</dl>`).join('\n')}`;

const writeGuide = ({ title, html, sections }) => `<h1>${escape(title)}</h1>
${sections.length > 2 ? `<ul class="sections">
${sections.map((section) => `<li><a href="#${section.id}">${escape(section.title)}</a></li>`).join('\n')}
</ul>` : ''}
${html}`;

const writeHome = (guides, groups, count) => `<h1>Documentation</h1>
<p class="what">How to make materials for three.js with nodes, in the browser.</p>
<h2 id="guides">Guides</h2>
<ul class="cards">
${guides.map(({ page, title, about }) => `<li><a href="/docs/${page}"><b>${escape(title)}</b>${escape(about)}</a></li>`).join('\n')}
</ul>
<h2 id="nodes">Nodes</h2>
<p>There are <a href="/docs/nodes/">${count} nodes</a>, and each one has its page.</p>
<ul class="cards">
${groups.map(({ category, nodes }) => `<li><a href="/docs/nodes/#${category}"><b>${category}</b>${escape(CATEGORIES[category])} ${nodes.length} ${nodes.length > 1 ? 'nodes' : 'node'}.</a></li>`).join('\n')}
</ul>
<h2 id="examples">Examples</h2>
<p>The <a href="/editor/materials.html">materials that you can make</a> open in the editor, to see how they are made.</p>`;

// What docs.js looks in: [address, title, where it is, text]
const writeSearch = (guides, nodes) => JSON.stringify([
    ...nodes.map(({ page, title, category, what, use }) => [`/docs/${page}`, title, category, `${addDot(what)} ${use}`.replaceAll('`', '')]),
    ...guides.flatMap(({ page, title, html, about }) => html.split(/(?=<h2 )/).map((part) => {
        const [, id, heading] = part.match(/^<h2 id="([^"]+)">(.*?)<\/h2>/) || [];
        return [`/docs/${page}${id ? `#${id}` : ''}`, id ? strip(heading) : title, id ? title : 'Guide', id ? strip(part.slice(part.indexOf('</h2>'))) : `${about} ${strip(part)}`];
    })),
]);

export async function writeDocs() {
    const catalog = readCatalog();
    const nodes = await readNodes();
    const groups = groupNodes(nodes);
    const linker = createLinker(nodes, catalog);
    const guides = GUIDES.map((guide) => readGuide(guide, linker));
    const examples = findExamples(catalog);
    const menu = createMenu(guides, groups);

    const pages = [
        { page: 'index.html', title: 'Documentation of the Node Based Shader Editor for three.js', description: 'How to make three.js materials with nodes: guides, and the inputs, outputs and properties of every node.', content: writeHome(guides, groups, nodes.length) },
        { page: 'nodes/index.html', title: 'Nodes – Node Based Shader Editor for three.js', description: `The ${nodes.length} nodes to make three.js materials and post-processes: noise, patterns, water, volumes, textures, math and more.`, content: writeIndex(groups, linker, nodes.length) },
        ...guides.map((guide) => ({ page: guide.page, title: `${guide.title} – Node Based Shader Editor for three.js`, description: guide.about, content: writeGuide(guide) })),
        ...nodes.map((node) => ({
            page: node.page, title: `${node.title} node – Node Based Shader Editor for three.js`,
            description: shorten(`${addDot(node.what)} ${addDot(node.use)}`.replaceAll('`', ''), 160), content: writeNode(node, examples[node.type] || [], linker),
        })),
    ];
    const repeated = pages.find(({ page }, i) => pages.findIndex((other) => other.page === page) !== i);
    if (repeated) throw new Error(`docs-pages.mjs: two pages are ${repeated.page}`);

    fs.rmSync(output, { recursive: true, force: true }); // the pages of what is not there any more
    fs.mkdirSync(new URL('nodes/', output), { recursive: true });
    for (const page of pages) fs.writeFileSync(new URL(page.page, output), writePage({ ...page, menu }));
    for (const file of ['docs.css', 'docs.js']) fs.copyFileSync(new URL(`docs-pages/${file}`, root), new URL(file, output));
    fs.writeFileSync(new URL('search.json', output), writeSearch(guides, nodes));
    fs.writeFileSync(new URL('sitemap.xml', output), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(({ page }) => `    <url><loc>${site}/docs/${page.replace(/index\.html$/, '')}</loc></url>`).join('\n')}
</urlset>
`);
    return pages.length;
}

if (import.meta.main) console.log(`built   docs-html, ${await writeDocs()} pages`);
