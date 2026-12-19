import { currentUser } from "@clerk/nextjs/server";
import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { AgentConfig, AgentRun, db } from "@/db";
import { allowedComposioToolkitSlugs } from "@/lib/get-agent-composio-session";
import {
  calculateNextDailyRun,
  calculateNextScheduledRun,
  type AgentRunFrequency,
} from "@/lib/agent-schedule";

type AgentConfigInput = {
  name: string;
  description: string;
  goal: string;
  trigger: {
    type: "manual" | "scheduled" | "event";
    details: string;
    time?: string;
    frequency?: AgentRunFrequency;
  };
  skills: string[];
  tools: { name: string; purpose: string }[];
  steps: { id: string; instruction: string; tool: string; requiresApproval: boolean }[];
  output: { destination: string; format: string };
  requiredToolkits: string[];
};

export async function GET() {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in to view your agents." }, { status: 401 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database is not configured. Set DATABASE_URL." }, { status: 503 });
  }

  try {
    const agents = await db
      .select()
      .from(AgentConfig)
      .where(eq(AgentConfig.userEmail, userEmail))
      .orderBy(desc(AgentConfig.createdAt));

    return NextResponse.json({ agents: agents.map((agent) => ({ ...agent, status: agent.status ?? "Ready" })) });
  } catch (error) {
    console.error("Failed to load agents:", error);
    return NextResponse.json({ error: "Could not load your agents." }, { status: 500 });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidScheduleTime(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{2}:\d{2}$/.test(value)) return false;
  const [hour, minute] = value.split(":").map(Number);
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

function isAgentConfig(value: unknown): value is AgentConfigInput {
  if (!isRecord(value) || !isRecord(value.trigger) || !isRecord(value.output)) return false;
  if (
    typeof value.name !== "string" ||
    typeof value.description !== "string" ||
    typeof value.goal !== "string" ||
    !["manual", "scheduled", "event"].includes(String(value.trigger.type)) ||
    typeof value.trigger.details !== "string" ||
    !Array.isArray(value.skills) || !value.skills.every((skill) => typeof skill === "string") ||
    !Array.isArray(value.requiredToolkits) ||
    !value.requiredToolkits.every(
      (slug) =>
        typeof slug === "string" &&
        (allowedComposioToolkitSlugs as readonly string[]).includes(slug),
    ) ||
    !Array.isArray(value.tools) || !Array.isArray(value.steps) || value.steps.length === 0 ||
    typeof value.output.destination !== "string" || typeof value.output.format !== "string"
  ) {
    return false;
  }

  if (value.trigger.time !== undefined && !isValidScheduleTime(value.trigger.time)) return false;
  if (
    value.trigger.frequency !== undefined &&
    !["hourly", "daily", "weekly", "monthly"].includes(String(value.trigger.frequency))
  ) return false;

  const validTools = value.tools.every((tool) =>
    isRecord(tool) && typeof tool.name === "string" && typeof tool.purpose === "string",
  );
  const validSteps = value.steps.every((step) =>
    isRecord(step) &&
    typeof step.id === "string" &&
    typeof step.instruction === "string" &&
    typeof step.tool === "string" &&
    typeof step.requiresApproval === "boolean",
  );

  return validTools && validSteps;
}

export async function POST(req: NextRequest) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!user || !userEmail) {
    return NextResponse.json({ error: "Sign in with an email address before creating an agent." }, { status: 401 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Database is not configured. Set DATABASE_URL." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const config = isRecord(body) ? body.config : undefined;
  const timezone = isRecord(body) && typeof body.timezone === "string" && body.timezone.trim()
    ? body.timezone.trim()
    : "UTC";
  if (!isAgentConfig(config)) {
    return NextResponse.json({ error: "The agent configuration is missing required fields." }, { status: 400 });
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    return NextResponse.json({ error: "The provided timezone is not a valid IANA timezone." }, { status: 400 });
  }

  const isScheduled = config.trigger.type === "scheduled";
  const scheduleTime = isScheduled ? config.trigger.time ?? "09:00" : config.trigger.time;
  const scheduleFrequency = isScheduled ? config.trigger.frequency ?? "daily" : config.trigger.frequency;
  const schedule = {
    ...config.trigger,
    type: isScheduled ? "recurring" : config.trigger.type,
    ...(isScheduled ? { time: scheduleTime, frequency: scheduleFrequency } : {}),
    timezone,
  };

  let firstRun: Date | null = null;
  if (isScheduled && scheduleTime && scheduleFrequency) {
    try {
      firstRun = scheduleFrequency === "daily"
        ? calculateNextDailyRun({ time: scheduleTime, timezone })
        : calculateNextScheduledRun({
            time: scheduleTime,
            frequency: scheduleFrequency,
            timezone,
          });
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "The schedule is invalid." },
        { status: 400 },
      );
    }
  }

  try {
    const agentId = crypto.randomUUID();
    const agentValues = {
      agentId,
      userEmail,
      name: config.name,
      agentImage: `https://api.dicebear.com/11.x/gaze/svg?seed=${agentId}`,
      description: config.description,
      objective: config.goal,
      instructions: config.steps.map((step) => step.instruction).join("\n"),
      tools: config.tools,
      skills: config.skills,
      requiredToolkits: [...new Set(config.requiredToolkits)],
      schedule,
      outputFormat: `${config.output.destination}: ${config.output.format}`,
    };

    let savedAgent: typeof AgentConfig.$inferSelect | undefined;
    if (firstRun) {
      // Insert the agent and its first queued occurrence atomically.
      const [savedAgents] = await db.batch([
        db.insert(AgentConfig).values(agentValues).returning(),
        db.insert(AgentRun).values({
          agentId,
          userEmail,
          scheduledFor: firstRun,
          timezone,
        }),
      ]);
      savedAgent = savedAgents[0];
    } else {
      [savedAgent] = await db.insert(AgentConfig).values(agentValues).returning();
    }

    if (!savedAgent) {
      return NextResponse.json({ error: "The agent could not be saved." }, { status: 500 });
    }

    return NextResponse.json({
      createdAgent: { ...savedAgent, status: "Ready" },
      firstRun: firstRun?.toISOString() ?? null,
    }, { status: 201 });
  } catch (error) {
    console.error("Failed to save agent configuration:", error);
    return NextResponse.json({ error: "The agent configuration was generated but could not be saved." }, { status: 500 });
  }
}
