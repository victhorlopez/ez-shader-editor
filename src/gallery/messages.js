// What people read: the errors of the backend, and the licenses

const errors = {
    sign_in: 'Sign in to do this.',
    offline: 'The gallery does not answer. Try again in a moment.',
    not_found: 'This material is not here anymore.',
    not_allowed: 'You can’t do this.',
    own_material: 'You can’t like your own material.',
    parent_not_found: 'The material that it comes from is not in the gallery anymore.',
    license_of_parent: 'It is a remix, so it needs the same license as the material that it comes from.',
    bad_title: 'It needs a title, with no more than 80 letters.',
    bad_description: 'The description is too long.',
    bad_category: 'Choose a category.',
    bad_tags: 'There can be 8 tags of 30 letters, without symbols.',
    empty_graph: 'The graph is empty.',
    not_a_graph: 'This is not a graph.',
    graph_too_big: 'The graph is too big for the gallery.',
    too_many_nodes: 'The graph has too many nodes for the gallery.',
    has_files: 'The graph has images or models of your own, and the gallery can only have the ones of the editor.',
    no_image: 'The image was not uploaded. Try again.',
    name_taken: 'Somebody already has this name.',
    bad_name: 'A name has from 3 to 30 letters without accents, numbers, - or _, and starts with a letter or a number.',
};

const getTime = (date) => {
    const minutes = Math.max(1, Math.ceil((new Date(date) - Date.now()) / 60000));
    return minutes < 90 ? `${minutes} minutes` : `${Math.ceil(minutes / 60)} hours`;
};

export function explain({ code, details }) {
    if (code === 'limit') return `That is a lot for one day. You can do it again in ${getTime(details)}.`;
    return errors[code] || 'Something went wrong. Try again in a moment.';
}

export const licenses = {
    'CC-BY-4.0': { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/', help: 'You can use it and change it, also to sell, if you name its author.' },
    'CC0-1.0': { label: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/', help: 'You can use it and change it without conditions.' },
    'MIT': { label: 'MIT', url: 'https://opensource.org/license/mit', help: 'You can use it and change it, also to sell, if you keep the name of its author and the license.' },
};

export const formatDate = (date) => new Date(date).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' });
