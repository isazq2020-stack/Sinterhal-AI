import { CreatedAgentType } from "@/components/custom/agents/CreateAgent";
import { buildAgent } from "./build-agent";
import { run } from "@openai/agents";
import {
    getHostedModelCandidates,
    getLocalModelSettings,
    type AgentModelTask,
} from "./ai/model-router";

const DEFAULT_MAX_TURNS = 20;

function getAgentMaxTurns(): number {
    const raw = Number(process.env.AGENT_MAX_TURNS?.trim());
    if (!Number.isFinite(raw) || raw < 1) return DEFAULT_MAX_TURNS;
    return Math.min(Math.floor(raw), 50);
}

function isMaxTurnsExceededError(error: unknown): boolean {
    return error instanceof Error &&
        (error.name === "MaxTurnsExceededError" || /max turns/i.test(error.message));
}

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
    const maxTurns = getAgentMaxTurns();

    for (const modelSettings of candidates) {
        let toolExecutionStarted = false;

        try {
            const agent = await buildAgent(agentConfig, userEmail, modelSettings);
            const markToolExecutionStarted = () => {
                toolExecutionStarted = true;
            };
            agent.on("agent_tool_start", markToolExecutionStarted);

            try {
                const result = await run(agent, runInput, { maxTurns });
                return { finalOutput: result?.finalOutput, usedFallback: false };
            } finally {
                agent.off("agent_tool_start", markToolExecutionStarted);
            }
        } catch (error) {
            if (isMaxTurnsExceededError(error)) {
                throw new Error(
                    `The agent reached its ${maxTurns}-step limit before finishing. Some tool actions may already have completed. Break the task into smaller steps or raise AGENT_MAX_TURNS, then run it again.`,
                    { cause: error },
                );
            }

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
        const fallbackResult = await run(fallbackAgent, runInput, { maxTurns });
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