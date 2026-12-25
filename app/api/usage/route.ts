import { currentUser } from "@clerk/nextjs/server";
import { and, desc, eq, gte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, modelUsageEvents } from "@/db";

export async function GET() {
  const user = await currentUser();
  const userEmail = user?.primaryEmailAddress?.emailAddress;
  if (!userEmail) {
    return NextResponse.json({ error: "Sign in to view model usage." }, { status: 401 });
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ error: "Usage database is not configured." }, { status: 503 });
  }

  try {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const events = await db
      .select({
        id: modelUsageEvents.id,
        task: modelUsageEvents.task,
        provider: modelUsageEvents.provider,
        model: modelUsageEvents.model,
        requests: modelUsageEvents.requests,
        inputTokens: modelUsageEvents.inputTokens,
        outputTokens: modelUsageEvents.outputTokens,
        totalTokens: modelUsageEvents.totalTokens,
        usageReported: modelUsageEvents.usageReported,
        createdAt: modelUsageEvents.createdAt,
      })
      .from(modelUsageEvents)
      .where(
        and(
          eq(modelUsageEvents.userEmail, userEmail),
          gte(modelUsageEvents.createdAt, since),
        ),
      )
      .orderBy(desc(modelUsageEvents.createdAt))
      .limit(100);
    return NextResponse.json({
      periodDays: 30,
      eventCount: events.length,
      totals: events.reduce(
        (totals, event) => ({
          requests: totals.requests + event.requests,
          inputTokens: totals.inputTokens + event.inputTokens,
          outputTokens: totals.outputTokens + event.outputTokens,
          totalTokens: totals.totalTokens + event.totalTokens,
          unreportedEvents: totals.unreportedEvents + (event.usageReported ? 0 : 1),
        }),
        { requests: 0, inputTokens: 0, outputTokens: 0, totalTokens: 0, unreportedEvents: 0 },
      ),
      events,
      note: "Token usage is provider-reported where available. This is not a USD billing total.",
    });
  } catch (error) {
    console.error("Failed to load model usage:", error);
    return NextResponse.json({ error: "Could not load model usage." }, { status: 500 });
  }
}
