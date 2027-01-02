# Making materials with an AI agent

An agent, like ChatGPT or Claude, can make a material in the graph that is open. It uses the AI that the person already has, in its own chat, so the editor does not need a key or a server. The AI Agent button has the steps to connect each agent, and the Agent tab has ideas to copy and lists what the agent did, with an Undo.

It uses [WebMCP](https://developer.chrome.com/docs/ai/webmcp), with which a page gives tools to the agent of the browser:

 * ChatGPT: open the editor in the browser of its desktop app, with a Sol or Terra model, and ask for a material. Luna may not be able to use the tools of a page.
 * Claude Code: `claude mcp add --scope user shader-editor -- npx -y chrome-devtools-mcp@latest --categoryExperimentalWebmcp=true --chrome-arg=--enable-features=WebMCP`, start it again, and ask it to open the editor. It opens its own window of Chrome.
 * Codex CLI: the same with `codex mcp add shader-editor -- ...`, without `--scope user`.
 * Chrome: it is an experiment. The published editor already has the token of its origin trial, in `index.html`. A copy in another address needs its own, and for a local one there is `chrome://flags/#enable-webmcp-testing`.

The agent can read what each node does, change the graph, the light and the material, and see the result: `look_at_preview` describes the preview, and `look_at_nodes` the value of any node, to find in which step something goes wrong. The answers are text, with numbers and a small map of each image. The images are in the Agent tab, for the agents that can take a screenshot. `look_at_preview` can also look from another side, closer or with another mesh, and the person does not notice it.

`share_link` gives a link with the graph inside, and `save_graph` its file. When an agent opens another graph, the one that was there is kept in the browser, and the Agent tab can restore it.

Each call of `edit_graph` is one step for Undo. If one of its changes is not valid nothing is changed, and the error says why.

 * `src/agent/tools.js` has the tools. They do not know who is connected: only `webmcp.js` does.
 * `src/ui/agents.js` has the steps to connect each agent, that the AI Agent button shows.
 * What each node is for is in `src/litegraph/node_help.js` of ez-node-shaderlib. A new node has to be there. Its start is also seen over the details of the node.
