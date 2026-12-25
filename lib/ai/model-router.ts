/** Task-specific model selection for Sinterhal's hosted and local providers. */
export type AgentModelTask = "chat" | "run";
export type ModelTask = AgentModelTask | "config";
export type ModelRoute = "primary" | "local-fallback";

export type ModelSettings = {
  model: string;
  baseURL: string;
  apiKey: string;
  provider?: string;
};

const DEFAULT_LOCAL_BASE_URL = "http://127.0.0.1:9931/v1";

type ProviderKey =
  | "motapi"
  | "tokenHarbor"
  | "openai"
  | "hms"
  | "blueminds"
  | "freepi"
  | "zai"
  | "tokenrouter"
  | "sandbase"
  | "deepseek"
  | "tokenrouter2";

type ProviderEnv = {
  label: string;
  baseURL: string;
  apiKey: string;
  model: string;
};

const PROVIDERS: Record<ProviderKey, ProviderEnv> = {
  motapi: {
    label: "MotAPI",
    baseURL: "MOTAPI_BASE_URL",
    apiKey: "MOTAPI_API_KEY",
    model: "MOTAPI_MODEL",
  },
  tokenHarbor: {
    label: "Token Harbor",
    baseURL: "TOKEN_HARBOR_BASE_URL",
    apiKey: "TOKEN_HARBOR_API_KEY",
    model: "TOKEN_HARBOR_MODEL",
  },
  openai: {
    label: "OpenAI-compatible",
    baseURL: "OPENAI_BASE_URL",
    apiKey: "OPENAI_API_KEY",
    model: "OPENAI_MODEL",
  },
  hms: {
    label: "HMS / Token Harbor",
    baseURL: "HMS_BASE_URL",
    apiKey: "HMS_API_KEY",
    model: "HMS_MODEL",
  },
  blueminds: {
    label: "BlueMinds",
    baseURL: "BLUEMINDS_BASE_URL",
    apiKey: "BLUEMINDS_API_KEY",
    model: "BLUEMINDS_MODEL",
  },
  freepi: {
    label: "FreePi",
    baseURL: "FREEPI_BASE_URL",
    apiKey: "FREEPI_API_KEY",
    model: "FREEPI_MODEL",
  },
  zai: {
    label: "Z.ai",
    baseURL: "ZAI_BASE_URL",
    apiKey: "ZAI_API_KEY",
    model: "ZAI_MODEL",
  },
  tokenrouter: {
    label: "TokenRouter",
    baseURL: "TR_BASE_URL",
    apiKey: "TR_API_KEY",
    model: "TR_MODEL",
  },
  sandbase: {
    label: "SandBase",
    baseURL: "SANDBASE_BASE_URL",
    apiKey: "SANDBASE_API_KEY",
    model: "SANDBASE_MODEL",
  },
  deepseek: {
    label: "DeepSeek",
    baseURL: "DEEPSEEK_BASE_URL",
    apiKey: "DEEPSEEK_API_KEY",
    model: "DEEPSEEK_MODEL",
  },
  tokenrouter2: {
    label: "TokenRouter #2",
    baseURL: "TR2_BASE_URL",
    apiKey: "TR2_API_KEY",
    model: "TR2_MODEL",
  },
};

/** The dedicated providers for each job, tried in order. */
const PRIMARY_CHAINS: Record<ModelTask, ProviderKey[]> = {
  // Config is infrequent but token-heavy, so 3 solid JSON-capable providers.
  config: ["motapi", "tokenHarbor", "tokenrouter"],
  // Runs are tool-heavy and burn the most tokens, so they get 5 providers.
  run: ["openai", "hms", "freepi", "tokenrouter", "motapi"],
  // Chat uses two TokenRouter accounts + FreePi (3 fast, tool-capable providers).
  chat: ["tokenrouter2", "tokenrouter", "freepi"],
};

/** Emergency fallbacks after a job's dedicated providers are exhausted. */
const FALLBACK_ORDER: ProviderKey[] = [
  "openai",
  "freepi",
  "tokenHarbor",
  "motapi",
  "blueminds",
  "hms",
  "zai",
  "tokenrouter",
  "sandbase",
  "deepseek",
  "tokenrouter2",
];

const PROVIDER_ALIASES: Record<string, ProviderKey> = {
  motapi: "motapi",
  tokenharbor: "tokenHarbor",
  "token-harbor": "tokenHarbor",
  token_harbor: "tokenHarbor",
  openai: "openai",
  hms: "hms",
  blueminds: "blueminds",
  "blue-minds": "blueminds",
  freepi: "freepi",
  "free-pi": "freepi",
  zai: "zai",
  "z.ai": "zai",
  z_ai: "zai",
  tokenrouter: "tokenrouter",
  "token-router": "tokenrouter",
  tr: "tokenrouter",
  sandbase: "sandbase",
  "sand-base": "sandbase",
  "sandbase.ai": "sandbase",
  deepseek: "deepseek",
  ds: "deepseek",
  tokenrouter2: "tokenrouter2",
  "token-router-2": "tokenrouter2",
  tr2: "tokenrouter2",
};

/** Optional comma-separated override, e.g. RUN_PROVIDER_ORDER=openai,freepi,hms */
function providerOrderFromEnv(task: ModelTask): ProviderKey[] | null {
  const raw = envValue(`${task.toUpperCase()}_PROVIDER_ORDER`);
  if (!raw) return null;

  const parsed = raw
    .split(",")
    .map((value) => PROVIDER_ALIASES[value.trim().toLowerCase()])
    .filter((value): value is ProviderKey => Boolean(value));

  return parsed.length > 0 ? parsed : null;
}

const MAX_CANDIDATES: Record<ModelTask, number> = {
  config: 3,
  run: 5,
  chat: 3,
};

function envValue(name: string, fallback = ""): string {
  return process.env[name]?.trim() || fallback;
}

function normalizeBaseURL(value: string): string {
  return value.replace(/\/+$/, "");
}

function readProvider(key: ProviderKey): ModelSettings | null {
  const definition = PROVIDERS[key];
  const apiKey = envValue(definition.apiKey);
  const baseURL = envValue(definition.baseURL);
  const model = envValue(definition.model);
  if (!apiKey || !baseURL || !model) return null;
  return {
    model,
    baseURL: normalizeBaseURL(baseURL),
    apiKey,
    provider: definition.label,
  };
}

/**
 * Ordered hosted providers for a task: its dedicated providers first, then
 * any other configured provider as an emergency fallback.
 */
export function getHostedModelCandidates(task: ModelTask): ModelSettings[] {
  const override = providerOrderFromEnv(task);
  const ordered = override ?? [
    ...PRIMARY_CHAINS[task],
    ...FALLBACK_ORDER.filter((key) => !PRIMARY_CHAINS[task].includes(key)),
  ];
  const candidates: ModelSettings[] = [];

  for (const key of ordered) {
    const settings = readProvider(key);
    if (!settings) continue;
    if (candidates.some((candidate) => candidate.provider === settings.provider)) continue;
    candidates.push(settings);
    if (candidates.length === MAX_CANDIDATES[task]) break;
  }

  return candidates;
}

/** True when at least one hosted provider is configured for the task. */
export function hasHostedProviders(task: ModelTask): boolean {
  return getHostedModelCandidates(task).length > 0;
}

/**
 * Local model fallback is strictly for local development. It is never used on
 * Vercel or in production, even if local model variables are present.
 */
export function isLocalModelFallbackEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && !process.env.VERCEL;
}

/** Settings for the local llama.cpp fallback model used by a task. */
export function getLocalModelSettings(task: ModelTask): ModelSettings {
  const model = task === "config"
    ? envValue("LOCAL_AGENT_CONFIG_MODEL", "Phi-4-mini-instruct-Q4_K_M")
    : task === "chat"
      ? envValue("LOCAL_AGENT_CHAT_MODEL", "Phi-4-mini-instruct-Q4_K_M")
      : envValue("LOCAL_AGENT_RUN_MODEL", "gemma-4-E2B-it-Q4_K_M");

  return {
    model,
    baseURL: normalizeBaseURL(envValue("LOCAL_LLM_BASE_URL", DEFAULT_LOCAL_BASE_URL)),
    apiKey: envValue("LOCAL_LLM_API_KEY", "local"),
    provider: "Local llama.cpp",
  };
}

export type LocalChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type CompletionOptions = {
  signal?: AbortSignal;
  jsonMode?: boolean;
  timeoutMs?: number;
};

/** Calls an OpenAI-compatible chat-completions endpoint. */
export async function requestModelCompletion(
  settings: ModelSettings,
  messages: LocalChatMessage[],
  options: CompletionOptions = {},
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(new Error("Model request timed out.")),
    options.timeoutMs ?? 90_000,
  );
  const forwardAbort = () => controller.abort(options.signal?.reason);

  if (options.signal?.aborted) forwardAbort();
  else options.signal?.addEventListener("abort", forwardAbort, { once: true });

  try {
    const response = await fetch(`${settings.baseURL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: settings.model,
        messages,
        temperature: 0.2,
        ...(options.jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    const payload = await response.json().catch(() => null) as {
      error?: { message?: string } | string;
      choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
    } | null;

    if (!response.ok) {
      const detail = typeof payload?.error === "string"
        ? payload.error
        : payload?.error?.message;
      throw new Error(`${settings.provider ?? "Model"} request failed (${response.status})${detail ? `: ${detail}` : "."}`);
    }

    const content = payload?.choices?.[0]?.message?.content;
    const text = typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content.map((part) => part.text ?? "").join("")
        : "";
    if (!text.trim()) throw new Error(`${settings.provider ?? "The model"} returned an empty response.`);
    return text.trim();
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener("abort", forwardAbort);
  }
}

/** Calls a local Ollama/llama.cpp OpenAI-compatible chat-completions endpoint. */
export async function requestLocalCompletion(
  task: ModelTask,
  messages: LocalChatMessage[],
  options: CompletionOptions = {},
): Promise<string> {
  return requestModelCompletion(getLocalModelSettings(task), messages, options);
}

/** Avoid falling back on validation errors or other non-provider failures. */
export function isTemporaryModelProviderError(error: unknown): boolean {
  const errorName = typeof error === "object" && error !== null && "name" in error
    ? String((error as { name?: unknown }).name)
    : "";
  const status = typeof error === "object" && error !== null && "status" in error
    ? Number((error as { status?: unknown }).status)
    : Number.NaN;
  const message = error instanceof Error ? error.message : String(error);
  return errorName === "AbortError" || [402, 408, 409, 425, 429, 500, 502, 503, 504].includes(status) ||
    /\b(402|408|409|425|429|500|502|503|504)\b|rate.?limit|quota|insufficient.?credit|credit.{0,20}(exhaust|deplet|limit)|temporarily unavailable|timed? out|timeout|operation was aborted|abort_err|ECONNREFUSED|ECONNRESET|ENOTFOUND/i.test(message);
}