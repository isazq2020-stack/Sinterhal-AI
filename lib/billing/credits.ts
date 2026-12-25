import { PLAN_CATALOG, type PlanKey } from "./plan";

export function getPlanLimits(plan: PlanKey): {
  agentLimit: number | null;
  monthlyCredits: number | null;
} {
  const config = PLAN_CATALOG[plan];
  return {
    agentLimit: config.agentLimit,
    monthlyCredits: config.monthlyCredits,
  };
}

export function getUsagePercent(value: number, limit: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(limit) || limit <= 0) return 0;
  return Math.min(100, Math.max(0, (value / limit) * 100));
}
