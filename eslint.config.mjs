// Only what the build does not notice: a name that is not imported fails when its code runs, and not before.
import globals from 'globals';

export default [
    { ignores: ['js/editor.bundle.js', 'js/external/', 'libs/', 'test-results/', 'playwright-report/'] },
    {
        files: ['src/**/*.{js,jsx}', 'js/renderers/**/*.js'],
        languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
        rules: { 'no-undef': 'error' },
    },
    {
        files: ['js/renderers/ez.js'], // the only one that can use them
        languageOptions: { globals: { EZ: 'readonly', GL: 'readonly', gl: 'readonly' } },
    },
];
