// The search, and the place of the menu. The pages also work without this.
const MAX_RESULTS = 12;
const box = document.getElementById('search');
const input = box.querySelector('input');
const list = document.getElementById('results');
let entries;

// It is only downloaded when someone searches
const load = () => (entries ??= fetch('/docs/search.json').then((response) => response.json()).catch((error) => { entries = null; throw error; }));

// In the name is better than in the text, and all the words have to be somewhere
function getScore([, title, where, text], words) {
    const name = title.toLowerCase();
    const rest = `${where} ${text}`.toLowerCase();
    let score = 0;
    for (const word of words) {
        if (name === word) score += 100;
        else if (name.startsWith(word)) score += 40;
        else if (name.includes(word)) score += 20;
        else if (rest.includes(word)) score += 1;
        else return 0;
    }
    return score;
}

function createResult([address, title, where, text]) {
    const item = document.createElement('li');
    const link = item.appendChild(document.createElement('a'));
    link.href = address;
    for (const [tag, value] of [['b', title], ['small', where], ['span', text]]) link.appendChild(document.createElement(tag)).textContent = value;
    return item;
}

async function search() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    list.hidden = !words.length;
    if (!words.length) return;
    let found;
    try {
        found = await load();
    } catch {
        list.replaceChildren(Object.assign(document.createElement('li'), { className: 'none', textContent: 'The search could not be loaded' }));
        return;
    }
    if (words.join() !== input.value.toLowerCase().split(/\s+/).filter(Boolean).join()) return; // something else was written
    const results = found.map((entry) => [getScore(entry, words), entry]).filter(([score]) => score).sort(([a], [b]) => b - a).slice(0, MAX_RESULTS);
    list.replaceChildren(...(results.length ? results.map(([, entry]) => createResult(entry))
        : [Object.assign(document.createElement('li'), { className: 'none', textContent: 'Nothing was found' })]));
}

box.hidden = false;
input.addEventListener('input', search);
input.addEventListener('focus', search);
box.addEventListener('keydown', (event) => {
    const links = [...list.querySelectorAll('a')];
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === 'Escape') {
        list.hidden = true;
        input.blur();
    } else if (event.key === 'Enter' && event.target === input) {
        links[0]?.click();
    } else if (step && !list.hidden) {
        event.preventDefault();
        (links[links.indexOf(document.activeElement) + step] || input).focus();
    }
});
document.addEventListener('pointerdown', ({ target }) => { if (!box.contains(target)) list.hidden = true; });
list.addEventListener('click', () => { list.hidden = true; }); // it can be in this same page

const menu = document.getElementById('menu');
const current = menu.querySelector('[aria-current]');
if (current) menu.scrollTop = current.offsetTop - menu.clientHeight / 2;
