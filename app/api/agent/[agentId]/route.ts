import { currentUser } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { AgentConfig, AgentRun, db } from "@/db";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ agentId: string }> },
) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in before editing an agent." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (
    !isRecord(body) ||
    typeof body.name !== "string" || !body.name.trim() ||
    typeof body.agentImage !== "string" ||
    typeof body.objective !== "string" ||
    typeof body.instructions !== "string" ||
    !Array.isArray(body.skills) || !body.skills.every((skill) => typeof skill === "string") ||
    !Array.isArray(body.tools) ||
    !isRecord(body.schedule) ||
    typeof body.schedule.type !== "string"
  ) {
    return NextResponse.json({ error: "Agent changes are incomplete or invalid." }, { status: 400 });
  }

  const { agentId } = await params;
  try {
    const [agent] = await db
      .update(AgentConfig)
      .set({
        name: body.name.trim(),
        agentImage: body.agentImage.trim(),
        objective: body.objective,
        instructions: body.instructions,
        skills: body.skills,
        tools: body.tools,
        schedule: body.schedule,
      })
      .where(and(eq(AgentConfig.agentId, agentId), eq(AgentConfig.userEmail, userEmail)))
      .returning();

    if (!agent) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    return NextResponse.json({ agent: { ...agent, status: agent.status ?? "active" } });
  } catch (error) {
    console.error("Failed to update agent:", error);
    return NextResponse.json({ error: "Could not save agent changes." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ agentId: string }> },
) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in before deleting an agent." }, { status: 401 });
  }

  const { agentId } = await params;
  try {
    const ownershipFilter = and(
      eq(AgentConfig.agentId, agentId),
      eq(AgentConfig.userEmail, userEmail),
    );
    const [ownedAgent] = await db
      .select({ agentId: AgentConfig.agentId })
      .from(AgentConfig)
      .where(ownershipFilter)
      .limit(1);

    if (!ownedAgent) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    // AgentRun has a foreign key to AgentConfig without ON DELETE CASCADE.
    // Delete its scheduled/queued runs with the agent in one database batch.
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
    console.error("Failed to delete agent:", error);
    return NextResponse.json({ error: "Could not delete the agent." }, { status: 500 });
  }
}
