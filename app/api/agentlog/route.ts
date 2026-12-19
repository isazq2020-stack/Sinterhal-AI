import {NextRequest, NextResponse} from "next/server";
import {currentUser} from "@clerk/nextjs/server";
import { AgentConfig, AgentRun, db } from "@/db";
import { desc, eq } from "drizzle-orm";


export async function GET(req: NextRequest){
    const user = await currentUser();
    const result = await db.select({
        id: AgentRun.id,
        agentId: AgentRun.agentId,
        email: AgentRun.userEmail,
        status: AgentRun.status,
        output: AgentRun.output,
        error: AgentRun.error,
        scheduledFor: AgentRun.scheduledFor,
        timezone: AgentRun.timezone,
        startedAt: AgentRun.startedAt,
        completedAt: AgentRun.completedAt,
        createdAt: AgentRun.createdAt,
        name: AgentConfig.name,
        agentImage: AgentConfig?.agentImage,
        description: AgentConfig?.description,
        task: AgentConfig.objective,
    }).from(AgentRun)
    .leftJoin(AgentConfig,eq(AgentRun.agentId,AgentConfig.agentId))
    .where(eq(AgentRun.userEmail,user?.primaryEmailAddress?.emailAddress??'')).orderBy(desc(AgentRun.createdAt))
    return NextResponse.json(result)
}
