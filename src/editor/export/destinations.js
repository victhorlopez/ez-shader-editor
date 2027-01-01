/**
 * Where the files of an export go. To add another one, put it here.
 *
 *   label
 *   help         optional, what the person has to know before using it
 *   accepts      (format) => if it can be used with it
 *   options      optional, the ones that it needs, over the ones that were chosen
 *   send         (getExport, name) => promise. getExport() is a promise of {files}, with those options
 */
import { zip } from './zip.js';

const types = { html: 'text/html', js: 'text/javascript', jsx: 'text/javascript', json: 'application/json' };

const download = {
    label: 'Download',
    accepts: () => true,
    async send(getExport, name) {
        const { files } = await getExport();
        const [{ path, text, blob }] = files;
        const link = document.createElement('a');
        link.download = files.length > 1 ? `${name}.zip` : path;
        link.href = URL.createObjectURL(files.length > 1 ? await zip(files.map(({ path, text, blob }) => ({ path, blob: blob || new Blob([text]) })))
            : blob || new Blob([text], { type: types[path.split('.').pop()] || 'text/plain' }));
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    },
};

const STACKBLITZ_LIMIT = 8e6; // bytes, it answers with an error if there are more

// It gets a form, like the one of its SDK: https://developer.stackblitz.com/platform/api/post-api. It only takes text
const stackblitz = {
    label: 'Open in StackBlitz',
    help: 'StackBlitz runs the project in another page. It sends the code, the images and the mesh to stackblitz.com.',
    accepts: (format) => !!format.is_project,
    options: { vite: true, single: false, graph: false, is_inline: true },
    async send(getExport) {
        // now, because later the browser does not know that the person asked for it
        const page = window.open('about:blank', `stackblitz_${Date.now()}`);
        if (!page) throw new Error('The browser did not let the page open another one');
        try {
            const { files } = await getExport();
            const size = files.reduce((sum, { text }) => sum + text.length, 0);
            if (size > STACKBLITZ_LIMIT) throw new Error(`StackBlitz takes up to ${STACKBLITZ_LIMIT / 1e6} MB, and this project has ${(size / 1e6).toFixed(1)}`);
            const form = document.createElement('form');
            form.method = 'POST';
            form.action = 'https://stackblitz.com/run';
            form.enctype = 'multipart/form-data'; // the other kind only takes 4 MB
            form.target = page.name;
            const fields = { 'project[title]': 'Made with ez-shader-editor', 'project[template]': 'node' };
            for (const { path, text } of files) fields[`project[files][${path}]`] = text;
            for (const [name, value] of Object.entries(fields)) {
                const field = document.createElement('textarea'); // an input would lose the line breaks
                field.name = name;
                field.value = value;
                form.append(field);
            }
            form.hidden = true;
            document.body.append(form);
            form.submit();
            form.remove();
        } catch (error) {
            page.close();
            throw error;
        }
    },
};

export const destinations = { download, stackblitz };
