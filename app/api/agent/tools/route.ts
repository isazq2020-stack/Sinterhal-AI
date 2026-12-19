import { currentUser } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { AgentConfig, db } from "@/db";
import { allowedComposioToolkits, getOrCreateAgentSession } from "@/lib/get-agent-composio-session";

export async function GET(request: NextRequest) {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in to view tool connections." }, { status: 401 });
  }

  const agentId = request.nextUrl.searchParams.get("agentId");
  if (!agentId) {
    return NextResponse.json({ error: "An agent ID is required." }, { status: 400 });
  }

  try {
    const [agentConfig] = await db
      .select()
      .from(AgentConfig)
      .where(and(eq(AgentConfig.agentId, agentId), eq(AgentConfig.userEmail, userEmail)))
      .limit(1);

    if (!agentConfig) {
      return NextResponse.json({ error: "Agent not found." }, { status: 404 });
    }

    const session = await getOrCreateAgentSession(agentConfig, userEmail);
    const toolkitResult = await session.toolkits();
    const requiredToolkits = new Set(agentConfig.requiredToolkits ?? []);
    const tools = allowedComposioToolkits.filter((toolkit) => requiredToolkits.has(toolkit.slug)).map((toolkit) => {
    const sessionToolkit = toolkitResult.items.find(
      (item) => item.slug.toLowerCase() === toolkit.slug,
    );

    return {
      slug: toolkit.slug,
      name: toolkit.name,
      logo: toolkit.logo,
      connected: sessionToolkit?.connection?.isActive ?? false,
    };
  });

    return NextResponse.json({ tools });
  } catch (error) {
    console.error("Failed to load agent tool connections:", error);
    return NextResponse.json({ error: "Could not load tool connections." }, { status: 500 });
  }
}
