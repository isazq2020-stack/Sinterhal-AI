import { CreatedAgentType } from "@/components/custom/agents/CreateAgent";
import { buildAgent } from "./build-agent";
import {run} from "@openai/agents";
import { isTemporaryModelProviderError, type AgentModelTask } from "./ai/model-router";

export async function executeAgent(
    agentConfig: CreatedAgentType,
    userEmail: string,
    input: string,
    task: AgentModelTask = "run",
) {
    if (agentConfig.status.toLowerCase() !== "active") {
        throw new Error("Agent is not active.");
    }

    const runInput = input?.trim() || agentConfig.objective;
    let toolExecutionStarted = false;
    try {
        const agent = await buildAgent(agentConfig, userEmail, task, "primary");
        const markToolExecutionStarted = () => {
            toolExecutionStarted = true;
        };
        agent.on("agent_tool_start", markToolExecutionStarted);
        try {
            const result = await run(agent, runInput);
            return { finalOutput: result?.finalOutput, usedFallback: false };
        } finally {
            agent.off("agent_tool_start", markToolExecutionStarted);
        }
    } catch (primaryError) {
        if (!isTemporaryModelProviderError(primaryError)) throw primaryError;
        if (toolExecutionStarted) {
            throw new Error(
                "The primary model failed after a tool started. Automatic fallback was stopped to prevent repeating an external action.",
                { cause: primaryError },
            );
        }

        console.warn(`Primary ${task} model failed temporarily; retrying with its configured local model.`);
        const fallbackAgent = await buildAgent(agentConfig, userEmail, task, "local-fallback");
        const fallbackResult = await run(fallbackAgent, runInput);
        return { finalOutput: fallbackResult?.finalOutput, usedFallback: true };
    }

}
