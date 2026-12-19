"use client";

import { useState } from "react";
import { Check, Clipboard, Clock3, ExternalLink, X } from "lucide-react";
import type { AgentRunType } from "@/app/dashboard/runs/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type Props = {
  run: AgentRunType;
};

const statusStyles: Record<string, string> = {
  completed: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  failed: "border-red-400/20 bg-red-400/10 text-red-300",
  scheduled: "border-sky-400/20 bg-sky-400/10 text-sky-300",
  queued: "border-amber-400/20 bg-amber-400/10 text-amber-300",
  running: "border-violet-400/20 bg-violet-400/10 text-violet-300",
  cancelled: "border-slate-400/20 bg-slate-400/10 text-slate-300",
};

function formatDate(value: string | Date | null | undefined) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleString();
}

function formatOutput(value: unknown) {
  if (value == null) return "No output was saved for this run.";
  if (typeof value === "string") return value;
  if (typeof value === "object" && "finalOutput" in value) {
    const finalOutput = (value as { finalOutput?: unknown }).finalOutput;
    if (typeof finalOutput === "string") return finalOutput;
  }
  return JSON.stringify(value, null, 2) ?? String(value);
}

export default function View({ run }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const output = formatOutput(run.output);
  const statusClass = statusStyles[run.status?.toLowerCase()] ?? statusStyles.cancelled;

  const copyOutput = async () => {
    if (!output || output.startsWith("No output was saved")) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (error) {
      console.error("Could not copy the run output:", error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 rounded-lg px-3 font-semibold text-violet-300 hover:bg-violet-500/10 hover:text-violet-200"
          />
        }
      >
        View
        <ExternalLink className="ml-1.5 size-3.5" aria-hidden="true" />
      </DialogTrigger>

      <DialogContent showCloseButton={false} className="max-h-[88vh] gap-0 overflow-y-auto border-slate-700 bg-slate-950 p-0 text-slate-100 shadow-2xl shadow-black/50 sm:max-w-2xl">
        <DialogHeader className="border-b border-slate-800 bg-gradient-to-r from-violet-950/50 via-slate-950 to-slate-950 p-6 pr-14">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <DialogTitle className="text-xl font-semibold tracking-tight">
              Run details
            </DialogTitle>
            <Badge className={`rounded-full border px-2.5 py-1 capitalize ${statusClass}`}>
              {run.status}
            </Badge>
          </div>
          <DialogDescription className="text-sm leading-6 text-slate-400">
            Review the task, timing, and result for this agent run.
          </DialogDescription>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close run details"
                className="absolute right-4 top-4 text-slate-400 hover:bg-slate-800 hover:text-white"
              />
            }
          >
            <X className="size-4" />
          </DialogClose>
        </DialogHeader>

        <div className="space-y-5 p-6">
          <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Agent</p>
            <h3 className="mt-1 text-base font-semibold text-slate-100">
              {run.name || "Unnamed agent"}
            </h3>
            {run.description && (
              <p className="mt-1 text-sm leading-6 text-slate-400">{run.description}</p>
            )}
          </section>

          <section className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Task / objective</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-200">
                {run.task || "No task details were saved for this run."}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Run timing</p>
              <div className="mt-2 space-y-2 text-sm text-slate-300">
                <p className="flex items-start gap-2"><Clock3 className="mt-0.5 size-4 shrink-0 text-violet-300" /><span><span className="text-slate-500">Created:</span> {formatDate(run.createdAt)}</span></p>
                <p className="flex items-start gap-2"><Clock3 className="mt-0.5 size-4 shrink-0 text-violet-300" /><span><span className="text-slate-500">Scheduled:</span> {formatDate(run.scheduledFor)}</span></p>
                <p className="flex items-start gap-2"><Clock3 className="mt-0.5 size-4 shrink-0 text-violet-300" /><span><span className="text-slate-500">Started:</span> {formatDate(run.startedAt)}</span></p>
                <p className="flex items-start gap-2"><Clock3 className="mt-0.5 size-4 shrink-0 text-violet-300" /><span><span className="text-slate-500">Completed:</span> {formatDate(run.completedAt)}</span></p>
                {run.timezone && <p className="pt-1 text-xs text-slate-500">Timezone: {run.timezone}</p>}
              </div>
            </div>
          </section>

          {run.error && (
            <section className="rounded-xl border border-red-500/30 bg-red-500/[0.07] p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-red-300">Run error</p>
              <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-6 text-red-100">{run.error}</pre>
            </section>
          )}

          <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/50">
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-100">Agent output</p>
                <p className="mt-0.5 text-xs text-slate-500">Saved response from this run</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={copyOutput}
                disabled={!run.output}
                className="border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                {copied ? <Check className="mr-1.5 size-4 text-emerald-300" /> : <Clipboard className="mr-1.5 size-4" />}
                {copied ? "Copied" : "Copy output"}
              </Button>
            </div>
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-words p-4 text-sm leading-6 text-slate-200">{output}</pre>
          </section>
        </div>

        <DialogFooter className="border-slate-800 bg-slate-950 p-4 sm:flex-row sm:justify-between">
          <p className="self-center text-xs text-slate-500">Run ID: {run.id}</p>
          <DialogClose render={<Button type="button" variant="outline" className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800" />}>
            Close
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
