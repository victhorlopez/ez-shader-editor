// Gives a file of files.js to the person: {name, url}
export function saveFile({ name, url }) {
    const link = document.createElement('a');
    link.download = name;
    link.href = url;
    link.click();
    if (url.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(url), 60000);
}
