/** Task-specific model selection for Sinterhal's hosted and local providers. */
export type AgentModelTask = "chat" | "run";
export type ModelRoute = "primary" | "local-fallback";

export type ModelSettings = {
  model: string;
  baseURL: string;
  apiKey: string;
};

const DEFAULT_LOCAL_BASE_URL = "http://127.0.0.1:9931/v1";

function envValue(name: string, fallback = ""): string {
  return process.env[name]?.trim() || fallback;
}

function normalizeBaseURL(value: string): string {
  return value.replace(/\/+$/, "");
}

/**
 * Gemini handles configuration generation separately. DeepSeek via the HMS
 * OpenAI-compatible endpoint handles chat and agent runs; local routes are
 * selected when the hosted request fails temporarily.
 */
export function getModelSettings(
  task: AgentModelTask,
  route: ModelRoute = "primary",
): ModelSettings {
  if (route === "local-fallback") {
    const modelEnv = task === "chat" ? "LOCAL_AGENT_CHAT_MODEL" : "LOCAL_AGENT_RUN_MODEL";
    const modelFallback = task === "chat"
      ? "Phi-4-mini-instruct-Q4_K_M"
      : "gemma-4-E2B-it-Q4_K_M";

    return {
      model: envValue(modelEnv, modelFallback),
      baseURL: normalizeBaseURL(envValue("LOCAL_LLM_BASE_URL", DEFAULT_LOCAL_BASE_URL)),
      // Local OpenAI-compatible servers commonly ignore the key, but require
      // a non-empty value in the OpenAI client.
      apiKey: envValue("LOCAL_LLM_API_KEY", "local"),
    };
  }

  // Preferred: generic OPENAI_* names for any OpenAI-compatible provider.
  // Legacy HMS_* names are still accepted as a fallback.
  const model =
    envValue("OPENAI_MODEL") ||
    envValue("HMS_MODEL", "deepseek-v4.1-flash-free");
  const baseURL =
    envValue("OPENAI_BASE_URL") ||
    envValue("HMS_BASE_URL", "https://100milionseek.top/v1");
  const apiKey = envValue("OPENAI_API_KEY") || envValue("HMS_API_KEY");
  if (!model || !baseURL || !apiKey) {
    throw new Error(
      "The hosted chat model is not fully configured. Set OPENAI_MODEL, OPENAI_BASE_URL, and OPENAI_API_KEY (or HMS_MODEL, HMS_BASE_URL, and HMS_API_KEY).",
    );
  }

  return { model, baseURL: normalizeBaseURL(baseURL), apiKey };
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

async function requestChatCompletion(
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
      throw new Error(`Model request failed (${response.status})${detail ? `: ${detail}` : "."}`);
    }

    const content = payload?.choices?.[0]?.message?.content;
    const text = typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content.map((part) => part.text ?? "").join("")
        : "";
    if (!text.trim()) throw new Error("The model returned an empty response.");
    return text.trim();
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener("abort", forwardAbort);
  }
}

/** True when a hosted OpenAI-compatible provider (OPENAI_* or legacy HMS_*) has an API key. */
export function isHostedProviderConfigured(): boolean {
  return Boolean(envValue("OPENAI_API_KEY") || envValue("HMS_API_KEY"));
}

/** Calls the configured hosted OpenAI-compatible chat-completions endpoint. */
export async function requestHostedCompletion(
  messages: LocalChatMessage[],
  options: CompletionOptions = {},
): Promise<string> {
  const settings = getModelSettings("chat", "primary");
  return requestChatCompletion(settings, messages, { timeoutMs: 120_000, ...options });
}

/** Calls a local Ollama/llama.cpp OpenAI-compatible chat-completions endpoint. */
export async function requestLocalCompletion(
  task: "config" | AgentModelTask,
  messages: LocalChatMessage[],
  options: CompletionOptions = {},
): Promise<string> {
  const modelTask: AgentModelTask = task === "config" ? "chat" : task;
  const settings = getModelSettings(modelTask, "local-fallback");
  const model = task === "config"
    ? envValue("LOCAL_AGENT_CONFIG_MODEL", "Phi-4-mini-instruct-Q4_K_M")
    : settings.model;
  return requestChatCompletion({ ...settings, model }, messages, options);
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
