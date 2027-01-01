// What the picker of examples shows, from graphs/catalog/catalog.json

const unique = (values) => [...new Set(values)];

export const getCategories = (examples) => unique(examples.map(({ category }) => category)).sort();
export const getTypes = (examples) => unique(examples.map(({ material }) => material)).sort();

// Every word has to be the start of one of its words, so "car" does not find "scarf"
export function findExamples(examples, { text = '', category = '', material = '' }) {
    const split = (text) => text.toLowerCase().split(/[\s_&,]+/).filter(Boolean);
    const wanted = split(text);
    return examples.filter((example) => {
        if (category && example.category !== category) return false;
        if (material && example.material !== material) return false;
        const words = split([example.name, example.category, example.material, ...example.features, ...example.tags].join(' '));
        return wanted.every((start) => words.some((word) => word.startsWith(start)));
    });
}
