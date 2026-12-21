import { CreatedAgentType } from "@/components/custom/agents/CreateAgent";
import { getOrCreateAgentSession } from "./get-agent-composio-session";
import { Agent, OpenAIProvider, setTracingDisabled } from "@openai/agents";
import { browserbaseResearchTool } from "./browserbase-tool";
import type { ModelSettings } from "./ai/model-router";

export async function buildAgent(
    agentConfig: CreatedAgentType,
    userEmail: string,
    modelSettings: ModelSettings,
) {
    // The hosted endpoints expose Chat Completions. Keep the Agents SDK on
    // that API instead of allowing a fallback to Responses.
    const provider = new OpenAIProvider({
        apiKey: modelSettings.apiKey,
        baseURL: modelSettings.baseURL,
        useResponses: false,
    });
    const model = await provider.getModel(modelSettings.model);

    // Agent traces are sent to OpenAI's tracing service, which may reject
    // credentials issued by an OpenAI-compatible third-party provider.
    setTracingDisabled(true);

    const session = await getOrCreateAgentSession(agentConfig, userEmail);
    const composioTools = await session.tools()
    const instructions = `
    Agent Name: ${agentConfig.name},
    Role: ${agentConfig.description}
    Instructions: ${agentConfig.instructions},
    Primary Objective: ${agentConfig.objective},
    Tools: ${composioTools.map(tool => tool.name).join(", ")},
    Skills: ${(agentConfig.skills??[]).join(", ")},
    Output Format: ${agentConfig?.outputFormat}

    Use only the available tools when needed.
    Plan the workflow before acting. Never call the same tool with the same arguments more than once unless the previous result was empty or failed.
    If a tool fails, adapt or report the failure instead of retrying it indefinitely.
    Finish with a concise final answer once the requested actions are complete.
    Do not claim that an action succeeded unless the tool result confirms it.
    Ask for confirmation before destructive or huge risk actions.   

    Browser Research Tools:
    - Use browser_research when the user explicitly asks you to search or browse the web.
    - Use browser_research for current prices, availability, product comparisons, and other information that may change over time.
    - Do not claim that pricing or availability is current unless browser_research returned current evidence.
    - Include source URLs returned by browser_research in your final answer when available.
    - Clearly distinguish facts verified by browser_research from your conclusions or recommendations.
    - Browser research is read-only. Never use it to purchase items, sign in, submit forms, upload or download files, post content, or modify external systems.

    Response Rendering Rules:
    - Use the configured output format above for ordinary text responses. If none is configured, use clear, concise Markdown.
    - When the user asks for a UI, UX, layout, HTML page, component, app, or website, provide a complete, usable implementation rather than a vague description or an incomplete fragment.
    - For a visual web prototype, put the complete HTML document in one code block labeled html so the user can copy it as a unit.
    - Do not answer a visual UI request with Markdown-only prose; include the actual markup and styling needed to show the design.
    - Inline CSS in a \`<style>\` tag is allowed and recommended when it makes a standalone HTML prototype self-contained.
    - Include JavaScript only when interaction requires it, and keep it inside the same standalone example unless the user asks for a framework-specific implementation.
    - If the user names a framework or asks for a framework component, follow that framework's conventions and use the appropriate code fence instead of wrapping framework code as a standalone HTML document.
    `.trim();

    return new Agent({
        name: agentConfig.name,
        model,
        instructions,
        tools: [...composioTools,browserbaseResearchTool],
    });

} 
