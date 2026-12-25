import { currentUser } from "@clerk/nextjs/server";
import { and, eq, inArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { AgentConfig, AgentRun, agentChatMessages, db } from "@/db";
import type { CreatedAgentType } from "@/components/custom/agents/CreateAgent";
import { executeAgent } from "@/lib/execute-agent";

export const runtime = "nodejs";
export const maxDuration = 300;


export async function POST(request: NextRequest) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in before running an agent." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "An agent ID is required." }, { status: 400 });
  }

  const { agentId, input } = body as { agentId?: unknown; input?: unknown };
  if (typeof agentId !== "string" || !agentId.trim()) {
    return NextResponse.json({ error: "A valid agent ID is required." }, { status: 400 });
  }

  if (input !== undefined && input !== null && (typeof input !== "string" || !input.trim())) {
    return NextResponse.json({ error: "Input must be non-empty text when provided." }, { status: 400 });
  }
  if (typeof input === "string" && input.trim().length > 8000) {
    return NextResponse.json({ error: "Messages must be 8,000 characters or fewer." }, { status: 400 });
  }

  const chatInput = typeof input === "string" ? input.trim() : null;
  let manualRunId: string | null = null;

  try {
    const [agentConfig] = await db
      .select()
      .from(AgentConfig)
      .where(and(eq(AgentConfig.agentId, agentId), eq(AgentConfig.userEmail, userEmail)))
      .limit(1);

    if (!agentConfig) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    if (agentConfig.status?.toLowerCase() !== "active") {
      return NextResponse.json({ error: "Activate this agent before running it." }, { status: 409 });
    }

    const isManualRun = chatInput === null;
    if (isManualRun) {
      const [isAgentRunning] = await db
        .select({ id: AgentRun.id })
        .from(AgentRun)
        .where(
          and(
            eq(AgentRun.agentId, agentConfig.agentId),
            inArray(AgentRun.status, ["queued", "running"]),
          ),
        )
        .limit(1);

      if (isAgentRunning) {
        return NextResponse.json(
          { error: "This agent is already queued or running." },
          { status: 409 },
        );
      }
    }

    const runInput = chatInput ?? agentConfig.objective?.trim() ?? "";
    if (!runInput) {
      return NextResponse.json({ error: "This agent has no objective to run." }, { status: 400 });
    }

    const now = new Date();
    const scheduleTimezone =
      agentConfig.schedule &&
      typeof agentConfig.schedule === "object" &&
      "timezone" in agentConfig.schedule &&
      typeof agentConfig.schedule.timezone === "string"
        ? agentConfig.schedule.timezone
        : "UTC";

    if (isManualRun) {
      const [run] = await db
        .insert(AgentRun)
        .values({
          agentId: agentConfig.agentId,
          userEmail,
          scheduledFor: now,
          timezone: scheduleTimezone,
          status: "running",
          startedAt: now,
        })
        .returning({ id: AgentRun.id });

      if (!run) throw new Error("Could not create the agent run record.");
      manualRunId = run.id;
    }

    await db.insert(agentChatMessages).values({
      agentId,
      userEmail,
      role: "user",
      content: runInput,
    });

    const runtimeAgent = {
      ...agentConfig,
      userEmail,
      composioSessionId: agentConfig.composioSessionId ?? undefined,
      name: agentConfig.name ?? "AI Agent",
      agentImage: agentConfig.agentImage ?? "/icon.png",
      description: agentConfig.description ?? "",
      instructions: agentConfig.instructions ?? "",
      objective: agentConfig.objective ?? "",
      tools: Array.isArray(agentConfig.tools) ? agentConfig.tools : [],
      skills: Array.isArray(agentConfig.skills) ? agentConfig.skills : [],
      requiredToolkits: Array.isArray(agentConfig.requiredToolkits)
        ? agentConfig.requiredToolkits
        : [],
      disabledToolkits: Array.isArray(agentConfig.disabledToolkits)
        ? agentConfig.disabledToolkits
        : [],
      schedule:
        agentConfig.schedule &&
        typeof agentConfig.schedule === "object" &&
        "type" in agentConfig.schedule
          ? agentConfig.schedule as CreatedAgentType["schedule"]
          : { type: "manual" as const },
      outputFormat: agentConfig.outputFormat ?? "",
      status: agentConfig.status ?? "active",
      createdAt: agentConfig.createdAt.toISOString(),
    } satisfies CreatedAgentType;

    // Messages sent from the chat drawer use the chat fallback model. The
    // dedicated Run Agent action (which omits input) uses the run fallback.
    const result = await executeAgent(runtimeAgent, userEmail, runInput, isManualRun ? "run" : "chat");

    const finalOutput = result.finalOutput?.trim();
    if (!finalOutput) throw new Error("The agent returned an empty response.");

    await db.insert(agentChatMessages).values({
      agentId,
      userEmail,
      role: "assistant",
      content: finalOutput,
    });

    if (manualRunId) {
      await db
        .update(AgentRun)
        .set({
          status: "completed",
          output: { finalOutput },
          completedAt: new Date(),
        })
        .where(and(eq(AgentRun.id, manualRunId), eq(AgentRun.agentId, agentId)));
    }

    return NextResponse.json({
      finalOutput,
      runId: manualRunId,
      usedFallback: result.usedFallback,
      usage: {
        provider: result.provider,
        model: result.model,
        requests: result.usage.requests,
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
        totalTokens: result.usage.totalTokens,
        reported: result.usage.reported,
      },
    });
  } catch (error) {
    console.error("Failed to run agent:", error);
    if (manualRunId) {
      try {
        await db
          .update(AgentRun)
          .set({
            status: "failed",
            error: error instanceof Error ? error.message : "The agent could not complete this run.",
            completedAt: new Date(),
          })
          .where(and(eq(AgentRun.id, manualRunId), eq(AgentRun.agentId, agentId)));
      } catch (updateError) {
        console.error("Could not mark the manual agent run as failed:", updateError);
      }
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The agent could not complete this request." },
      { status: 500 },
    );
  }
}
