import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { desc, eq, and, inArray } from "drizzle-orm";
import { AgentConfig, AgentRun, db, tools } from "@/db";
import { AgenticSystemConfigPrompt } from "@/data/Prompt";
import { AgentConfigJsonSchema, AgentConfigRespSchema } from "@/data/ResponseSchema";
import { currentUser } from "@clerk/nextjs/server";
import { calculateNextScheduledRun, type AgentRunFrequency } from "@/lib/agent-schedule";
import {
  getHostedModelCandidates,
  isLocalModelFallbackEnabled,
  requestLocalCompletion,
  requestModelCompletion,
} from "@/lib/ai/model-router";
export const maxDuration = 300;
const REQUEST_TIMEOUT_MS = 10_000;
const PRIMARY_MODEL = process.env.GEMINI_AGENT_MODEL?.trim() || "gemini-3.6-flash";
const DEFAULT_TOOL_SLUGS = [
  "google_search",
  "serp_search",
  "browserbase",
  "gmail",
  "slack",
  "google_calendar",
  "notion",
];

function getErrorStatus(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "status" in error && typeof error.status === "number") {
    return error.status;
  }
  return undefined;
}

export async function POST(req: NextRequest) {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const requestBody = typeof body === "object" && body !== null
    ? body as { prompt?: unknown; answers?: unknown; timezone?: unknown }
    : {};
  const prompt = requestBody.prompt;
  const timezone = typeof requestBody.timezone === "string" && requestBody.timezone.trim()
    ? requestBody.timezone.trim()
    : "UTC";

  if (typeof prompt !== "string" || !prompt.trim()) {
    return NextResponse.json({ error: "Enter a prompt before creating an agent." }, { status: 400 });
  }

  let answersContext = "";
  if (requestBody.answers !== undefined) {
    if (typeof requestBody.answers !== "object" || requestBody.answers === null || Array.isArray(requestBody.answers)) {
      return NextResponse.json({ error: "Answers must be an object keyed by question ID." }, { status: 400 });
    }

    const entries = Object.entries(requestBody.answers as Record<string, unknown>);
    if (entries.some(([, value]) => typeof value !== "string" && !(Array.isArray(value) && value.every((item) => typeof item === "string")))) {
      return NextResponse.json({ error: "Each answer must be text or a list of text choices." }, { status: 400 });
    }
    answersContext = `\n\nUser answers to clarification questions:\n${entries
      .map(([id, value]) => `- ${id}: ${Array.isArray(value) ? value.join(", ") : value}`)
      .join("\n")}`;
  }

  try {
    let availableTools = DEFAULT_TOOL_SLUGS.map((slug) => `- ${slug}`).join("\n");
    try {
      const enabledTools = await db
        .select({ slug: tools.slug })
        .from(tools)
        .where(eq(tools.enabled, true));
      if (enabledTools.length > 0) {
        availableTools = enabledTools.map(({ slug }) => `- ${slug}`).join("\n");
      }
    } catch (error) {
      // Agent configuration can still be generated before the tools table is set up.
      console.warn("Could not load enabled tools from the database; using the built-in tool list.", error);
    }
    const contents = AgenticSystemConfigPrompt
      .replace("{USER_PROMPT}", `${prompt.trim()}${answersContext}\n\nUser timezone: ${timezone}`)
      .replace("{{AVAILABLE_TOOLS}}", availableTools);
    const completionMessages = [{
      role: "user" as const,
      content: `${contents}\n\nRESPONSE FORMAT:\nReturn only one valid JSON object (no markdown fences, no commentary) that strictly matches this JSON Schema:\n${JSON.stringify(AgentConfigJsonSchema)}`,
    }];

    let responseText = "";
    const providerErrors: string[] = [];

    for (const provider of getHostedModelCandidates("config")) {
      if (responseText) break;
      try {
        console.info(`Generating agent configuration with ${provider.provider} (${provider.model}).`);
        responseText = await requestModelCompletion(provider, completionMessages, {
          signal: req.signal,
          jsonMode: true,
          timeoutMs: 120_000,
        });
      } catch (error) {
        if (req.signal.aborted) throw error;
        providerErrors.push(`${provider.provider}: ${error instanceof Error ? error.message : String(error)}`);
        console.warn(`${provider.provider} failed to generate the agent configuration; trying the next provider.`, error);
      }
    }

    const apiKey = process.env.GOOGLE_CLOUD_GEMINI_API_KEY?.trim();
    if (!responseText && apiKey) {
      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            timeout: REQUEST_TIMEOUT_MS,
            // Ten total Gemini attempts; short backoff keeps the fallback wait
            // near 100 seconds when every attempt reaches its timeout.
            retryOptions: {
              attempts: 10,
              initialDelay: 0.25,
              maxDelay: 1,
              expBase: 2,
              jitter: 0,
            },
          },
        });
        const response = await ai.models.generateContent({
          model: PRIMARY_MODEL,
          contents,
          config: {
            abortSignal: req.signal,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: AgentConfigRespSchema,
          },
        });

        if (!response.text?.trim()) throw new Error("Gemini returned an empty response.");
        responseText = response.text;
      } catch (error) {
        if (req.signal.aborted) throw error;
        providerErrors.push(`Gemini: ${error instanceof Error ? error.message : String(error)}`);
        console.warn(
          `Gemini model ${PRIMARY_MODEL} failed${isLocalModelFallbackEnabled() ? "; trying the local configuration model" : ""}.`,
          error,
        );
      }
    }

    if (!responseText && isLocalModelFallbackEnabled()) {
      try {
        console.info("Generating agent configuration with the local configuration model.");
        responseText = await requestLocalCompletion("config", completionMessages, {
          signal: req.signal,
          jsonMode: true,
          timeoutMs: 120_000,
        });
      } catch (error) {
        if (req.signal.aborted) throw error;
        providerErrors.push(`Local model: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    if (!responseText) {
      throw new Error(`No configuration provider succeeded. ${providerErrors.join(" | ")}`);
    }

    let aiOutput: {
      status?: unknown;
      clarificationQuestions?: unknown;
      config?: {
        name: string;
        description: string;
        goal: string;
        trigger: {
          type: string;
          details: string;
          time?: string;
          frequency?: "hourly" | "daily" | "weekly" | "monthly";
        };
        skills: string[];
        requiredToolkits: string[];
        tools: { name: string; purpose: string }[];
        steps: { id: string; instruction: string; tool: string; requiresApproval: boolean }[];
        output: { destination: string; format: string };
      };
    };
    try {
      const jsonText = responseText
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
      try {
        aiOutput = JSON.parse(jsonText);
      } catch {
        const start = jsonText.indexOf("{");
        const end = jsonText.lastIndexOf("}");
        if (start === -1 || end <= start) throw new Error("No JSON object found in the response.");
        aiOutput = JSON.parse(jsonText.slice(start, end + 1));
      }
    } catch {
      console.error("The configuration model returned invalid JSON:", responseText);
      return NextResponse.json({ error: "The model returned an invalid agent configuration. Try again." }, { status: 502 });
    }

    if (aiOutput.status === "ready") {
      if (!aiOutput.config || !Array.isArray(aiOutput.config.steps) || aiOutput.config.steps.length === 0) {
        console.error("The configuration model returned a ready configuration without any workflow steps.");
        return NextResponse.json(
          { error: "The model returned an incomplete agent configuration. Try again." },
          { status: 502 },
        );
      }
    }

    return NextResponse.json({ ...aiOutput, timezone });
  } catch (error) {
    console.error("Agent configuration request failed:", error);

    const message = error instanceof Error
      ? error.message
      : "Unknown error while generating the agent configuration.";
    const errorStatus = getErrorStatus(error);
    const status = errorStatus && errorStatus >= 400 && errorStatus < 600 ? errorStatus : 502;

    return NextResponse.json(
      { error: `Could not generate the agent configuration: ${message}` },
      { status },
    );
  }
}

export async function PUT(req: NextRequest) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in before changing an agent status." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (
    typeof body !== "object" || body === null ||
    !("agentId" in body) || typeof body.agentId !== "string" || !body.agentId.trim() ||
    !("status" in body) || (body.status !== "active" && body.status !== "pause")
  ) {
    return NextResponse.json({ error: "A valid agent ID and status are required." }, { status: 400 });
  }

  try {
    const ownershipFilter = and(
      eq(AgentConfig.agentId, body.agentId),
      eq(AgentConfig.userEmail, userEmail),
    );
    const [existingAgent] = await db
      .select()
      .from(AgentConfig)
      .where(ownershipFilter)
      .limit(1);

    if (!existingAgent) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    let nextRunAt: Date | null = null;
    let scheduleTimezone: string | null = null;

    if (body.status === "active") {
      const schedule = existingAgent.schedule as {
        type?: unknown;
        time?: unknown;
        frequency?: unknown;
        timezone?: unknown;
      } | null;

      if (schedule?.type === "recurring" || schedule?.type === "scheduled") {
        const frequencies: AgentRunFrequency[] = ["hourly", "daily", "weekly", "monthly"];
        const [hour, minute] = typeof schedule.time === "string"
          ? schedule.time.split(":").map(Number)
          : [Number.NaN, Number.NaN];
        if (
          typeof schedule.time !== "string" ||
          !/^\d{2}:\d{2}$/.test(schedule.time) ||
          !Number.isInteger(hour) || hour < 0 || hour > 23 ||
          !Number.isInteger(minute) || minute < 0 || minute > 59 ||
          typeof schedule.timezone !== "string" ||
          typeof schedule.frequency !== "string" ||
          !frequencies.includes(schedule.frequency as AgentRunFrequency)
        ) {
          return NextResponse.json(
            { error: "This recurring agent has an incomplete or invalid schedule." },
            { status: 400 },
          );
        }

        try {
          new Intl.DateTimeFormat("en-US", { timeZone: schedule.timezone });
          nextRunAt = calculateNextScheduledRun({
            time: schedule.time,
            frequency: schedule.frequency as AgentRunFrequency,
            timezone: schedule.timezone,
          });
          scheduleTimezone = schedule.timezone;
        } catch (error) {
          return NextResponse.json(
            { error: error instanceof Error ? error.message : "The agent schedule is invalid." },
            { status: 400 },
          );
        }
      }
    }

    const [agent] = await db
      .update(AgentConfig)
      .set({ status: body.status })
      .where(ownershipFilter)
      .returning();

    if (!agent) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    if (body.status === "pause") {
      await db
        .update(AgentRun)
        .set({ status: "cancelled" })
        .where(
          and(
            eq(AgentRun.agentId, agent.agentId),
            inArray(AgentRun.status, ["scheduled", "queued"]),
          ),
        );
    } else if (nextRunAt && scheduleTimezone) {
      await db
        .insert(AgentRun)
        .values({
          agentId: agent.agentId,
          userEmail,
          scheduledFor: nextRunAt,
          timezone: scheduleTimezone,
          status: "scheduled",
        })
        .onConflictDoNothing();
    }

    return NextResponse.json({ agent });
  } catch (error) {
    console.error("Failed to update agent status:", error);
    return NextResponse.json({ error: "Could not update the agent status.", }, { status: 500 });
  }
}

export async function GET(req:NextRequest){
    const user = await currentUser();
    if (!user){
        return NextResponse.json({error:'Unauthorized User!'},{status:400});
    }
    const result = await db.select().from(AgentConfig).where(eq(AgentConfig?.userEmail,user?.primaryEmailAddress?.emailAddress??'')).orderBy(desc(AgentConfig?.createdAt))
    return NextResponse.json(result)
}

export async function DELETE(req: NextRequest){
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in before deleting an agent." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const agentId =
    typeof body === "object" && body !== null && "agentId" in body
      ? (body as { agentId?: unknown }).agentId
      : undefined;
  if (typeof agentId !== "string" || !agentId.trim()) {
    return NextResponse.json({ error: "A valid agent ID is required." }, { status: 400 });
  }

  const ownershipFilter = and(
    eq(AgentConfig.agentId, agentId),
    eq(AgentConfig.userEmail, userEmail),
  );

  try {
    const [ownedAgent] = await db
      .select({ agentId: AgentConfig.agentId })
      .from(AgentConfig)
      .where(ownershipFilter)
      .limit(1);

    if (!ownedAgent) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    // AgentRun has a foreign key without ON DELETE CASCADE; delete runs first.
    const [, deletedAgents] = await db.batch([
      db.delete(AgentRun).where(eq(AgentRun.agentId, agentId)),
      db.delete(AgentConfig)
        .where(ownershipFilter)
        .returning({ agentId: AgentConfig.agentId }),
    ]);
    const [deletedAgent] = deletedAgents;

    if (!deletedAgent) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, agentId: deletedAgent.agentId });
  } catch (error) {
    console.error("Failed to delete agent through configure route:", error);
    return NextResponse.json({ error: "Could not delete the agent." }, { status: 500 });
  }
}
