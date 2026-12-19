"use client";

import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import moment from "moment";
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserDetailContext } from "@/context/UserDetailContext";
import View from "@/components/custom/run/View";
import type { AgentRunType } from "@/app/dashboard/runs/page";

const statusPill: Record<string, string> = {
  completed: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  failed: "bg-rose-100 text-rose-800 ring-rose-200",
  running: "bg-sky-100 text-sky-800 ring-sky-200",
  queued: "bg-sky-100 text-sky-800 ring-sky-200",
  scheduled: "bg-violet-100 text-violet-800 ring-violet-200",
  cancelled: "bg-slate-100 text-slate-700 ring-slate-200",
};

const statCards = [
  {
    key: "completed",
    label: "Completed",
    caption: "finished runs",
    icon: CheckCircle2,
    color: "emerald",
  },
  {
    key: "running",
    label: "Running",
    caption: "active agents",
    icon: Zap,
    color: "sky",
  },
  {
    key: "scheduled",
    label: "Scheduled",
    caption: "coming up",
    icon: CalendarClock,
    color: "violet",
  },
  {
    key: "attention",
    label: "Attention",
    caption: "need review",
    icon: TriangleAlert,
    color: "amber",
  },
] as const;

const cardColors = {
  emerald: "border-emerald-200 bg-emerald-50/90 text-emerald-950",
  sky: "border-sky-200 bg-sky-50/90 text-sky-950",
  violet: "border-violet-200 bg-violet-50/90 text-violet-950",
  amber: "border-amber-200 bg-amber-50/90 text-amber-950",
} as const;

const iconColors = {
  emerald: "bg-emerald-200/80 text-emerald-800",
  sky: "bg-sky-200/80 text-sky-800",
  violet: "bg-violet-200/80 text-violet-800",
  amber: "bg-amber-200/80 text-amber-800",
} as const;

function RunStatus({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${statusPill[status.toLowerCase()] ?? statusPill.cancelled}`}>
      {status}
    </span>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[76px] items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-4 text-sm text-slate-500">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
        <Check className="size-4" aria-hidden="true" />
      </span>
      <p>{children}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useUser();
  const { userDetail } = useContext(UserDetailContext) ?? {};
  const [runs, setRuns] = useState<AgentRunType[]>([]);
  const [now, setNow] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadRuns = useCallback(async () => {
    setRefreshing(true);
    setLoadError("");
    try {
      const response = await fetch("/api/agentlog", { cache: "no-store" });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? "Could not refresh your agent activity.");
      }
      const data: unknown = await response.json();
      setRuns(Array.isArray(data) ? data as AgentRunType[] : []);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load your agent activity.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    setNow(new Date());
    void loadRuns();
  }, [loadRuns]);

  const summary = useMemo(() => {
    const completed = runs.filter((run) => run.status.toLowerCase() === "completed");
    const failed = runs.filter((run) => run.status.toLowerCase() === "failed");
    const running = runs.filter((run) => ["running", "queued"].includes(run.status.toLowerCase()));
    const upcoming = runs
      .filter((run) => run.status.toLowerCase() === "scheduled")
      .filter((run) => {
        const scheduledAt = new Date(run.scheduledFor).getTime();
        return Number.isFinite(scheduledAt) && (!now || scheduledAt >= now.getTime());
      })
      .sort((a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime());

    return { completed, failed, running, upcoming };
  }, [runs, now]);

  const activeAgentCount = new Set(summary.running.map((run) => run.agentId)).size;
  const displayName = user?.firstName || userDetail?.name?.split(" ")[0] || "there";
  const greeting = now
    ? now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 18
        ? "Good afternoon"
        : "Good evening"
    : "Welcome";
  const dateLabel = now
    ? new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(now)
    : "Loading today’s briefing";

  const briefing = refreshing && runs.length === 0
    ? "Gathering the latest activity from your agents…"
    : `${summary.completed.length} completed ${summary.completed.length === 1 ? "task" : "tasks"} recently. ${activeAgentCount === 0 ? "No agents are running right now." : `${activeAgentCount} ${activeAgentCount === 1 ? "agent is" : "agents are"} active right now.`} ${summary.upcoming.length === 0 ? "No runs are scheduled next." : `${summary.upcoming.length} ${summary.upcoming.length === 1 ? "run is" : "runs are"} scheduled next.`}`;

  const latestResults = summary.completed.slice(0, 3);
  const attentionRuns = summary.failed.slice(0, 3);
  const runningRuns = summary.running.slice(0, 3);
  const upcomingRuns = summary.upcoming.slice(0, 3);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-10 text-slate-900">
      <section className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-gradient-to-br from-white via-blue-50/70 to-violet-50/80 p-6 shadow-sm shadow-slate-200/70 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-28 size-72 rounded-full bg-violet-200/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 size-64 rounded-full bg-sky-200/30 blur-3xl" />
        <div className="relative flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-500">
                <Clock3 className="size-4 text-sky-700" aria-hidden="true" />
                {dateLabel}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                {greeting}, {displayName}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                Here’s the latest pulse from your agents, runs, schedules, and anything that needs a closer look.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadRuns()}
              disabled={refreshing}
              className="rounded-xl border-slate-200 bg-white/80 text-slate-700 shadow-sm hover:bg-white"
            >
              <RefreshCw className={`mr-2 size-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
              {refreshing ? "Refreshing…" : "Refresh briefing"}
            </Button>
          </div>

          {loadError && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {loadError} <button type="button" onClick={() => void loadRuns()} className="ml-1 font-semibold underline underline-offset-2">Try again</button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              const value = card.key === "completed"
                ? summary.completed.length
                : card.key === "running"
                  ? activeAgentCount
                  : card.key === "scheduled"
                    ? summary.upcoming.length
                    : summary.failed.length;
              return (
                <div key={card.key} className={`flex min-h-[112px] items-start justify-between rounded-2xl border p-4 shadow-sm ${cardColors[card.color]}`}>
                  <div>
                    <div className={`mb-3 flex size-8 items-center justify-center rounded-xl ${iconColors[card.color]}`}>
                      <Icon className="size-4" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold">{card.label}</p>
                    <p className="mt-0.5 text-xs opacity-70">{card.caption}</p>
                  </div>
                  <span className="pt-1 text-3xl font-bold tabular-nums">{value}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden rounded-3xl border border-violet-200 bg-white p-5 shadow-sm shadow-slate-200/70 sm:p-6">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-sky-500 via-violet-500 to-amber-400" />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 ring-1 ring-violet-200">
            <Sparkles className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-slate-900">Your AI briefing</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                {refreshing ? "Updating" : "Updated just now"}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{briefing}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">{summary.completed.length} completed</span>
              <span className="rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800">{activeAgentCount} running</span>
              <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">{summary.failed.length} needs attention</span>
            </div>
          </div>
          <Link href="/dashboard/runs" className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl px-3 py-2 text-sm font-semibold text-violet-800 transition-colors hover:bg-violet-50">
            View all runs <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="grid gap-7 xl:grid-cols-5">
        <section className="space-y-7 xl:col-span-3">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">Needs your attention</h2>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${attentionRuns.length ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"}`}>
                {summary.failed.length}
              </span>
            </div>
            {attentionRuns.length === 0 ? (
              <EmptyState>No runs need attention right now.</EmptyState>
            ) : (
              <div className="space-y-2">
                {attentionRuns.map((run) => (
                  <div key={run.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{run.name || "Unnamed agent"}</p>
                      <p className="mt-1 line-clamp-1 text-xs text-rose-800">{run.error || run.task || "This run failed and may need review."}</p>
                    </div>
                    <View run={run} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">Latest results</h2>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">{summary.completed.length}</span>
            </div>
            {latestResults.length === 0 ? (
              <EmptyState>Completed agent runs will show up here.</EmptyState>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {latestResults.map((run, index) => (
                  <div key={run.id} className={`flex flex-wrap items-center gap-3 px-4 py-3.5 ${index ? "border-t border-slate-100" : ""}`}>
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{run.name || "Unnamed agent"}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{run.task || "Agent run completed successfully."}</p>
                    </div>
                    <span className="text-xs text-slate-500">{run.completedAt ? moment(run.completedAt).fromNow() : moment(run.createdAt).fromNow()}</span>
                    <View run={run} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="space-y-7 xl:col-span-2">
          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">Running now</h2>
              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">{activeAgentCount}</span>
            </div>
            {runningRuns.length === 0 ? (
              <EmptyState>No agents are running right now.</EmptyState>
            ) : (
              <div className="space-y-2">
                {runningRuns.map((run) => (
                  <div key={run.id} className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{run.name || "Unnamed agent"}</p>
                      <p className="mt-1 truncate text-xs text-slate-600">{run.task || "Working on the assigned task"}</p>
                    </div>
                    <RunStatus status={run.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">Up next</h2>
              <Link href="/dashboard/runs" className="text-xs font-semibold text-violet-800 hover:underline">All runs</Link>
            </div>
            {upcomingRuns.length === 0 ? (
              <EmptyState>No upcoming runs are scheduled.</EmptyState>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-sm">
                {upcomingRuns.map((run, index) => (
                  <div key={run.id} className={`flex items-center gap-3 px-4 py-3.5 ${index ? "border-t border-slate-100" : ""}`}>
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-800">
                      <CalendarClock className="size-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">{run.name || "Unnamed agent"}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{moment(run.scheduledFor).calendar()} · {run.timezone}</p>
                    </div>
                    <RunStatus status="scheduled" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
