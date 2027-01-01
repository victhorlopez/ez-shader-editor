// Of what goes inside of an element, in pixels: [width, height]
export function getSize(element) {
    const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(element);
    return [
        element.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight),
        element.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom),
    ];
}
