import { currentUser } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { AgentConfig, db } from "@/db";
import {
  allowedComposioToolkitSlugs,
  getOrCreateAgentSession,
} from "@/lib/get-agent-composio-session";

function isDisconnectRequest(value: unknown): value is { agentId: string; toolSlug: string } {
  if (!value || typeof value !== "object") return false;
  const body = value as Record<string, unknown>;
  return typeof body.agentId === "string" && typeof body.toolSlug === "string";
}

export async function POST(request: NextRequest) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in before disconnecting a tool." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!isDisconnectRequest(body)) {
    return NextResponse.json({ error: "Agent ID and toolkit slug are required." }, { status: 400 });
  }

  const toolSlug = body.toolSlug.toLowerCase();
  if (!(allowedComposioToolkitSlugs as readonly string[]).includes(toolSlug)) {
    return NextResponse.json({ error: "This app is not available for disconnection." }, { status: 400 });
  }

  try {
    const [agentConfig] = await db
      .select()
      .from(AgentConfig)
      .where(and(eq(AgentConfig.agentId, body.agentId), eq(AgentConfig.userEmail, userEmail)))
      .limit(1);

    if (!agentConfig) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    const requiredToolkits = agentConfig.requiredToolkits ?? [];
    if (!requiredToolkits.includes(toolSlug)) {
      return NextResponse.json(
        { error: "This tool was not requested for this agent." },
        { status: 409 },
      );
    }

    const session = await getOrCreateAgentSession(agentConfig, userEmail);
    const toolkitState = await session.toolkits();
    const toolkit = toolkitState.items.find((item) => item.slug.toLowerCase() === toolSlug);
    if (!toolkit?.connection?.isActive) {
      return NextResponse.json({ error: "This tool is not connected to the agent." }, { status: 409 });
    }

    // Persist the disabled state so getOrCreateAgentSession does not restore
    // this toolkit on the next request. This only removes access for this agent.
    const disabledToolkits = [...new Set([...(agentConfig.disabledToolkits ?? []), toolSlug])];
    await db
      .update(AgentConfig)
      .set({ disabledToolkits })
      .where(and(eq(AgentConfig.agentId, body.agentId), eq(AgentConfig.userEmail, userEmail)));

    const disabled = new Set(disabledToolkits);
    await session.update({
      toolkits: allowedComposioToolkitSlugs.filter(
        (slug) => requiredToolkits.includes(slug) && !disabled.has(slug),
      ),
    });

    return NextResponse.json({ success: true, toolSlug });
  } catch (error) {
    console.error("Failed to disconnect Composio toolkit from agent:", error);
    return NextResponse.json({ error: "Could not disconnect this tool. Try again." }, { status: 502 });
  }
}
