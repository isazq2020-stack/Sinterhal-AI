import { CreatedAgentType } from "@/components/custom/agents/CreateAgent";
import { buildAgent } from "./build-agent";
import { run } from "@openai/agents";
import {
    getHostedModelCandidates,
    getLocalModelSettings,
    type AgentModelTask,
} from "./ai/model-router";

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
    const candidates = getHostedModelCandidates(task);
    const failures: string[] = [];

    for (const modelSettings of candidates) {
        let toolExecutionStarted = false;

        try {
            const agent = await buildAgent(agentConfig, userEmail, modelSettings);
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
        } catch (error) {
            if (toolExecutionStarted) {
                throw new Error(
                    "The primary model failed after a tool started. Automatic fallback was stopped to prevent repeating an external action.",
                    { cause: error },
                );
            }

            const message = error instanceof Error ? error.message : String(error);
            failures.push(`${modelSettings.provider ?? "Provider"}: ${message}`);
            console.warn(
                `Hosted ${task} provider ${modelSettings.provider ?? "unknown"} failed; trying the next configured provider.`,
                error,
            );
        }
    }

    try {
        const fallbackSettings = getLocalModelSettings(task);
        console.info(
            `All hosted ${task} providers failed; retrying with the local ${fallbackSettings.model} model.`,
        );
        const fallbackAgent = await buildAgent(agentConfig, userEmail, fallbackSettings);
        const fallbackResult = await run(fallbackAgent, runInput);
        return { finalOutput: fallbackResult?.finalOutput, usedFallback: true };
    } catch (localError) {
        if (failures.length === 0) {
            throw localError;
        }

        const localMessage = localError instanceof Error ? localError.message : String(localError);
        throw new Error(
            `All ${task} model providers failed. ${failures.join(" | ")} | Local fallback: ${localMessage}`,
            { cause: localError },
        );
    }
}