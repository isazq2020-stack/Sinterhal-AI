import { boolean, index, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull().unique(),
  agentCredits: integer("agentCredits"),
  usageCredits: integer("usageCredits"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const tools = pgTable("tools", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  name: varchar("name", { length: 150 }).notNull(),
  description: text("description"),

  category: varchar("category", { length: 100 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  provider: varchar("provider", { length: 100 }).notNull(),

  icon: varchar("icon", { length: 100 }),
  status: varchar("status", { length: 50 }).default("active"),
  requiresAuth: boolean("requires_auth").default(false),
  authType: varchar("auth_type", { length: 50 }),
  authProvider: varchar("auth_provider", { length: 100 }),

  capabilities: jsonb("capabilities").$type<string[]>().default([]),
  useCases: jsonb("use_cases").$type<string[]>().default([]),
  permissions: jsonb("permissions").$type<string[]>().default([]),
  approvalRules: jsonb("approval_rules").$type<Record<string, boolean>>(),
  config: jsonb("config").$type<Record<string, any>>(),

  riskLevel: varchar("risk_level", { length: 30 }).default("low"),

  canRead: boolean("can_read").default(false),
  canWrite: boolean("can_write").default(false),
  canDelete: boolean("can_delete").default(false),
  canExecute: boolean("can_execute").default(true),

  enabled: boolean("enabled").default(true),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});


export const AgentConfig = pgTable("agentConfig",{
  id: serial("id").primaryKey(),
  userEmail: text('email').references(() => users.email),
  agentId: varchar('agentId').notNull().unique(),
  name: varchar('name'),
  agentImage: varchar('agentImage'),
  description: text('description'),
  instructions: text('instructions'),
  objective: varchar('objective'),
  tools: jsonb('tools'),
  skills: jsonb('skills'),
  schedule: jsonb('schedule'),
  outputFormat: text('outputFormat'),
  status: varchar('status').default('active'),
  composioSessionId: varchar('composioSessionId'),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  requiredToolkits: jsonb("requiredToolkits").$type<string[]>().notNull().default([]),
  disabledToolkits: jsonb("disabledToolkits").$type<string[]>().notNull().default([]),
}); 

export const agentChatMessages = pgTable("agent_chat_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  agentId: varchar("agent_id").notNull().references(() => AgentConfig.agentId, { onDelete: "cascade" }),
  userEmail: text("user_email").notNull().references(() => users.email, { onDelete: "cascade" }),
  role: varchar("role", { length: 20 }).$type<"user" | "assistant">().notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * Provider-reported model usage for agent runs. Token counts are observable
 * usage, not a USD charge; provider prices vary by model and may change.
 */
export const modelUsageEvents = pgTable(
  "model_usage_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userEmail: text("user_email").notNull(),
    agentId: varchar("agent_id").notNull(),
    task: varchar("task", { length: 30 }).notNull(),
    provider: varchar("provider", { length: 150 }).notNull(),
    model: varchar("model", { length: 200 }).notNull(),
    requests: integer("requests").notNull().default(0),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    totalTokens: integer("total_tokens").notNull().default(0),
    usageReported: boolean("usage_reported").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("model_usage_user_created_idx").on(table.userEmail, table.createdAt),
    index("model_usage_agent_created_idx").on(table.agentId, table.createdAt),
  ],
);

/** Atomic daily execution counter used to guard hosted model spend. */
export const dailyAgentUsage = pgTable(
  "daily_agent_usage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userEmail: text("user_email").notNull(),
    dayKey: varchar("day_key", { length: 10 }).notNull(),
    runCount: integer("run_count").notNull().default(0),
  },
  (table) => [
    uniqueIndex("daily_agent_usage_user_day_unique").on(table.userEmail, table.dayKey),
  ],
);

export type AgentRunStatus =
  | "scheduled"
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export const AgentRun = pgTable(
  "agentRun",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    agentId: varchar("agentId")
      .notNull()
      .references(() => AgentConfig.agentId),

    userEmail: text("email").notNull(),

    scheduledFor: timestamp("scheduled_for", {
      withTimezone: true,
    }).notNull(),

    timezone: varchar("timezone", {
      length: 100,
    }).notNull(),

    status: varchar("status")
      .$type<AgentRunStatus>()
      .default("scheduled")
      .notNull(),

    output: jsonb("output"),
    error: text("error"),

    queuedAt: timestamp("queued_at", {
      withTimezone: true,
    }),

    startedAt: timestamp("started_at", {
      withTimezone: true,
    }),

    completedAt: timestamp("completed_at", {
      withTimezone: true,
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  table => [
    uniqueIndex("unique_agent_occurrence").on(
      table.agentId,
      table.scheduledFor,
    ),

    index("agent_run_schedule_lookup").on(
      table.status,
      table.scheduledFor,
    ),
  ]
);


export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
