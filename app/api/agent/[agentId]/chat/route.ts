import { currentUser } from "@clerk/nextjs/server";
import { and, asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { AgentConfig, agentChatMessages, db } from "@/db";

type RouteContext = { params: Promise<{ agentId: string }> };

async function getOwnedAgent(agentId: string, userEmail: string) {
  const [agent] = await db
    .select({ agentId: AgentConfig.agentId })
    .from(AgentConfig)
    .where(and(eq(AgentConfig.agentId, agentId), eq(AgentConfig.userEmail, userEmail)))
    .limit(1);
  return agent;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) return NextResponse.json({ error: "Sign in to view this chat." }, { status: 401 });

  const { agentId } = await params;
  try {
    const agent = await getOwnedAgent(agentId, userEmail);
    if (!agent) return NextResponse.json({ error: "Agent not found." }, { status: 404 });

    const messages = await db
      .select({ id: agentChatMessages.id, role: agentChatMessages.role, content: agentChatMessages.content, createdAt: agentChatMessages.createdAt })
      .from(agentChatMessages)
      .where(and(eq(agentChatMessages.agentId, agentId), eq(agentChatMessages.userEmail, userEmail)))
      .orderBy(asc(agentChatMessages.createdAt), asc(agentChatMessages.id));

    return NextResponse.json({ messages });
  } catch (error) {
    console.error("Failed to load agent chat history:", error);
    return NextResponse.json({ error: "Could not load this agent's chat history." }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) return NextResponse.json({ error: "Sign in to clear this chat." }, { status: 401 });

  const { agentId } = await params;
  try {
    const agent = await getOwnedAgent(agentId, userEmail);
    if (!agent) return NextResponse.json({ error: "Agent not found." }, { status: 404 });

    await db
      .delete(agentChatMessages)
      .where(and(eq(agentChatMessages.agentId, agentId), eq(agentChatMessages.userEmail, userEmail)));
    return NextResponse.json({ cleared: true });
  } catch (error) {
    console.error("Failed to clear agent chat history:", error);
    return NextResponse.json({ error: "Could not clear this agent's chat history." }, { status: 500 });
  }
}
