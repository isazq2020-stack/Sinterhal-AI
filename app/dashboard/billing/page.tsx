import Link from "next/link";
import { ModelUsageSummary } from "@/components/custom/billing/ModelUsageSummary";

export default function BillingPage() {
  return (
    <main className="mx-auto w-full max-w-6xl space-y-8 pb-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">Free beta</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Usage</h1>
        <p className="mt-2 text-slate-600">
          Sinterhal currently has no subscriptions or in-app credit limits. No payment is collected here.
        </p>
      </header>

      <section className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-violet-50 p-6">
        <h2 className="text-xl font-semibold text-slate-950">Free beta access</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Agent and run counts are not capped by a subscription tier. Model usage is
          shown below for transparency; it is not a customer bill.
        </p>
      </section>

      <ModelUsageSummary />

      <p className="text-sm text-slate-500">
        Need help? Visit <Link className="underline" href="/dashboard/settings">settings</Link>.
      </p>
    </main>
  );
}
