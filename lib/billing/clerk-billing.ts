import type { PlanKey } from "./plan";

/** Clerk Dashboard plan IDs stored in env, used when syncing subscriptions server-side. */
export const CLERK_PLAN_ID_ENV_KEYS: Record<Exclude<PlanKey, "free">, string> = {
  starter: "CLERK_STARTER_PLAN_ID",
  pro: "CLERK_PRO_PLAN_ID",
  business: "CLERK_BUSINESS_PLAN_ID",
};

export function getClerkPlanId(plan: Exclude<PlanKey, "free">): string | undefined {
  const value = process.env[CLERK_PLAN_ID_ENV_KEYS[plan]]?.trim();
  return value || undefined;
}

/** Maps a Clerk plan ID (e.g. from a webhook payload) back to its plan key. */
export function getPlanKeyFromClerkId(planId: string | null | undefined): PlanKey | null {
  if (!planId) return null;
  for (const plan of ["starter", "pro", "business"] as const) {
    if (getClerkPlanId(plan) === planId) return plan;
  }
  return null;
}

/** True when a paid Clerk plan ID is configured for the plan. */
export function hasClerkPlanId(plan: Exclude<PlanKey, "free">): boolean {
  return Boolean(getClerkPlanId(plan));
}
