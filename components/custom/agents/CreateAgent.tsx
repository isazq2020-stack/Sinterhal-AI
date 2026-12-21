"use client";

import { useRef, useState } from "react";
import axios from "axios";
import { ArrowUp, BriefcaseBusiness, CalendarDays, Globe, Loader2, Loader2Icon, Mail, Plus, StopCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AIAgentsQuestions } from "@/components/custom/agents/AIAgentsQuestions";
import type { ClarificationAnswers } from "@/components/custom/agents/AIAgentsQuestions";
import NewAgentCard from "./NewAgentCard";
import { toast } from "@/components/ui/toast";

type AgentConfigResp = {
    status: "needs_clarification" | "ready";
    clarificationQuestions: ClarificationQuestionType[];
    config?: AgentConfiguration;
    timezone?: string;
};

type AgentConfiguration = {
    name: string;
    description: string;
    goal: string;
    trigger: {
      type: "manual" | "scheduled" | "event";
      details: string;
      time?: string;
      frequency?: "hourly" | "daily" | "weekly" | "monthly";
    };
    skills: string[];
    tools: { name: string; purpose: string }[];
    steps: { id: string; instruction: string; tool: string; requiresApproval: boolean }[];
    output: { destination: string; format: string };
    requiredToolkits: string[],
};

type ClarificationQuestionType = {
    id: string,
    question: string,
    type: "single_select" | "multi_select" | "text",
    options: string[],
    allowCustom: boolean,
    customPlaceholder: string,
}

function isCompleteAgentResult(result: AgentConfigResp): boolean {
  if (result.status !== "ready") return true;
  const config = result.config;
  return Boolean(
    config &&
    typeof config.name === "string" &&
    typeof config.description === "string" &&
    typeof config.goal === "string" &&
    config.trigger && typeof config.trigger.type === "string" &&
    Array.isArray(config.skills) &&
    Array.isArray(config.requiredToolkits) &&
    Array.isArray(config.tools) &&
    Array.isArray(config.steps) && config.steps.length > 0 &&
    config.output && typeof config.output.destination === "string" && typeof config.output.format === "string",
  );
}

const quickSuggestions = [
  {
    label: "Find AI Jobs",
    prompt: "Find the latest AI developer jobs posted this week and summarize the best matches.",
  },
  {
    label: "Inbox Summary",
    prompt: "Check my inbox and summarize the most important emails, highlighting anything that needs a reply.",
  },
  {
    label: "Research Topic",
    prompt: "Research a topic across the web, compare multiple sources, and provide a concise summary with citations.",
  },
  {
    label: "Plan My Day",
    prompt: "Check my calendar and upcoming tasks, then create a prioritized plan for my day.",
  },
];

const templates = [
  {
    title: "Find latest jobs",
    description: "Search the web for the latest jobs matching my profile and summarize the best opportunities.",
    icon: BriefcaseBusiness,
    iconBg: "bg-orange-100",
    iconColor: "text-orange-600",
    border: "hover:border-orange-300",
    glow: "hover:shadow-orange-100",
  },
  {
    title: "Daily inbox summary",
    description: "Summarize important emails and highlight what needs my attention or a reply.",
    icon: Mail,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
    border: "hover:border-blue-300",
    glow: "hover:shadow-blue-100",
  },
  {
    title: "Research a topic",
    description: "Search the web for a topic, compare reliable sources, and prepare a cited summary.",
    icon: Globe,
    iconBg: "bg-violet-100",
    iconColor: "text-violet-600",
    border: "hover:border-violet-300",
    glow: "hover:shadow-violet-100",
  },
  {
    title: "Plan my day",
    description: "Review my calendar and tasks, then create a prioritized plan for today.",
    icon: CalendarDays,
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
    border: "hover:border-emerald-300",
    glow: "hover:shadow-emerald-100",
  },
];
export type CreatedAgentType={
    id: number,
    userEmail: string,
    agentId: string,
    name: string,
    agentImage: string,
    description: string,
    instructions: string,
    objective: string,
    tools: any,
    skills: string[],
    schedule: AgentSchedule,
    outputFormat: string,
    status: string,
    createdAt: string,
    composioSessionId?: string,
    requiredToolkits: string[],
    disabledToolkits?: string[],
}

export type AgentSchedule={
    type: "once" | "recurring" | "manual" | "scheduled" | "event",
    frequency?: "hourly" | "daily" | "weekly" | "monthly",
    time?: string,
    details?: string,
    timezone?: string,
}
export function CreateAgent() {
  const [prompt, setPrompt] = useState("");
  const [configResult, setConfigResult] = useState<AgentConfigResp | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [creatingAgent, setCreatingAgent] = useState(false);
  const requestController = useRef<AbortController | null>(null);
  const retryRequest = useRef<(() => Promise<void>) | null>(null);
  const [createdAgent,setCreatedAgent] = useState<CreatedAgentType|null>(null)

  const getBrowserTimezone = async () => {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  };

  const OnSubmit = async (answers?: ClarificationAnswers) => {
    if (!prompt.trim()) {
      setSubmitError("Enter a prompt before creating an agent.");
      return;
    }

    const timezone = await getBrowserTimezone();

    setLoading(true);
    setSubmitError(null);
    setConfigResult(null);
    setCreatedAgent(null);
    const controller = new AbortController();
    requestController.current = controller;
    retryRequest.current = () => OnSubmit(answers);

    try {
      const result = await axios.post(
        "/api/agent/configure",
        { prompt: prompt.trim(), answers, timezone: timezone },
        { signal: controller.signal },
      );
      const generatedResult = result.data as AgentConfigResp;
      if (!isCompleteAgentResult(generatedResult)) {
        setSubmitError("The model returned an empty agent configuration. Restart the dev server and try again.");
        return;
      }
      setConfigResult(generatedResult);
      toast.add({
        type: generatedResult.status === "ready" ? "success" : "info",
        title: generatedResult.status === "ready"
          ? "Agent configuration is ready."
          : "A few details are needed to finish your agent.",
      });
      retryRequest.current = null;
    } catch (error: unknown) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        setSubmitError("Generation stopped. The agent configuration was not added.");
        return;
      }

      const message = axios.isAxiosError(error)
        ? error.response?.data?.error ?? error.message
        : "Could not create the agent configuration. Try again.";
      setSubmitError(String(message));
      console.error("Agent configuration request failed:", error);
    } finally {
      if (requestController.current === controller) {
        requestController.current = null;
      }
      setLoading(false);
    }
  }

  const stopGeneration = () => requestController.current?.abort();
  const onComplete = async (answers: ClarificationAnswers) => {
    const controller = new AbortController();
    requestController.current = controller;
    setLoading(true);
    setSubmitError(null);
    const updatedPrompt = prompt.trim();
    retryRequest.current = () => onComplete(answers);
    try {
      const result = await axios.post(
        "/api/agent/configure",
        { prompt: updatedPrompt.trim(), answers, timezone: await getBrowserTimezone() },
        { signal: controller.signal },
      );
      const generatedResult = result.data as AgentConfigResp;
      if (!isCompleteAgentResult(generatedResult)) {
        setSubmitError("The model returned an empty agent configuration. Restart the dev server and try again.");
        return;
      }
      setConfigResult(generatedResult);
      toast.add({
        type: generatedResult.status === "ready" ? "success" : "info",
        title: generatedResult.status === "ready"
          ? "Agent configuration is ready."
          : "A few details are needed to finish your agent.",
      });
      retryRequest.current = null;
    } catch (error: unknown) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        setSubmitError("Generation stopped. The agent configuration was not added.");
        return;
      }

      const message = axios.isAxiosError(error)
        ? error.response?.data?.error ?? error.message
        : "Could not create the agent configuration. Try again.";
      setSubmitError(String(message));
      console.error("Agent configuration request failed:", error);
    } finally {
      if (requestController.current === controller) {
        requestController.current = null;
      }
      setLoading(false);
    }
  }

  const onCreateAgent = async () => {
    if (!configResult?.config) {
      setSubmitError("Generate a valid agent configuration before creating the agent.");
      return;
    }

    const controller = new AbortController();
    requestController.current = controller;
    setCreatingAgent(true);
    setSubmitError(null);
    retryRequest.current = () => onCreateAgent();

    try {
      const result = await axios.post(
        "/api/agent",
        { config: configResult.config, timezone: configResult.timezone ?? await getBrowserTimezone() },
        { signal: controller.signal },
      );
      const agent = result.data?.createdAgent as CreatedAgentType | undefined;
      if (!agent) {
        throw new Error("The server did not return the saved agent.");
      }

      setCreatedAgent(agent);
      toast.add({
        type: "success",
        title: `${agent.name || "Agent"} has been created successfully.`,
      });
      retryRequest.current = null;
    } catch (error: unknown) {
      if (axios.isCancel(error) || controller.signal.aborted) {
        setSubmitError("Agent creation was stopped before it finished saving.");
        return;
      }

      const message = axios.isAxiosError(error)
        ? error.response?.data?.error ?? error.message
        : error instanceof Error ? error.message : "Could not save the agent. Try again.";
      setSubmitError(String(message));
      console.error("Agent save request failed:", error);
    } finally {
      if (requestController.current === controller) {
        requestController.current = null;
      }
      setCreatingAgent(false);
    }
  };

  return (
    <div className="mt-5 ">
        <div>
            <h2 className="text-2xl font-semibold tracking-tight">Create New Agent</h2>
            <p className="mt-1 text-sm text-muted-foreground">
                Ask what type of Agent you want to create, Type your goal, task or workflow
            </p>
            {/* Prompt Box */}
            <div className="w-full border rounded-2xl bg-background p-3 mt-5 shadow-lg shadow-purple-100 hover:shadow-purple-200">
                <textarea
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    className="min-h-[90px] w-full resize-none bg-transparent px-2 py-2 text-sm outline-none"
                    placeholder="Describe the Agent you want to create...."
                />
                <div className="flex items-center justify-between">
                    <div>
                        <Button variant={'ghost'} size={'icon'}>
                            <Plus/>
                        </Button>
                    </div>
                    <Button disabled={loading} onClick={() => OnSubmit()} size={'icon'} className="h-9 w-9 rounded-full bg-purple-600">
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp/>}
                    </Button>
                </div>
            </div>

            {submitError && (
                <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
                    <span>{submitError}</span>
                    {retryRequest.current && (
                      <Button type="button" size="sm" variant="outline" onClick={() => void retryRequest.current?.()} disabled={loading}>
                        Try again
                      </Button>
                    )}
                </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
                {quickSuggestions.map((suggestion, index) => (
                    <Button
                        key={index}
                        variant="outline"
                        onClick={() => setPrompt(suggestion.prompt)}
                        className="text-purple-700 hover:bg-purple-200 hover:border-purple-700"
                    >
                        {suggestion.label}
                    </Button>
                ))}
            </div>

            {loading ? <div className="mt-7 flex items-center gap-3 rounded-xl border p-5 shadow">
                <Loader2Icon className="animate-spin" aria-hidden="true" />
                <h2 className="flex-1">Generating agent configuration…</h2>
                <Button type="button" variant="outline" onClick={stopGeneration}>
                    <StopCircle aria-hidden="true" />
                    Stop
                </Button>
            </div>:

            !configResult && <div className="mt-10">
                <h2 className="flex text-lg justify-between items-center font-semibold ">Get Started
                    <span className="text-sm font-medium">View All</span>
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {templates.map((template) => {
                        const Icon = template.icon;

                        return (
                            <Button
                                key={template.title}
                                type="button"
                                variant="outline"
                                onClick={() => setPrompt(template.description)}
                                className={`h-auto min-h-28 w-full flex-col items-start justify-start gap-3 whitespace-normal rounded-xl p-4 text-left transition-shadow hover:shadow-md ${template.border} ${template.glow}`}
                            >
                                <span className={`flex size-9 items-center justify-center rounded-lg ${template.iconBg}`}>
                                    <Icon className={`size-5 ${template.iconColor}`} aria-hidden="true" />
                                </span>
                                <span className="flex flex-col items-start gap-1">
                                    <span className="font-medium">{template.title}</span>
                                    <span className="text-xs font-normal text-muted-foreground">
                                        {template.description}
                                    </span>
                                </span>
                            </Button>
                        );
                    })}
                </div>
            </div>}

            {configResult && configResult?.status === "needs_clarification" && (
                <div className="p-5 border rounded-2xl">
                    <AIAgentsQuestions
                    questions={configResult.clarificationQuestions}
                    onComplete={onComplete}
                    loading={loading}
                />
                </div>
            )}

            {configResult?.status === "ready" && configResult.config && !createdAgent && (
                <div className="mt-5 flex justify-end">
                    <Button
                        type="button"
                        onClick={onCreateAgent}
                        disabled={creatingAgent}
                        className="bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white hover:from-violet-700 hover:to-fuchsia-700"
                    >
                        {creatingAgent ? (
                            <>
                                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                                Creating agent...
                            </>
                        ) : "Create Agent"}
                    </Button>
                </div>
            )}

            {createdAgent && <NewAgentCard createdAgent={createdAgent} onUpdated={setCreatedAgent} />}
        </div>
    </div>
  );
}
