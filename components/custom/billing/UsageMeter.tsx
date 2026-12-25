import { getUsagePercent } from "@/lib/billing/credits";

type UsageMeterProps = {
  label: string;
  used: number;
  limit: number;
};

export function UsageMeter({ label, used, limit }: UsageMeterProps) {
  const percent = getUsagePercent(used, limit);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold text-slate-900">{label}</h2>
        <p className="text-sm tabular-nums text-slate-600">
          {used.toLocaleString()} / {limit.toLocaleString()}
        </p>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={Math.min(used, limit)}
      >
        <div className="h-full rounded-full bg-violet-600" style={{ width: `${percent}%` }} />
      </div>
    </section>
  );
}
