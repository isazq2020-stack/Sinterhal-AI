"use client";

import Link from "next/link";

export function UpgradeLink() {
  return (
    <Link
      href="/pricing"
      className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-slate-800"
    >
      Compare plans
    </Link>
  );
}
