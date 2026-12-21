"use client";

import { useContext } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import {
  CalendarDays,
  ExternalLink,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserDetailContext } from "@/context/UserDetailContext";

function formatMemberSince(value: unknown): string {
  if (!value) return "—";
  const date = new Date(value as string | number | Date);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function SettingsPage() {
  const { user } = useUser();
  const { openUserProfile } = useClerk();
  const { userDetail } = useContext(UserDetailContext) ?? {};

  const displayName =
    user?.fullName || userDetail?.name || user?.firstName || "Your account";
  const email =
    user?.primaryEmailAddress?.emailAddress || userDetail?.email || "No email available";
  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((part: string) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10 text-slate-900">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage your profile, sign-in security, and workspace account.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-white via-blue-50/60 to-violet-50/70 p-6 shadow-sm shadow-slate-200/70 lg:col-span-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-violet-200/40 blur-3xl"
          />
          <div className="relative">
            <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <UserRound className="size-4 text-sky-700" aria-hidden="true" />
              Profile
            </p>

            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              {user?.imageUrl ? (
                <img
                  src={user.imageUrl}
                  alt={displayName}
                  width={80}
                  height={80}
                  className="size-20 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-sm"
                />
              ) : (
                <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-violet-600 text-2xl font-bold text-white shadow-sm">
                  {initials}
                </span>
              )}

              <div className="min-w-0">
                <h2 className="truncate text-xl font-bold tracking-tight text-slate-950">
                  {displayName}
                </h2>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                  <Mail className="size-4 shrink-0 text-sky-700" aria-hidden="true" />
                  <span className="truncate">{email}</span>
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                  <CalendarDays className="size-3.5 text-violet-600" aria-hidden="true" />
                  Member since {formatMemberSince(user?.createdAt ?? userDetail?.createdAt)}
                </span>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Agent slots
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-950">
                  {userDetail?.agentCredits ?? "—"}
                  <span className="text-base font-medium text-slate-400"> / 5</span>
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Usage credits
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-950">
                  {userDetail?.usageCredits ?? "—"}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/70">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">
            Account &amp; security
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Update your name, email address, password, and connected sign-in methods
            securely through Clerk.
          </p>
          <Button
            type="button"
            onClick={() => openUserProfile()}
            className="mt-5 w-full rounded-xl bg-slate-900 text-white hover:bg-slate-800"
          >
            Open account settings
            <ExternalLink className="ml-2 size-4" aria-hidden="true" />
          </Button>
          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
            <Sparkles className="mt-0.5 size-3.5 shrink-0 text-amber-500" aria-hidden="true" />
            Changes made in the account portal apply to your sign-in immediately.
          </p>
        </section>
      </div>
    </div>
  );
}
