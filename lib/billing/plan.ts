export type PlanKey = "free" | "starter" | "pro" | "business";

export type FeatureKey =
  | "manual_runs"
  | "flash_models"
  | "core_integrations"
  | "scheduled_runs"
  | "premium_models"
  | "priority_support"
  | "top_models"
  | "browser_research"
  | "hourly_schedules"
  | "exports"
  | "webhooks"
  | "team_workspace"
  | "api_access"
  | "audit_logs";

export type FeatureDefinition = {
  key: FeatureKey;
  name: string;
  description: string;
};

export type PlanDefinition = {
  key: PlanKey;
  name: string;
  description: string;
  priceMonthly: number;
  /** Monthly-equivalent rate billed annually (what Clerk's "Annual base fee" field expects). */
  priceAnnualMonthlyEquivalent: number | null;
  agentLimit: number | null;
  monthlyCredits: number | null;
  features: FeatureKey[];
  highlighted?: boolean;
};

export const FEATURES: Record<FeatureKey, FeatureDefinition> = {
  manual_runs: {
    key: "manual_runs",
    name: "Manual runs",
    description: "Run agents on demand from the dashboard or chat.",
  },
  flash_models: {
    key: "flash_models",
    name: "Flash models",
    description: "Access to fast, lightweight models for everyday tasks.",
  },
  core_integrations: {
    key: "core_integrations",
    name: "Core integrations",
    description: "Connect Gmail, Calendar, Slack, Notion, Sheets, Docs, Reddit, and GitHub.",
  },
  scheduled_runs: {
    key: "scheduled_runs",
    name: "Scheduled runs",
    description: "Let agents run automatically on daily or weekly schedules.",
  },
  premium_models: {
    key: "premium_models",
    name: "Premium models",
    description: "Access to stronger paid models with better reasoning and tool use.",
  },
  priority_support: {
    key: "priority_support",
    name: "Priority support",
    description: "Get faster help from the Sinterhal team.",
  },
  top_models: {
    key: "top_models",
    name: "Top-tier models",
    description: "Access to the most capable flagship and reasoning models.",
  },
  browser_research: {
    key: "browser_research",
    name: "Browser research",
    description: "Research current pages, prices, and news with Browserbase.",
  },
  hourly_schedules: {
    key: "hourly_schedules",
    name: "Hourly schedules",
    description: "Run agents as often as every hour.",
  },
  exports: {
    key: "exports",
    name: "Result exports",
    description: "Export run results as Markdown or CSV.",
  },
  webhooks: {
    key: "webhooks",
    name: "Webhooks",
    description: "Send completed run results to your own endpoints.",
  },
  team_workspace: {
    key: "team_workspace",
    name: "Shared workspace",
    description: "Invite teammates and share agents, integrations, and results.",
  },
  api_access: {
    key: "api_access",
    name: "API access",
    description: "Trigger agents and fetch results programmatically.",
  },
  audit_logs: {
    key: "audit_logs",
    name: "Audit logs",
    description: "Review workspace activity and changes.",
  },
};

const STARTER_FEATURES: FeatureKey[] = [
  "manual_runs",
  "flash_models",
  "core_integrations",
  "scheduled_runs",
  "premium_models",
  "priority_support",
];

const PRO_FEATURES: FeatureKey[] = [
  ...STARTER_FEATURES,
  "top_models",
  "browser_research",
  "hourly_schedules",
  "exports",
  "webhooks",
];

const BUSINESS_FEATURES: FeatureKey[] = [
  ...PRO_FEATURES,
  "team_workspace",
  "api_access",
  "audit_logs",
];

export const PLAN_CATALOG: Record<PlanKey, PlanDefinition> = {
  free: {
    key: "free",
    name: "Free",
    description:
      "Try Sinterhal AI with 3 agents, 1,000 monthly credits, manual runs, and free flash models.",
    priceMonthly: 0,
    priceAnnualMonthlyEquivalent: null,
    agentLimit: null,
    monthlyCredits: null,
    features: ["manual_runs", "flash_models", "core_integrations"],
  },
  starter: {
    key: "starter",
    name: "Starter",
    description:
      "For individuals automating everyday work — 10 agents, 10,000 monthly credits, scheduled runs, and stronger models.",
    priceMonthly: 10,
    priceAnnualMonthlyEquivalent: 8.33,
    agentLimit: 10,
    monthlyCredits: 10000,
    features: STARTER_FEATURES,
  },
  pro: {
    key: "pro",
    name: "Pro",
    description:
      "For power users — 25 agents, 35,000 monthly credits, hourly schedules, top-tier models, browser research, and exports.",
    priceMonthly: 29,
    priceAnnualMonthlyEquivalent: 24.17,
    agentLimit: 25,
    monthlyCredits: 35000,
    features: PRO_FEATURES,
    highlighted: true,
  },
  business: {
    key: "business",
    name: "Business",
    description:
      "For teams running agents at scale — 50 agents, 80,000 monthly credits, top models, shared workspace, API access, and priority support.",
    priceMonthly: 50,
    priceAnnualMonthlyEquivalent: 41.67,
    agentLimit: 50,
    monthlyCredits: 80000,
    features: BUSINESS_FEATURES,
  },
};

export const PLAN_ORDER: PlanKey[] = ["free", "starter", "pro", "business"];

export type PlanChecker = (params: { plan: string }) => boolean;

/** Resolves the highest active Clerk plan slug for the current user. */
export function resolvePlanKey(has: PlanChecker): PlanKey {
  for (const plan of [...PLAN_ORDER].reverse()) {
    if (plan === "free") continue;
    try {
      if (has({ plan })) return plan;
    } catch {
      // Ignore checks while Clerk billing is unavailable.
    }
  }
  return "free";
}

export function getPlanFeatures(plan: PlanKey): FeatureDefinition[] {
  return PLAN_CATALOG[plan].features.map((feature) => FEATURES[feature]);
}
