"use client";

import { useContext, useState } from "react";
import axios from "axios";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Gauge,
  RefreshCw,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "@/components/ui/toast";
import { UserDetailContext } from "@/context/UserDetailContext";

export default function BillingPage() {
  const { userDetail, setUserDetail } = useContext(UserDetailContext) ?? {};
  const [refreshing, setRefreshing] = useState(false);

  const usageCredits = Number(userDetail?.usageCredits ?? 0);
  const agentCredits = Number(userDetail?.agentCredits ?? 0);
  const usagePercent = Math.min(100, Math.max(0, (usageCredits / 1000) * 100));
  const agentPercent = Math.min(100, Math.max(0, (agentCredits / 5) * 100));

  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const result = await axios.post("/api/users");
      setUserDetail?.(result.data);
      toast.add({ type: "success", title: "Billing details refreshed." });
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? error.response?.data?.error ?? error.message
        : error instanceof Error
          ? error.message
          : "Could not refresh your billing details.";
      toast.add({ type: "error", title: String(message) });
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10 text-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Billing</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Review your workspace plan and credit balance.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => void refresh()}
          disabled={refreshing}
          className="rounded-xl border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <RefreshCw className={`mr-2 size-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
          {refreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-blue-50/70 to-violet-50/80 p-6 shadow-sm shadow-slate-200/70 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-violet-200/40 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-violet-700 shadow-sm ring-1 ring-violet-200">
              <CreditCard className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Current plan
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                Workspace
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                You&apos;re on the default workspace plan. No payment method is on file.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200 sm:self-center">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            Active
          </span>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-3xl border border-sky-200 bg-sky-50/70 p-6 shadow-sm shadow-slate-200/60">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <Gauge className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-sm font-semibold text-sky-950">Usage credits</p>
              <p className="mt-1 text-xs text-sky-800/70">
                Balance for running agents and chats
              </p>
            </div>
            <span className="text-3xl font-bold tabular-nums text-sky-950">
              {userDetail?.usageCredits ?? "—"}
            </span>
          </div>
          <Progress
            value={usagePercent}
            className="mt-5 w-full"
            aria-label="Usage credit balance"
          />
        </section>

        <section className="rounded-3xl border border-violet-200 bg-violet-50/70 p-6 shadow-sm shadow-slate-200/60">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="flex size-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <Zap className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-sm font-semibold text-violet-950">Agent slots</p>
              <p className="mt-1 text-xs text-violet-800/70">
                Agents available in your workspace
              </p>
            </div>
            <span className="text-3xl font-bold tabular-nums text-violet-950">
              {userDetail?.agentCredits ?? "—"}
              <span className="text-base font-semibold text-violet-500"> / 5</span>
            </span>
          </div>
          <Progress
            value={agentPercent}
            className="mt-5 w-full"
            aria-label="Agent slot usage"
          />
        </section>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/70">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold tracking-tight text-slate-900">
              Payments &amp; plans
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Online checkout isn&apos;t connected to this workspace yet. Paid plans and
              self-serve top-ups aren&apos;t available at the moment — your credit balance
              above is managed by the workspace owner.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard/agents"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white no-underline shadow-sm transition hover:bg-slate-800"
              >
                Manage agents
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard/settings"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 no-underline shadow-sm transition hover:bg-slate-50"
              >
                Account settings
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
