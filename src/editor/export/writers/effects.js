// The post-processes of an export: how they are called in its code

// A name of a person as a part of the one of a function, like chromatic_aberration: ChromaticAberration
const toIdentifier = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1)).join('').replace(/^\d+/, '').slice(0, 40);

// The name of its images in textures.js
export const describeEffect = ({ file }) => ({ urls_name: `${file.create.replace(/^create./, (start) => start.at(-1).toLowerCase())}_urls` });

/**
 * The ones of a scene, each one in its own file. They are all in the same page, and in only one file with the choice `single`, so nothing
 * of them can have the same name: also not as what is in the other files, like createRenderer, so all of them end in Effect.
 *
 * @param {Array} effects [{name, shader, exportFile}]
 * @return {Array} [{name, shader, file, path, urls_name}]
 */
export function createEffects(effects) {
    const used = new Set();
    return effects.map(({ name, shader, exportFile }) => {
        const base = `${toIdentifier(name)}Effect`;
        let id = base;
        for (let i = 2; used.has(id.toLowerCase()); ++i) id = `${base}${i}`;
        used.add(id.toLowerCase());
        const file = exportFile({ name: id, is_part: true });
        return { name, shader, file, path: `effects/${file.name}`, ...describeEffect({ file }) };
    });
}
