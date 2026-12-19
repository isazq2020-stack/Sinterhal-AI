import { currentUser } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { AgentConfig, db } from "@/db";
import {
  allowedComposioToolkitSlugs,
  getOrCreateAgentSession,
} from "@/lib/get-agent-composio-session";

function isConnectRequest(value: unknown): value is { agentId: string; toolSlug: string } {
  if (!value || typeof value !== "object") return false;
  const body = value as Record<string, unknown>;
  return typeof body.agentId === "string" && typeof body.toolSlug === "string";
}

export async function POST(request: NextRequest) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in before connecting a tool." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!isConnectRequest(body)) {
    return NextResponse.json({ error: "Agent ID and toolkit slug are required." }, { status: 400 });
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

    const toolSlug = body.toolSlug.toLowerCase();
    if (!(allowedComposioToolkitSlugs as readonly string[]).includes(toolSlug)) {
      return NextResponse.json({ error: "This app is not available for connection." }, { status: 400 });
    }

    const requiredToolkits = agentConfig.requiredToolkits ?? [];
    
    
    if (!requiredToolkits.includes(toolSlug)) {
      return NextResponse.json(
        { error: "This app was not requested for this agent." },
        { status: 409 },
      );
    }

    const currentDisabledToolkits = agentConfig.disabledToolkits ?? [];
    const disabledToolkits = currentDisabledToolkits.filter((slug) => slug !== toolSlug);
    if (disabledToolkits.length !== currentDisabledToolkits.length) {
      await db
        .update(AgentConfig)
        .set({ disabledToolkits })
        .where(and(eq(AgentConfig.agentId, body.agentId), eq(AgentConfig.userEmail, userEmail)));
    }

    const session = await getOrCreateAgentSession(
      { ...agentConfig, disabledToolkits },
      userEmail,
    );
    const connectionRequest = await session.authorize(toolSlug);

    return NextResponse.json({ redirectUrl: connectionRequest.redirectUrl });
  } catch (error) {
    console.error("Failed to create Composio Connect Link:", error);
    return NextResponse.json({ error: "Could not start the tool connection. Try again." }, { status: 502 });
  }
}
