import { auth } from "@clerk/nextjs/server";
import {
  PLAN_CATALOG,
  PLAN_ORDER,
  type FeatureKey,
  type PlanDefinition,
  type PlanKey,
} from "./plan";

/** Reads the signed-in user's active plan from Clerk session claims. */
export async function getCurrentPlanKey(): Promise<PlanKey> {
  const { has } = await auth();

  for (const plan of [...PLAN_ORDER].reverse()) {
    if (plan === "free") continue;
    if (has({ plan })) return plan;
  }

  return "free";
}

export async function getCurrentPlan(): Promise<PlanDefinition> {
  const key = await getCurrentPlanKey();
  return PLAN_CATALOG[key];
}

export async function currentUserHasFeature(feature: FeatureKey): Promise<boolean> {
  const plan = await getCurrentPlan();
  return plan.features.includes(feature);
}

export async function currentUserHasAnyFeature(features: FeatureKey[]): Promise<boolean> {
  const plan = await getCurrentPlan();
  return features.some((feature) => plan.features.includes(feature));
}
