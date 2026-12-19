"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Input } from "@base-ui/react";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Shuffle, X } from "lucide-react";
import type { CreatedAgentType } from "./CreateAgent";
import { toast } from "@/components/ui/toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import axios from "axios";

type EditableTool = {
  name: string;
  connected: boolean;
  slug: string,
  logo: string,
};

async function GetTools(agentId: string): Promise<EditableTool[]> {
  const response = await axios.get<{ tools: EditableTool[] }>(
    `/api/agent/tools?agentId=${encodeURIComponent(agentId)}`,
  );
  return response.data.tools;
}

type Props = {
  children?: React.ReactElement;
  agentConfig: CreatedAgentType | null;
  onSaved?: (agent: CreatedAgentType) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

type ActiveConnection = {
  slug: string;
  controller: AbortController;
  authWindow: Window;
  timeoutId: number;
  timedOut: boolean;
  cancelled: boolean;
};

function AgentEditSheet({ children, agentConfig, onSaved, open, onOpenChange }: Props) {
  const [draftAgent, setDraftAgent] = useState<CreatedAgentType | null>(agentConfig);
  const [editableTools, setEditableTools] = useState<EditableTool[]>([]);
  const [toolSearch, setToolSearch] = useState("");
  const [toolsLoading, setToolsLoading] = useState(false);
  const [toolsError, setToolsError] = useState<string | null>(null);
  const [connectingTool, setConnectingTool] = useState<string | null>(null);
  const [disconnectingTool, setDisconnectingTool] = useState<string | null>(null);
  const [pendingDisconnectTool, setPendingDisconnectTool] = useState<EditableTool | null>(null);
  const activeConnection = useRef<ActiveConnection | null>(null);
  const [skillInput, setSkillInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [internalOpen, setInternalOpen] = useState(false);
  const opensheet = open ?? internalOpen;
  const handleOpenChange = onOpenChange ?? setInternalOpen;

  useEffect(() => {
    if (!opensheet || !agentConfig?.agentId) return;

    let cancelled = false;
    setDraftAgent(agentConfig);
    setEditableTools([]);
    setToolsError(null);
    setToolsLoading(true);

    GetTools(agentConfig.agentId)
      .then((fetchedTools) => {
        if (cancelled) return;
        setEditableTools(fetchedTools);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setToolsError(
          axios.isAxiosError(error)
            ? error.response?.data?.error ?? error.message
            : "Could not load connected tools.",
        );
      })
      .finally(() => {
        if (!cancelled) setToolsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [opensheet, agentConfig?.agentId]);

  const updateDraft = (key: keyof CreatedAgentType, value: unknown) => {
    setDraftAgent((current) => {
      const agent = current ?? agentConfig;
      return agent ? { ...agent, [key]: value } : current;
    });
  };

  const shuffleImage = () => {
    const randomSeed = crypto.randomUUID();
    updateDraft(
      "agentImage",
      `https://api.dicebear.com/10.x/gaze/svg?tags=animation&seed=${randomSeed}`,
    );
  };

  const schedule = draftAgent?.schedule ?? { type: "manual" as const };
  const addSkill = () => {
    const skill = skillInput.trim();
    if (
      !skill ||
      draftAgent?.skills?.some((existing) => existing.toLowerCase() === skill.toLowerCase())
    ) {
      return;
    }
    updateDraft("skills", [...(draftAgent?.skills ?? []), skill]);
    setSkillInput("");
  };

  const updateSchedule = (updates: Partial<CreatedAgentType["schedule"]>) => {
    updateDraft("schedule", { ...schedule, ...updates });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draftAgent) return;

    setSaving(true);
    setSaveError(null);
    try {
      const response = await fetch(`/api/agent/${encodeURIComponent(draftAgent.agentId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draftAgent.name,
          agentImage: draftAgent.agentImage,
          objective: draftAgent.objective,
          instructions: draftAgent.instructions,
          schedule: draftAgent.schedule,
          skills: draftAgent.skills,
          tools: draftAgent.tools,
          createdAt: new Date()
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save agent changes.");

      const updatedAgent = result.agent as CreatedAgentType;
      setDraftAgent(updatedAgent);
      onSaved?.(updatedAgent);
      toast.add({
        type: "success",
        title: "Agent Fully Updated!",
      });
      handleOpenChange(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not save agent changes.");
    } finally {
      setSaving(false);
    }
  };

  const connectTool = async (slug: string) => {
    const agentId = agentConfig?.agentId;
    if (!agentId || activeConnection.current) return;

    // Open synchronously from the click handler so the browser doesn't block the OAuth popup.
    const authWindow = window.open("about:blank", "_blank");
    if (!authWindow) {
      setToolsError("Allow pop-ups for this site, then click Connect again.");
      return;
    }

    const controller = new AbortController();
    const connection: ActiveConnection = {
      slug,
      controller,
      authWindow,
      timeoutId: 0,
      timedOut: false,
      cancelled: false,
    };
    connection.timeoutId = window.setTimeout(() => {
      connection.timedOut = true;
      controller.abort();
      if (!authWindow.closed) authWindow.close();
    }, 15_000);
    activeConnection.current = connection;
    setConnectingTool(slug);
    setToolsError(null);
    try {
      const response = await axios.post<{ redirectUrl: string; error?: string }>(
        "/api/agent/tools/connect",
        { agentId, toolSlug: slug },
        { signal: controller.signal },
      );
      const redirectUrl = response.data.redirectUrl;
      if (!redirectUrl) throw new Error("Composio did not return a connection link.");

      authWindow.location.href = redirectUrl;
      authWindow.opener = null;

      // Give the user up to 15 seconds to finish authorization, checking every 2 seconds.
      while (!controller.signal.aborted) {
        await new Promise<void>((resolve, reject) => {
          const onAbort = () => {
            window.clearTimeout(timer);
            reject(new DOMException("Connection cancelled", "AbortError"));
          };
          const timer = window.setTimeout(() => {
            controller.signal.removeEventListener("abort", onAbort);
            resolve();
          }, 2000);
          controller.signal.addEventListener("abort", onAbort, { once: true });
        });
        const fetched = await axios.get<{ tools: EditableTool[] }>(
          `/api/agent/tools?agentId=${encodeURIComponent(agentId)}&statusOnly=true`,
          { signal: controller.signal },
        );
        const fetchedTools = fetched.data.tools;
        const fetchedBySlug = new Map(fetchedTools.map((tool) => [tool.slug, tool]));
        setEditableTools((currentTools) =>
          currentTools.map((tool) => {
            const fetchedTool = fetchedBySlug.get(tool.slug);
            return fetchedTool
              ? { ...fetchedTool, ...tool, connected: fetchedTool.connected, logo: fetchedTool.logo || tool.logo }
              : tool;
          }),
        );

        if (fetchedBySlug.get(slug)?.connected) {
          setToolsError(null);
          if (!authWindow.closed) authWindow.close();
          return;
        }
      }
    } catch (error: unknown) {
      if (!authWindow.closed) authWindow.close();
      if (connection.timedOut) {
        setToolsError("Connection timed out after 15 seconds. Try connecting again.");
      } else if (connection.cancelled) {
        setToolsError("Connection cancelled.");
      } else if (!axios.isCancel(error) && !controller.signal.aborted) {
        setToolsError(
          axios.isAxiosError(error)
            ? error.response?.data?.error ?? error.message
            : error instanceof Error ? error.message : "Could not connect this tool.",
        );
      }
    } finally {
      window.clearTimeout(connection.timeoutId);
      if (activeConnection.current === connection) {
        activeConnection.current = null;
        setConnectingTool(null);
      }
    }
  };

  const cancelConnection = () => {
    const connection = activeConnection.current;
    if (!connection) return;
    connection.cancelled = true;
    connection.controller.abort();
    window.clearTimeout(connection.timeoutId);
    if (!connection.authWindow.closed) connection.authWindow.close();
    setToolsError("Connection cancelled.");
    activeConnection.current = null;
    setConnectingTool(null);
  };

  const disconnectTool = async () => {
    const tool = pendingDisconnectTool;
    const agentId = agentConfig?.agentId;
    if (!tool || !agentId || disconnectingTool) return;

    setDisconnectingTool(tool.slug);
    setToolsError(null);
    try {
      await axios.post("/api/agent/tools/disconnect", {
        agentId,
        toolSlug: tool.slug,
      });
      setEditableTools((currentTools) =>
        currentTools.map((currentTool) =>
          currentTool.slug === tool.slug ? { ...currentTool, connected: false } : currentTool,
        ),
      );
      setPendingDisconnectTool(null);
      toast.add({
        type: "success",
        title: `${tool.name} has been disconnected.`,
      });
    } catch (error: unknown) {
      setPendingDisconnectTool(null);
      setToolsError(
        axios.isAxiosError(error)
          ? error.response?.data?.error ?? error.message
          : error instanceof Error ? error.message : `Could not disconnect ${tool.name}.`,
      );
    } finally {
      setDisconnectingTool(null);
    }
  };

  return (
    <Sheet open={opensheet} onOpenChange={handleOpenChange}>
      {children && <SheetTrigger render={children} />}
      <SheetContent>
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <SheetHeader className="border-b py-4">
            <div className="flex items-center gap-2.5">
              <Image src="/icon.png" alt="Sinterhal logo" height={40} width={40} />
              <div>
                <SheetTitle>Edit Agent</SheetTitle>
                <SheetDescription>Update how this agent looks and works.</SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <ScrollArea className="min-h-0 flex-1 p-5">
            <section className="flex items-center gap-3 rounded-2xl border bg-gray-50 p-3">
              <img
                src={draftAgent?.agentImage || "/icon.png"}
                alt={draftAgent?.name ? `${draftAgent.name} icon` : "Agent icon"}
                width={80}
                height={80}
                className="size-20 rounded-2xl border bg-slate-100 p-2"
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = "/icon.png";
                }}
              />
              <div className="space-y-2">
                <p className="font-medium">Agent Image</p>
                <p className="text-xs text-muted-foreground">Shuffle to generate a new look.</p>
                <Button type="button" variant="outline" onClick={shuffleImage}>
                  <Shuffle /> Shuffle Image
                </Button>
              </div>
            </section>

            <section className="mt-5 space-y-2">
              <label htmlFor="agent-name" className="text-sm font-medium">Agent Name</label>
              <Input
                id="agent-name"
                value={draftAgent?.name ?? ""}
                onChange={(event) => updateDraft("name", event.target.value)}
                placeholder="Give your agent a name"
                required
                className="mt-1 w-full"
              />
            </section>

            <section className="mt-5 space-y-2">
              <label htmlFor="agent-objective" className="text-sm font-medium">Objectives</label>
              <Textarea
                id="agent-objective"
                value={draftAgent?.objective ?? ""}
                onChange={(event) => updateDraft("objective", event.target.value)}
                placeholder="What should this agent accomplish?"
                className="min-h-24"
              />
            </section>

            <section className="mt-5 space-y-2">
              <label htmlFor="agent-instructions" className="text-sm font-medium">Instructions</label>
              <Textarea
                id="agent-instructions"
                value={draftAgent?.instructions ?? ""}
                onChange={(event) => updateDraft("instructions", event.target.value)}
                placeholder="Add guidance the agent should follow."
                className="min-h-32"
              />
            </section>

            <section className="mt-5 space-y-3">
              <h3 className="text-sm font-medium">Schedule</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-sm">
                  <span className="text-muted-foreground">Run Type</span>
                  <select
                    value={schedule.type}
                    onChange={(event) =>
                      updateSchedule({ type: event.target.value as CreatedAgentType["schedule"]["type"] })
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
                  >
                    <option value="manual">Manual</option>
                    <option value="once">Once</option>
                    <option value="recurring">Recurring</option>
                    <option value="event">Event</option>
                  </select>
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-muted-foreground">Time</span>
                  <Input
                    type="time"
                    value={schedule.time ?? ""}
                    onChange={(event) => updateSchedule({ time: event.target.value })}
                    className="h-9 w-full rounded-lg border border-input px-2"
                  />
                </label>
                <label className="space-y-1 text-sm">
                  <span className="text-muted-foreground">Frequency</span>
                  <select
                    value={schedule.frequency ?? "daily"}
                    onChange={(event) =>
                      updateSchedule({ frequency: event.target.value as NonNullable<CreatedAgentType["schedule"]["frequency"]> })
                    }
                    disabled={schedule.type !== "recurring"}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="hourly">Hourly</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </label>
              </div>
            </section>

            <section className="mt-5 space-y-3">
              <div>
                <h3 className="text-sm font-medium">Skills</h3>
                <p className="text-xs text-muted-foreground">Add skills one at a time and remove them when needed.</p>
              </div>
              <div className="flex gap-2">
                <Input
                  value={skillInput}
                  onChange={(event) => setSkillInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="e.g. Research, Summarization"
                  className="min-w-0 flex-1"
                />
                <Button type="button" variant="outline" onClick={addSkill} aria-label="Add skill">
                  <Plus />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {(draftAgent?.skills ?? []).map((skill, index) => (
                  <span key={`${skill}-${index}`} className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm">
                    {skill}
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft("skills", (draftAgent?.skills ?? []).filter((_, skillIndex) => skillIndex !== index))
                      }
                      className="rounded-full p-0.5 hover:bg-muted"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </section>

            <section className="mt-5 space-y-3 pb-5">
              <div>
                <h3 className="text-sm font-medium">Connected Tools</h3>
                <p className="text-xs text-muted-foreground">
                  {editableTools.filter((tool) => tool.connected).length} of {editableTools.length} connected
                </p>
                {toolsLoading && <p className="text-xs text-muted-foreground">Checking connections…</p>}
                {toolsError && <p className="text-xs text-destructive">{String(toolsError)}</p>}
              </div>
              <Input
                value={toolSearch}
                onChange={(event) => setToolSearch(event.target.value)}
                placeholder="Search available apps and custom tools"
                aria-label="Search available apps and custom tools"
              />
              <div className="space-y-2">
                {editableTools
                  .filter((tool) => `${tool.name} ${tool.slug}`.toLowerCase().includes(toolSearch.trim().toLowerCase()))
                  .map((tool) => (
                    <div key={tool.name} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-background p-1.5">
                          {tool.logo ? (
                            <Image
                              src={tool.logo}
                              alt=""
                              width={24}
                              height={24}
                              unoptimized
                              className="h-auto w-auto max-h-6 max-w-6 object-contain"
                            />
                          ) : (
                            <Search className="size-5 text-muted-foreground" aria-hidden="true" />
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">{tool.name}</span>
                          <span className={`block text-xs ${tool.connected ? "text-green-700" : "text-red-700"}`}>
                            {tool.connected ? "Connected" : "Not connected"}
                          </span>
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={tool.connected || connectingTool !== null || disconnectingTool !== null || toolsLoading}
                        title={
                          tool.connected
                            ? `${tool.name} is connected.`
                            : `Connect ${tool.name} through Composio.`
                        }
                        onClick={() => connectTool(tool.slug)}
                      >
                        {tool.connected ? "Connected" : connectingTool === tool.slug ? "Connecting…" : "Connect"}
                      </Button>
                      {connectingTool === tool.slug && (
                        <Button type="button" variant="outline" size="sm" onClick={cancelConnection}>
                          Cancel
                        </Button>
                      )}
                      {tool.connected && (
                        <Button
                          type="button"
                          size="sm"
                          className="bg-red-700 text-white hover:bg-red-800"
                          disabled={connectingTool !== null || disconnectingTool !== null}
                          onClick={() => setPendingDisconnectTool(tool)}
                        >
                          {disconnectingTool === tool.slug ? "Disconnecting..." : "Disconnect"}
                        </Button>
                      )}
                    </div>
                  ))}
                {editableTools.length > 0 && !editableTools.some((tool) =>
                  `${tool.name} ${tool.slug}`.toLowerCase().includes(toolSearch.trim().toLowerCase()),
                ) && <p className="py-3 text-center text-sm text-muted-foreground">No matching integrations.</p>}
              </div>
            </section>
          </ScrollArea>

          <AlertDialog
            open={pendingDisconnectTool !== null}
            onOpenChange={(isOpen) => {
              if (!isOpen && disconnectingTool === null) setPendingDisconnectTool(null);
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Disconnect {pendingDisconnectTool?.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to sever this agent&apos;s connection to this tool?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={disconnectingTool !== null}>No</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-red-700 text-white hover:bg-red-800"
                  disabled={disconnectingTool !== null}
                  onClick={() => { void disconnectTool(); }}
                >
                  {disconnectingTool ? "Disconnecting..." : "Yes, disconnect"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <SheetFooter className="border-t">
            <div className="flex justify-end gap-2.5">
              <SheetClose render={<Button type="button" variant="outline" disabled={saving} />}>Cancel</SheetClose>
              <Button
                type="submit"
                className="bg-violet-700 text-white hover:bg-violet-800 focus-visible:ring-violet-500"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
            {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export default AgentEditSheet;
