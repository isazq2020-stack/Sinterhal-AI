import { db, modelUsageEvents } from "@/db";

export type ModelUsageInput = {
  userEmail: string;
  agentId: string;
  task: string;
  provider: string;
  model: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  usageReported: boolean;
};

export async function recordModelUsage(input: ModelUsageInput): Promise<void> {
  await db.insert(modelUsageEvents).values(input);
}
