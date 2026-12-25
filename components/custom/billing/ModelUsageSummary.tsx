"use client";

import { useEffect, useState } from "react";

type UsageResponse = {
  periodDays: number;
  totals: {
    requests: number;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
    unreportedEvents: number;
  };
  events: Array<{
    id: string;
    task: string;
    provider: string;
    model: string;
    totalTokens: number;
    usageReported: boolean;
    createdAt: string;
  }>;
  note: string;
};

export function ModelUsageSummary() {
  const [usage, setUsage] = useState<UsageResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetch("/api/usage", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not load usage.");
        return data as UsageResponse;
      })
      .then((data) => {
        if (active) setUsage(data);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load usage.");
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-950">Model usage (last 30 days)</h2>
      {error ? (
        <p className="mt-3 text-sm text-rose-700">{error}</p>
      ) : !usage ? (
        <p className="mt-3 text-sm text-slate-500">Loading usage…</p>
      ) : (
        <>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-500">Model requests</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{usage.totals.requests}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-500">Input tokens</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{usage.totals.inputTokens.toLocaleString()}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-500">Output tokens</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{usage.totals.outputTokens.toLocaleString()}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-medium text-slate-500">Total tokens</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{usage.totals.totalTokens.toLocaleString()}</dd>
            </div>
          </dl>
          {usage.events.length > 0 && (
            <ul className="mt-5 divide-y divide-slate-100">
              {usage.events.slice(0, 8).map((event) => (
                <li key={event.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3 text-sm">
                  <span className="min-w-0">
                    <span className="font-medium text-slate-800">{event.provider}</span>
                    <span className="text-slate-500"> · {event.model} · {event.task}</span>
                  </span>
                  <span className="text-slate-600">
                    {event.usageReported ? `${event.totalTokens.toLocaleString()} tokens` : "Token usage not reported"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs leading-5 text-slate-500">
            {usage.note} Confirm actual charges and set spend limits in each provider’s dashboard.
          </p>
        </>
      )}
    </section>
  );
}
