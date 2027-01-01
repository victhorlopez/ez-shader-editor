/**
 * Gives the tools to the agent of the browser, with WebMCP: https://developer.chrome.com/docs/ai/webmcp
 * It is still changing. This is the only file that knows how it is, so a new version is only a change here. Without it in the
 * browser nothing happens, and the editor is the same.
 *
 * The answers are only JSON, so the images are not in them. The agent can see them in the page.
 */
const find = () => [document.modelContext, navigator.modelContext].find((context) => typeof context?.registerTool === 'function');

export async function connect(agent) {
    const context = find();
    if (!context) {
        agent.setConnection('none');
        return;
    }
    try {
        for (const { name, title, description, input, reads } of agent.tools) {
            await context.registerTool({
                name,
                title,
                description,
                inputSchema: input,
                // the names of the nodes can be from a file of someone else
                annotations: { readOnlyHint: !!reads, untrustedContentHint: true },
                // older versions give the input as text
                execute: async (input) => (await agent.run(name, typeof input === 'string' ? JSON.parse(input || '{}') : input)).result,
            });
        }
        agent.setConnection('ready');
    } catch (error) { // the page is not allowed to have tools
        console.warn('The tools could not be registered', error);
        agent.setConnection('none');
    }
}
