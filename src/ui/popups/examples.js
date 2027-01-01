// What the picker of examples shows, from graphs/catalog/catalog.json

const unique = (values) => [...new Set(values)];

export const getCategories = (examples) => unique(examples.map(({ category }) => category)).sort();
export const getTypes = (examples) => unique(examples.map(({ material }) => material)).sort();

const split = (text) => text.toLowerCase().split(/[\s_&,]+/).filter(Boolean);
const hasWords = (text, wanted) => split(wanted).every((start) => split(text).some((word) => word.startsWith(start)));

// Every word has to be the start of one of its words, so "car" does not find "scarf"
export function findExamples(examples, { text = '', category = '', material = '' }) {
    return examples.filter((example) => {
        if (category && example.category !== category) return false;
        if (material && example.material !== material) return false;
        return hasWords([example.name, example.category, example.material, ...example.features, ...example.tags].join(' '), text);
    });
}

// The same for the graphs of the person, that only have a name
export const findSaved = (graphs, text) => graphs.filter(({ name }) => hasWords(name, text));
