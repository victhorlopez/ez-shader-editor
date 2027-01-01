// Describes what can be edited of an object, without saying how it is drawn.
//
//   name      property of the object
//   type      number, string, boolean, function, choice or color
//   value     the one it had when it was described: the step of the numbers depends on it
//   min, max  of the numbers that have both
//   choices   of the choices
//   callback  method of the node to call after a change
//   reload    the list of properties can be another one after a change

export function describe(object, name, { min, max, choices, color, callback, reload } = {}) {
    const value = object[name];
    const type = choices ? 'choice' : color ? 'color' : typeof value;
    return { name, type, value, min, max, choices, callback, reload: !!reload };
}

export function describeNode(node) {
    const rows = [];
    for (const name in node.properties) {
        const options = node.options?.[name] || {};
        if (options.hidden || !Object.hasOwn(node.properties, name)) continue;
        rows.push(describe(node.properties, name, {
            min: options.min,
            max: options.max,
            choices: options.multichoice,
            color: name === 'color' || options.is_color,
            callback: options.callback,
            reload: options.reloadonchange,
        }));
    }
    return rows;
}
