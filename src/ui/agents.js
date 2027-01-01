// The agents that can use the editor and what has to be done with each one. None of this is known by src/agent.
// Without versions of the models: they change every few months.

export const ideas = [
    'Old stone with moss on the parts that look up',
    'Painted metal, with rust where the paint is broken',
    'Green glazed ceramic with fine cracks',
    'Lava that moves slowly between dark rocks',
    'Brushed gold with fingerprints',
];

// A link with a graph inside is not the address of the editor
export const getAddress = () => window.location.origin + window.location.pathname;

// It has the address, so it also works if the agent has not opened the editor yet
export const getRequest = (idea) => `Open the shader editor ${getAddress()} in your browser, if it is not open yet. ` +
    `With the tools that the page gives you (WebMCP), make this material: ${idea}. Look at the preview and improve it until it looks right.`;

// The browser of the agent is another window of Chrome, that the server opens
const server = { command: 'npx', args: ['-y', 'chrome-devtools-mcp@latest', '--categoryExperimentalWebmcp=true', '--chrome-arg=--enable-features=WebMCP'] };
const command = `shader-editor -- ${server.command} ${server.args.join(' ')}`;

const needs = 'Node.js and Chrome 150 or newer';
const own_window = 'A new Chrome window opens with the editor, and the agent works in that one. This window does not change.';

/**
 *   needs  what has to be installed
 *   steps  {text, copy, is_code, link: {label, url}}. `copy` is seen, and can be copied
 *   notes  what usually goes wrong
 */
export const getAgents = () => [
    {
        id: 'chatgpt',
        name: 'ChatGPT',
        needs: 'the ChatGPT app for Windows or Mac. The ChatGPT website can\'t do it',
        steps: [
            { text: 'In the app, start a chat in Work or Codex, and open its browser with Ctrl+Shift+B (Cmd+Shift+B on a Mac).' },
            { text: 'Open this address in that browser:', copy: getAddress() },
            { text: 'Ask for a material in the chat:', copy: getRequest(ideas[0]), link: { label: 'Write it in ChatGPT', url: `codex://new?prompt=${encodeURIComponent(getRequest(ideas[0]))}` } },
        ],
        notes: [
            'To check it, "Site tools" in the address bar of that browser has the tools of the editor.',
            'If the chat can\'t find the tools, update the app and choose a Sol or Terra model. Luna may not be able to use them.',
            'Enterprise and Edu workspaces may not have site tools.',
        ],
    },
    {
        id: 'claude',
        name: 'Claude Code',
        needs,
        steps: [
            { text: 'Run this once in a terminal. It gives Claude a browser that can use the editor:', copy: `claude mcp add --scope user ${command}`, is_code: true },
            { text: 'Start Claude Code again, with:', copy: 'claude', is_code: true },
            { text: 'Ask for a material:', copy: getRequest(ideas[0]) },
        ],
        notes: [own_window, 'If Claude can\'t find the tools, write /mcp in it: shader-editor has to be connected.'],
    },
    {
        id: 'codex',
        name: 'Codex CLI',
        needs,
        steps: [
            { text: 'Run this once in a terminal. It gives Codex a browser that can use the editor:', copy: `codex mcp add ${command}`, is_code: true },
            { text: 'Start Codex again, with:', copy: 'codex', is_code: true },
            { text: 'Ask for a material:', copy: getRequest(ideas[0]) },
        ],
        notes: [own_window, 'If Codex can\'t find the tools, write /mcp in it: shader-editor has to be in the list.'],
    },
    {
        id: 'other',
        name: 'Cursor and others',
        needs: `${needs}, and an agent that can use MCP servers`,
        steps: [
            { text: 'Add this server to the MCP settings of your agent. Some of them use another name for "mcpServers":', copy: JSON.stringify({ mcpServers: { 'shader-editor': server } }, null, 2), is_code: true },
            { text: 'Start the agent again, and ask for a material:', copy: getRequest(ideas[0]) },
        ],
        notes: [own_window],
    },
];
