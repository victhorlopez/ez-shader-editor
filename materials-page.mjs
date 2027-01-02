// The materials that can be made, from the examples of catalog.mjs: materials.html, that is the page for the search engines,
// and their list in README.md. npm run build writes both, so they always have all the examples.
import { CATEGORIES } from './catalog.mjs';

const site = 'https://nodeshaders.com/editor/';

const INTRO = {
    'Metal': 'Metals reflect the environment, tinted with their color. What changes from one to another is mostly the color, the roughness and the wear.',
    'Glass & liquid': 'Glass, water and seas, with refraction, foam and waves.',
    'Stone & ground': 'Bricks, marble, lava and gems.',
    'Fabric': 'Cloth with soft edges, made with the sheen of the Physical material or of Subsurface.',
    'Paint & plastic': 'Smooth surfaces, many of them with a clear coat.',
    'Organic': 'Skin, hair, wood and plants.',
    'Stylized': 'Materials that do not try to look real: patterns, outlines of light and science fiction.',
    'Effects': 'Animated effects for games and scenes, like fire, holograms and energy.',
    'Post-process': 'Effects for the image of the whole scene. Each one can be used alone or together with a material.',
};

export const TYPES = {
    Standard: 'for most surfaces, with metalness and roughness',
    Physical: 'adds clear coat, sheen, transmission and anisotropy, for car paint, fabric, glass or hair',
    Subsurface: 'for what lets some light through, like skin, leaves or cloth',
    Phong: 'simple highlights, cheaper than Standard',
    Lambert: 'matte surfaces without highlights, the cheapest one with light',
    Toon: 'light in flat steps, like a cartoon',
    Basic: 'without light, for effects that shine by themselves',
};

export const escape = (text) => text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
export const getTitle = ({ name }) => name.replaceAll('_', ' ');
export const getId = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const getGraph = ({ name }) => `?graph=${name.toLowerCase()}.json`;
export const getImage = ({ name }) => `graphs/thumbs/${name.toLowerCase()}.webp`;
const getAlt = (example) => `${getTitle(example)} ${example.kind === 'postprocess' ? 'post-process' : 'material'}`;

const getGroups = (catalog) => CATEGORIES
    .map((category) => ({ category, examples: catalog.filter((example) => example.category === category) }))
    .filter(({ examples }) => examples.length);

export function writePage(catalog) {
    const title = 'Three.js materials made with nodes: metal, glass, water, fabric and more';
    const description = `${catalog.length} free three.js materials and effects to open, change and export as TSL, GLSL or React Three Fiber: gold, glass, water, marble, wood, velvet, lava, hair and more.`;
    const list = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: title,
        numberOfItems: catalog.length,
        itemListElement: getGroups(catalog).flatMap(({ examples }) => examples).map((example, i) => ({
            '@type': 'ListItem', position: i + 1, name: getTitle(example), url: `${site}materials.html#${getId(example.name)}`, image: site + getImage(example),
        })),
    };
    const sections = getGroups(catalog).map(({ category, examples }, i) => `
<section id="${getId(category)}">
<h2>${escape(category)}</h2>
<p>${escape(INTRO[category])}</p>
<ul class="materials">
${examples.map((example) => `    <li id="${getId(example.name)}">
        <a href="./${getGraph(example)}"><img src="${getImage(example)}" width="256" height="256"${i ? ' loading="lazy"' : ''} alt="${escape(getAlt(example))}"/></a>
        <h3><a href="./${getGraph(example)}">${escape(getTitle(example))}</a></h3>
        <p>${escape(example.description)}</p>
    </li>`).join('\n')}
</ul>
</section>`).join('\n');

    return `<!DOCTYPE html>
<!-- Made by npm run build, see materials-page.mjs -->
<html lang="en" prefix="og: http://ogp.me/ns#">
<head>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1"/>
    <title>${title}</title>
    <meta name="description" content="${description}"/>
    <link rel="canonical" href="${site}materials.html"/>
    <meta property="og:title" content="${title}"/>
    <meta property="og:description" content="${description}"/>
    <meta property="og:image" content="${site}img/demo.jpg"/>
    <meta property="og:type" content="website"/>
    <meta property="og:url" content="${site}materials.html"/>
    <meta name="twitter:card" content="summary_large_image"/>
    <script type="application/ld+json">${JSON.stringify(list).replaceAll('<', '\\u003c')}</script>
    <style>
        body { max-width: 1000px; margin: 0 auto; padding: 24px 20px 60px; background: #222; color: #c0c8d5; font: 16px/1.6 Verdana, Arial, sans-serif; }
        h1, h2, h3 { color: #e5e6e7; line-height: 1.3; }
        h2 { margin-top: 48px; }
        h3 { margin: 10px 0 4px; font-size: 16px; }
        a { color: #5cb8e6; }
        nav a { display: inline-block; margin: 0 16px 8px 0; }
        .open { display: inline-block; padding: 8px 16px; border-radius: 4px; background: #1b6d94; color: #fff; text-decoration: none; }
        .materials { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(200px, 100%), 1fr)); gap: 28px 20px; margin: 0; padding: 0; list-style: none; }
        .materials img { display: block; width: 100%; height: auto; border-radius: 6px; }
        .materials p { margin: 0; font-size: 14px; }
    </style>

    <script async src="https://www.googletagmanager.com/gtag/js?id=G-TDDP7WC326"></script>
    <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-TDDP7WC326');
    </script>
</head>
<body>
<p><a class="open" href="./">Open the editor</a></p>

<main>
<h1>Materials you can make for three.js</h1>
<p>These ${catalog.length} materials and effects are made with the free <a href="about.html">node based shader editor</a>. Click one to open its graph in the browser, change it, and export it as a three.js node material (TSL), a GLSL shader or a React Three Fiber component. The post-processes, and materials with volumes or depth like Nebula, need the node material and not GLSL.</p>
<nav aria-label="Categories">
${getGroups(catalog).map(({ category }) => `    <a href="#${getId(category)}">${escape(category)}</a>`).join('\n')}
</nav>
${sections}

<section id="types">
<h2>Types of material</h2>
<p>Each material is one of the types of three.js, chosen in the Output node:</p>
<ul>
${Object.entries(TYPES).map(([name, text]) => `    <li><b>${name}</b>: ${text}.</li>`).join('\n')}
</ul>
</section>
</main>
</body>
</html>
`;
}

const START = '<!-- materials: made by npm run build, see materials-page.mjs -->';
const END = '<!-- /materials -->';

export function writeReadme(readme, catalog) {
    const text = readme.replaceAll('\r\n', '\n');
    const start = text.indexOf(START);
    const end = text.indexOf(END);
    if (start < 0 || end < start) throw new Error(`README.md needs the lines ${START} and ${END}`);
    const list = getGroups(catalog).map(({ category, examples }) => `### ${category}

${INTRO[category]}

${examples.map((example) => `<a href="${site}${getGraph(example)}"><img src="${getImage(example)}" width="96" height="96" alt="${escape(getAlt(example))}"></a>`).join('\n')}

${examples.map((example) => `- [${getTitle(example)}](${site}${getGraph(example)}): ${example.description}`).join('\n')}
`).join('\n');
    const types = `### Types of material

Each material is one of the types of three.js, chosen in the Output node:

${Object.entries(TYPES).map(([name, text]) => `- **${name}**: ${text}.`).join('\n')}
`;
    return `${text.slice(0, start)}${START}\n\n${list}\n${types}\n${text.slice(end)}`;
}
