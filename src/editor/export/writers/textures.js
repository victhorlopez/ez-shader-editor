import { clean } from '../assets.js';

const write = (urls, is_cube, indent) => is_cube ? `[\n${urls.map((url) => `${indent}    ${url},\n`).join('')}${indent}]` : urls[0];

/**
 * textures.js: the addresses of the images, by uniform
 *
 * @param {Array} sources [{shader, name}], name is the one of the addresses in the code. Without it they are the ones of the material
 * @return {Promise<Object>} text, or null if there is nothing to write, has_environment, if it could be read, and is_hdr, if it is a .hdr and not six images
 */
export async function writeTextures(sources, renderer, assets, { images, environment }) {
    const parts = [];
    for (const { shader, name: urls_name = 'urls' } of sources) {
        if (!shader.samplers.length) continue;
        if (renderer.texture_loader) parts.push(renderer.texture_loader);
        const lines = [];
        for (const { uniform, name, cube } of shader.samplers) {
            const urls = images ? await assets.addImage(name, cube) : null;
            lines.push(urls ? `    ${uniform}: ${write(urls, cube, '    ')},\n`
                : `    // ${uniform}: ${cube ? '[px, nx, py, ny, pz, nz]' : "'...'"}, // ${clean(name)}, it is not included\n`);
        }
        parts.push(`// The images of the ${urls_name === 'urls' ? 'material, for loadTextures' : 'post-process'}\nexport const ${urls_name} = {\n${lines.join('')}};\n`);
    }
    const hdr = environment && renderer.has_lighting ? await assets.addHdr() : null;
    const urls = hdr || (environment ? await assets.addImage('cube_default', true) : null);
    if (urls) parts.push(`export const environment_urls = ${write(urls, true, '')};\n`);
    return { text: parts.length ? parts.join('\n') : null, has_environment: !!urls, is_hdr: !!hdr };
}

// How the material is made with its images: {imports, call, has_textures}
export function describeMaterial({ shader, file, renderer }) {
    if (!shader.samplers.length) return { imports: [`import { createMaterial } from './${file.name}';`], has_textures: false };
    return {
        imports: renderer.texture_loader
            ? [`import { createMaterial } from './${file.name}';`, "import { loadTextures, urls } from './textures.js';"]
            : [`import { createMaterial, loadTextures } from './${file.name}';`, "import { urls } from './textures.js';"],
        has_textures: true,
    };
}
