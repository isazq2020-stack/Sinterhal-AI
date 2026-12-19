import { and, eq, inArray, gte, lte } from "drizzle-orm";
import { AgentConfig, AgentRun, db } from "@/db";
import type { CreatedAgentType, AgentSchedule } from "@/components/custom/agents/CreateAgent";
import { calculateNextScheduledRun, type AgentRunFrequency } from "@/lib/agent-schedule";
import { executeAgent } from "@/lib/execute-agent";
import { inngest } from "./client";

const SCHEDULED_RUN_EVENT = "agent/run.scheduled";
const MAX_RUNS_PER_DISPATCH = 100;

type AgentScheduleRecord = {
  type?: string;
  time?: string;
  frequency?: AgentRunFrequency;
  timezone?: string;
};

type ScheduledRunEvent = {
  runId: string;
  agentId: string;
  scheduledFor: string;
};

function asSchedule(value: unknown): AgentScheduleRecord | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  return value as AgentScheduleRecord;
}

function toRuntimeAgent(
  row: typeof AgentConfig.$inferSelect,
  userEmail: string,
): CreatedAgentType {
  const schedule = asSchedule(row.schedule);
  const validFrequency = ["hourly", "daily", "weekly", "monthly"].includes(
    String(schedule?.frequency),
  );

  const runtimeSchedule: AgentSchedule = {
    type: schedule?.type === "recurring" ? "recurring" : "manual",
    ...(schedule?.time ? { time: schedule.time } : {}),
    ...(validFrequency ? { frequency: schedule?.frequency } : {}),
    ...(schedule?.timezone ? { timezone: schedule.timezone } : {}),
  };

  return {
    id: row.id,
    userEmail,
    agentId: row.agentId,
    name: row.name ?? "AI Agent",
    agentImage: row.agentImage ?? "/icon.png",
    description: row.description ?? "",
    instructions: row.instructions ?? "",
    objective: row.objective ?? "",
    tools: Array.isArray(row.tools) ? row.tools : [],
    skills: Array.isArray(row.skills)
      ? row.skills.filter((skill): skill is string => typeof skill === "string")
      : [],
    requiredToolkits: Array.isArray(row.requiredToolkits) ? row.requiredToolkits : [],
    disabledToolkits: Array.isArray(row.disabledToolkits) ? row.disabledToolkits : [],
    schedule: runtimeSchedule,
    outputFormat: row.outputFormat ?? "",
    status: row.status ?? "active",
    createdAt: row.createdAt.toISOString(),
    composioSessionId: row.composioSessionId ?? undefined,
  };
}

/**
 * Poll for scheduled occurrences that are due, dispatch them to Inngest, and
 * prepare the next occurrence for each recurring agent.
 */
export const ProcessScheduledAgent = inngest.createFunction(
  {
    id: "process-scheduled-agent-runs",
    name: "Process scheduled agent runs",
    triggers: [{ cron: "*/5 * * * *" }],
    retries: 3,
  },
  async ({ step }) => {
    const now = new Date();
    const nextHour = new Date(now.getTime() + 60 * 60 * 1000);

    // Keep the database read inside a durable step so an Inngest retry does
    // not select a different batch of occurrences midway through a dispatch.
    const dueRuns = await step.run("load-due-agent-runs", async () => {
      const rows = await db
        .select({
          id: AgentRun.id,
          agentId: AgentRun.agentId,
          scheduledFor: AgentRun.scheduledFor,
        })
        .from(AgentRun)
        .where(
          and(
            eq(AgentRun.status, "scheduled"),
            gte(AgentRun.scheduledFor, now),
            lte(AgentRun.scheduledFor, nextHour),
          ),
        )
        .orderBy(AgentRun.scheduledFor)
        .limit(MAX_RUNS_PER_DISPATCH);

      // Dates cross Inngest step boundaries as serialized values. Convert
      // them to ISO strings here and back to Date objects only when needed.
      return rows.map((run) => ({
        ...run,
        scheduledFor: run.scheduledFor.toISOString(),
      }));
    });

    if (dueRuns.length === 0) {
      return { queued: 0, nextOccurrencesCreated: 0 };
    }

    const eventPayloads = dueRuns.map((run) => ({
      name: SCHEDULED_RUN_EVENT,
      data: {
        runId: run.id,
        agentId: run.agentId,
        scheduledFor: run.scheduledFor,
      } satisfies ScheduledRunEvent,
      id: `agent-run-${run.id}`,
    }));

    // Send first. If the database update below fails, the next dispatcher
    // retry sends the same stable run IDs and the worker safely claims once.
    await step.sendEvent("send-due-agent-run-events", eventPayloads);

    const runIds = dueRuns.map((run) => run.id);
    await step.run("mark-agent-runs-queued", async () => {
      await db
        .update(AgentRun)
        .set({ status: "queued", queuedAt: new Date() })
        .where(and(inArray(AgentRun.id, runIds), eq(AgentRun.status, "scheduled")));
      return { updated: runIds.length };
    });

    // Set up the next schedule from this occurrence's timestamp, not from
    // dispatch time, so a delayed poll does not shift the agent's schedule.
    const nextOccurrences = await step.run("create-next-agent-occurrences", async () => {
      let created = 0;

      for (const run of dueRuns) {
        const [agent] = await db
          .select()
          .from(AgentConfig)
          .where(eq(AgentConfig.agentId, run.agentId))
          .limit(1);

        if (!agent || agent.status?.toLowerCase() !== "active" || !agent.userEmail) continue;

        const schedule = asSchedule(agent.schedule);
        if (
          schedule?.type !== "recurring" ||
          !schedule.time ||
          !schedule.timezone ||
          !schedule.frequency
        ) {
          continue;
        }

        const nextRunAt = calculateNextScheduledRun({
          time: schedule.time,
          frequency: schedule.frequency,
          timezone: schedule.timezone,
          after: new Date(run.scheduledFor),
        });

        const inserted = await db
          .insert(AgentRun)
          .values({
            agentId: agent.agentId,
            userEmail: agent.userEmail,
            scheduledFor: nextRunAt,
            timezone: schedule.timezone,
            status: "scheduled"
          })
          .onConflictDoNothing()
          .returning({ id: AgentRun.id });

        created += inserted.length;
      }

      return { created };
    });

    return {
      queued: dueRuns.length,
      nextOccurrencesCreated: nextOccurrences.created,
    };
  },
);

/** Execute one queued scheduled occurrence and persist its result. */
export const executeScheduledAgentRun = inngest.createFunction(
  {
    id: "execute-scheduled-agent-run",
    name: "Execute scheduled agent run",
    triggers: [{ event: SCHEDULED_RUN_EVENT }],
    retries: 3,
  },
  async ({ event, step }) => {
    const { runId, agentId, scheduledFor } = event.data as ScheduledRunEvent;
    if (!runId || !agentId || !scheduledFor) {
      throw new Error("The scheduled agent event is missing its run or agent ID.");
    }

    const scheduledAt = new Date(scheduledFor);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new Error("The scheduled agent event contains an invalid run time.");
    }

    // The dispatcher queues runs up to one hour early; wait durably until the
    // configured occurrence before claiming and executing the run.
    if (scheduledAt.getTime() > Date.now()) {
      await step.sleepUntil("wait-until-scheduled-time", scheduledAt);
    }

    const claimedRun = await step.run("claim-scheduled-agent-run", async () => {
      const [claimed] = await db
        .update(AgentRun)
        .set({ status: "running", startedAt: new Date(), error: null })
        .where(
          and(
            eq(AgentRun.id, runId),
            eq(AgentRun.agentId, agentId),
            inArray(AgentRun.status, ["scheduled", "queued"]),
          ),
        )
        .returning();

      return claimed
        ? {
            ...claimed,
            scheduledFor: claimed.scheduledFor.toISOString(),
          }
        : null;
    });

    // A duplicate event may arrive after a prior worker has claimed or
    // completed the run. Treat that as an idempotent no-op.
    if (!claimedRun) return { runId: runId, agentId: agentId, skipped: true};

    try {
      const agentRow = await step.run("load-scheduled-agent", async () => {
        const [agent] = await db
          .select()
          .from(AgentConfig)
          .where(eq(AgentConfig.agentId, agentId))
          .limit(1);
        return agent ?? null;
      });

      if (!agentRow) throw new Error("The scheduled agent no longer exists.");
      if (!agentRow.userEmail) throw new Error("The scheduled agent has no owner email.");
      if (agentRow.status?.toLowerCase() !== "active") {
        throw new Error("The scheduled agent is paused or inactive.");
      }

      const result = await step.run("run-agent-task", async () => {
        const agent = toRuntimeAgent(
          { ...agentRow, createdAt: new Date(agentRow.createdAt) },
          agentRow.userEmail!,
        );
        return executeAgent(agent, agentRow.userEmail!, agent.objective);
      });

      const finalOutput = result.finalOutput?.trim();
      if (!finalOutput) throw new Error("The agent returned an empty response.");

      await step.run("save-agent-run-result", async () => {
        await db
          .update(AgentRun)
          .set({
            status: "completed",
            output: { finalOutput },
            error: null,
            completedAt: new Date(),
          })
          .where(eq(AgentRun.id, runId));
        return { completed: true };
      });

      return { runId, status: "completed", finalOutput };
    } catch (error) {
      const message = error instanceof Error ? error.message : "The scheduled agent run failed.";
      await step.run("record-agent-run-error", async () => {
        await db
          .update(AgentRun)
          .set({ status: "failed", error: message, completedAt: new Date() })
          .where(eq(AgentRun.id, runId));
        return { failed: true };
      });
      throw error;
    }
  },
);


export const processTask = ProcessScheduledAgent;
