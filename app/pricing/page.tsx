import type { Metadata } from "next";
import { PlanCards } from "@/components/custom/billing/PlanCards";

export const metadata: Metadata = {
  title: "Plans and pricing | Sinterhal AI",
  description: "Compare Sinterhal AI plans and choose the right capacity for your agents.",
};

export default function PricingPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-5 py-16 text-center">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">Free beta</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
          Sinterhal is free during the beta
        </h1>
        <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">
          Billing and paid subscriptions are disabled. Create an account to try the
          product; no payment method is needed through this page.
        </p>
      </header>
      <PlanCards />
    </main>
  );
}
