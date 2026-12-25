"use client";

import { Fragment, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Bot,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileText,
  Gauge,
  Github,
  Loader2,
  Mail,
  Menu,
  MessageSquareText,
  Plug,
  ShieldCheck,
  Sparkles,
  Table2,
  Workflow,
  X,
  Zap,
} from "lucide-react";

const navLinks = [
  { href: "#features", label: "Features" },
  { href: "#workflow", label: "How it works" },
  { href: "#pricing", label: "Free beta" },
  { href: "#faq", label: "FAQ" },
];

const capabilities = [
  { label: "Natural-language builder", icon: Bot, iconClass: "bg-violet-100 text-violet-700" },
  { label: "Scheduled runs", icon: CalendarClock, iconClass: "bg-sky-100 text-sky-700" },
  { label: "Tool integrations", icon: Plug, iconClass: "bg-amber-100 text-amber-700" },
  { label: "Agent chat", icon: MessageSquareText, iconClass: "bg-emerald-100 text-emerald-700" },
  { label: "Live run logs", icon: Workflow, iconClass: "bg-pink-100 text-pink-700" },
  { label: "Credits & usage", icon: Gauge, iconClass: "bg-slate-100 text-slate-700" },
];

const toolTiles = [
  { name: "Email", icon: Mail, iconClass: "bg-sky-100 text-sky-700" },
  { name: "Calendar", icon: CalendarDays, iconClass: "bg-violet-100 text-violet-700" },
  { name: "Docs", icon: FileText, iconClass: "bg-emerald-100 text-emerald-700" },
  { name: "Sheets", icon: Table2, iconClass: "bg-amber-100 text-amber-700" },
  { name: "Chat", icon: MessageSquareText, iconClass: "bg-pink-100 text-pink-700" },
  { name: "GitHub", icon: Github, iconClass: "bg-slate-100 text-slate-700" },
];

const flowItems = [
  { label: "Describe", icon: MessageSquareText, iconClass: "bg-violet-100 text-violet-700" },
  { label: "Plan", icon: Workflow, iconClass: "bg-sky-100 text-sky-700" },
  { label: "Use tools", icon: Plug, iconClass: "bg-amber-100 text-amber-700" },
  { label: "Deliver", icon: CheckCircle2, iconClass: "bg-emerald-100 text-emerald-700" },
];

const faqs = [
  {
    question: "What is Sinterhal AI?",
    answer:
      "Sinterhal AI is a workspace where you build AI agents in plain English. Describe what you want done, connect the tools they should use, and let them run on demand or on a schedule — then review every result in one calm place.",
  },
  {
    question: "Do I need to know how to code?",
    answer:
      "Not at all. You describe your agent’s role, task, and timing in everyday language. Planning, tool use, and run logs are all handled for you.",
  },
  {
    question: "How do scheduled runs work?",
    answer:
      "Give an agent a frequency and time, and it wakes up on its own to do the work. You can pause, edit, or run any agent manually whenever you like.",
  },
  {
    question: "Can my agents use the tools I already rely on?",
    answer:
      "Yes. Connect your everyday apps from the Integrations page and choose which ones each agent can access. You stay in control of what’s connected.",
  },
  {
    question: "How do credits work?",
    answer:
      "Each agent run uses credits, and your workspace shows your balance and usage at a glance. You can track exactly what’s been used from the sidebar and dashboard.",
  },
  {
    question: "Can I change an agent after it’s created?",
    answer:
      "Absolutely. Edit its instructions, schedule, or tools at any time — or chat with it directly to refine its output. Every run is logged so you can see what changed.",
  },
];

function HeroMock() {
  return (
    <div className="relative mx-auto mt-14 max-w-4xl sm:mt-16">
      <div
        aria-hidden="true"
        className="absolute -inset-4 -z-10 rounded-[40px] bg-gradient-to-r from-sky-200/50 via-violet-200/50 to-emerald-100/50 blur-2xl sm:-inset-8"
      />

      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl shadow-slate-300/30">
        <div className="flex items-center gap-2.5 border-b border-slate-100 bg-slate-50/80 px-4 py-3 sm:px-5">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-rose-300" />
            <span className="size-2.5 rounded-full bg-amber-300" />
            <span className="size-2.5 rounded-full bg-emerald-300" />
          </span>
          <span className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
            <Bot className="size-3.5 text-violet-600" aria-hidden="true" />
            Research analyst
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-200">
            <span className="relative flex size-1.5" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-sky-400 opacity-75" />
              <span className="relative inline-flex size-1.5 rounded-full bg-sky-500" />
            </span>
            Running
          </span>
        </div>

        <div className="grid lg:grid-cols-5">
          <div className="p-5 sm:p-6 lg:col-span-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Today’s run
            </p>
            <h3 className="mt-1 text-lg font-semibold tracking-tight text-slate-900">
              Monday competitor digest
            </h3>

            <ul className="mt-5 space-y-3">
              <li className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-3.5 py-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Check className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    Scan 42 sources for competitor news
                  </p>
                  <p className="text-xs text-emerald-700">Done · 12s</p>
                </div>
              </li>
              <li className="flex items-center gap-3 rounded-2xl border border-sky-100 bg-sky-50/60 px-3.5 py-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">
                    Summarize the top 5 stories
                  </p>
                  <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full bg-sky-100">
                    <span className="sh-shimmer absolute inset-y-0 left-0 w-1/2 rounded-full bg-gradient-to-r from-sky-400 to-violet-400" />
                  </div>
                </div>
              </li>
              <li className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 px-3.5 py-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-400">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-600">
                    Email the digest at 9:00 AM
                  </p>
                  <p className="text-xs text-slate-400">Queued</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="border-t border-slate-100 bg-slate-50/50 p-5 sm:p-6 lg:col-span-2 lg:border-l lg:border-t-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Connected tools
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {["Email", "Calendar", "Docs", "Chat"].map((tool) => (
                <span
                  key={tool}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200"
                >
                  <Check className="size-3 text-emerald-600" aria-hidden="true" />
                  {tool}
                </span>
              ))}
            </div>

            <div className="mt-5 rounded-2xl border border-violet-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <Sparkles className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-900">Result preview</p>
                  <p className="text-[11px] text-slate-500">Draft ready in 28s</p>
                </div>
              </div>
              <div className="mt-3 space-y-2" aria-hidden="true">
                <div className="h-2 w-full rounded-full bg-slate-100" />
                <div className="h-2 w-4/5 rounded-full bg-slate-100" />
                <div className="h-2 w-3/5 rounded-full bg-slate-100" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="sh-float absolute -right-6 top-14 hidden w-48 rounded-2xl border border-emerald-200 bg-white/95 p-3.5 shadow-xl shadow-emerald-100/70 backdrop-blur lg:block xl:-right-20">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">12 tasks done</p>
            <p className="text-[11px] text-slate-500">completed this week</p>
          </div>
        </div>
      </div>

      <div className="sh-float-delayed absolute -left-6 bottom-10 hidden w-52 rounded-2xl border border-violet-200 bg-white/95 p-3.5 shadow-xl shadow-violet-100/70 backdrop-blur lg:block xl:-left-20">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
            <CalendarClock className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">Next run</p>
            <p className="text-[11px] text-slate-500">Monday · 9:00 AM</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="inline-flex items-center rounded-full bg-violet-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-violet-700 ring-1 ring-inset ring-violet-200">
        {eyebrow}
      </span>
      <h2 className="mt-4 text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
        {title}
      </h2>
      {children ? (
        <p className="mt-4 text-pretty text-base leading-7 text-slate-600">{children}</p>
      ) : null}
    </div>
  );
}

function StepDescribe() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <span className="flex size-7 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
          <Bot className="size-4" aria-hidden="true" />
        </span>
        New agent
        <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
          Draft
        </span>
      </div>
      <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4 text-sm leading-6 text-slate-700">
        “You’re my research analyst. Every Monday at 8:00, scan competitor news, pick the top 5
        stories, and email me a short digest with links.”
      </div>
      <div className="flex flex-wrap gap-2">
        {["Inbox zero assistant", "Meeting prep", "Weekly report"].map((idea) => (
          <span
            key={idea}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
          >
            {idea}
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white">
        Create agent
        <ArrowRight className="size-4" aria-hidden="true" />
      </div>
    </div>
  );
}

function StepConnect() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {toolTiles.map((tool) => {
          const Icon = tool.icon;
          return (
            <div
              key={tool.name}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm"
            >
              <span
                className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${tool.iconClass}`}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 truncate text-xs font-semibold text-slate-700">
                {tool.name}
              </span>
              <Check className="ml-auto size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50/50 px-4 py-3.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-violet-700 ring-1 ring-violet-200">
          <CalendarClock className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">Every Monday · 8:00 AM</p>
          <p className="text-xs text-slate-500">Runs automatically in your timezone</p>
        </div>
        <span className="ml-auto rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
          Enabled
        </span>
      </div>
    </div>
  );
}

function StepRefine() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">Monday digest delivered</p>
          <p className="text-xs text-emerald-700">5 stories · 28s · just now</p>
        </div>
        <span className="ml-auto rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
          Completed
        </span>
      </div>
      <div className="space-y-2.5">
        <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-slate-900 px-4 py-2.5 text-sm text-white">
          Add a one-line takeaway at the top.
        </div>
        <div className="flex items-start gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
            <Sparkles className="size-3.5" aria-hidden="true" />
          </span>
          <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 shadow-sm">
            Updated — the digest now opens with the key takeaway and is resending now.
          </div>
        </div>
      </div>
    </div>
  );
}

const steps = [
  {
    title: "Describe your agent",
    description: "Tell it who it is, what to do, and when — in plain English.",
    icon: MessageSquareText,
    preview: <StepDescribe />,
  },
  {
    title: "Connect tools & schedule",
    description: "Pick the apps it can use and set it to run on your rhythm.",
    icon: Plug,
    preview: <StepConnect />,
  },
  {
    title: "Review, chat & refine",
    description: "Follow every run, chat to adjust results, and improve over time.",
    icon: Sparkles,
    preview: <StepRefine />,
  },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50 text-slate-900">
      <style>{`
        @keyframes sh-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        @keyframes sh-shimmer {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(260%); }
        }
        .sh-float { animation: sh-float 6s ease-in-out infinite; }
        .sh-float-delayed { animation: sh-float 7s ease-in-out 1.5s infinite; }
        .sh-shimmer { animation: sh-shimmer 2.2s ease-in-out infinite; }
        .sh-grid {
          background-image:
            linear-gradient(to right, rgb(226 232 240 / 0.55) 1px, transparent 1px),
            linear-gradient(to bottom, rgb(226 232 240 / 0.55) 1px, transparent 1px);
          background-size: 56px 56px;
          -webkit-mask-image: radial-gradient(ellipse 70% 62% at 50% 0%, #000 55%, transparent 100%);
          mask-image: radial-gradient(ellipse 70% 62% at 50% 0%, #000 55%, transparent 100%);
        }
        @media (prefers-reduced-motion: no-preference) {
          html { scroll-behavior: smooth; }
        }
        @media (prefers-reduced-motion: reduce) {
          .sh-float, .sh-float-delayed, .sh-shimmer { animation: none; }
        }
      `}</style>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 no-underline">
            <Image src="/icon.png" alt="" width={34} height={34} priority className="rounded-xl" />
            <span className="text-[17px] font-bold tracking-tight text-slate-900">
              Sinterhal<span className="text-violet-600"> AI</span>
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
              v2
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 no-underline transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <Link
              href="/sign-in"
              className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 no-underline transition-colors hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white no-underline shadow-sm shadow-slate-900/20 transition hover:bg-slate-800"
            >
              Get started
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="flex size-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 md:hidden"
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>

        {menuOpen ? (
          <div
            id="mobile-menu"
            className="border-t border-slate-200 bg-white px-4 py-4 md:hidden"
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 no-underline transition-colors hover:bg-slate-100"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                href="/sign-in"
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 no-underline"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white no-underline"
              >
                Get started
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div aria-hidden="true" className="sh-grid pointer-events-none absolute inset-0" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 left-1/2 h-[460px] w-[820px] -translate-x-1/2 rounded-full bg-gradient-to-r from-sky-200/50 via-violet-200/50 to-emerald-100/40 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-emerald-100/40 blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-16 sm:px-6 sm:pb-16 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-600 shadow-sm">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              Your autonomous AI agent workspace
            </div>

            <h1 className="mt-6 text-balance text-4xl font-bold leading-[1.08] tracking-tight text-slate-950 sm:text-6xl">
              Delegate the busywork.{" "}
              <span className="bg-gradient-to-r from-sky-600 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent">
                Let AI agents run with it.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-7 text-slate-600 sm:text-lg">
              Sinterhal AI turns plain-English instructions into agents that plan, use your tools,
              run on schedule, and hand you finished results — no code required.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/sign-up"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-violet-600 px-6 py-3 text-sm font-semibold text-white no-underline shadow-lg shadow-violet-500/25 transition hover:brightness-105 sm:w-auto"
              >
                Start building free
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <a
                href="#workflow"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 no-underline shadow-sm transition hover:bg-slate-50 sm:w-auto"
              >
                See how it works
                <ArrowDown className="size-4" aria-hidden="true" />
              </a>
            </div>

            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
              <li className="flex items-center gap-1.5">
                <Check className="size-3.5 text-emerald-600" aria-hidden="true" />
                Free to start
              </li>
              <li className="flex items-center gap-1.5">
                <Zap className="size-3.5 text-amber-500" aria-hidden="true" />
                Set up in minutes
              </li>
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-sky-600" aria-hidden="true" />
                Private to your workspace
              </li>
            </ul>
          </div>

          <HeroMock />

          <div className="relative mx-auto mt-14 max-w-5xl sm:mt-16">
            <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-3xl border border-slate-200 bg-white/70 p-4 backdrop-blur sm:p-5">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Built in
              </span>
              {capabilities.map((cap) => {
                const Icon = cap.icon;
                return (
                  <span
                    key={cap.label}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-1.5 pr-3.5 text-xs font-semibold text-slate-700 shadow-sm"
                  >
                    <span
                      className={`flex size-6 items-center justify-center rounded-full ${cap.iconClass}`}
                    >
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    {cap.label}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-24 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading eyebrow="Features" title="Everything your agents need to get real work done">
            Thoughtful details on the surface, dependable machinery underneath — so your agents feel
            like a reliable part of your team.
          </SectionHeading>

          <div className="mt-12 grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
            {/* Feature A */}
            <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/60 transition hover:shadow-md hover:shadow-slate-200/70 md:col-span-2">
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                  <Bot className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold tracking-tight text-slate-900">
                    From plain English to finished work
                  </h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">
                    Describe the outcome you want. Your agent breaks it into steps, picks the right
                    tools, and delivers a result you can review.
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                <p className="text-sm italic leading-6 text-slate-600">
                  “Every Monday, summarise competitor news and email me the top five stories with
                  links.”
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
                  {flowItems.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <Fragment key={item.label}>
                        {index > 0 ? (
                          <ArrowRight className="size-3.5 text-slate-300" aria-hidden="true" />
                        ) : null}
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-slate-700 ring-1 ring-slate-200">
                          <span
                            className={`flex size-5 items-center justify-center rounded-full ${item.iconClass}`}
                          >
                            <Icon className="size-3" aria-hidden="true" />
                          </span>
                          {item.label}
                        </span>
                      </Fragment>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Feature B */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/60 transition hover:shadow-md hover:shadow-slate-200/70">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                <CalendarClock className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">
                Runs on autopilot
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">
                Set a time and rhythm once. Your agents show up on their own — daily, weekly, or on
                demand.
              </p>

              <div className="mt-6 space-y-2">
                <div className="flex items-center gap-3 rounded-xl border border-violet-100 bg-violet-50/60 px-3 py-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-violet-700 ring-1 ring-violet-200">
                    <CalendarClock className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800">Mon · 9:00 AM</p>
                    <p className="truncate text-[11px] text-slate-500">Weekly competitor digest</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-slate-600 ring-1 ring-slate-200">
                    <Clock3 className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800">Fri · 4:00 PM</p>
                    <p className="truncate text-[11px] text-slate-500">Week wrap-up for the team</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature C */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/60 transition hover:shadow-md hover:shadow-slate-200/70">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <Plug className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">
                Connects to your stack
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">
                Link the apps you already work in and choose exactly what each agent can reach.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-2">
                {toolTiles.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <div
                      key={tool.name}
                      className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-2 py-3"
                    >
                      <span
                        className={`flex size-8 items-center justify-center rounded-lg ${tool.iconClass}`}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600">{tool.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Feature D */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/60 transition hover:shadow-md hover:shadow-slate-200/70">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <MessageSquareText className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">
                Steer with a simple chat
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">
                Not quite right? Tell your agent what to change in a message and watch it refine the
                result.
              </p>

              <div className="mt-6 space-y-2.5">
                <div className="flex justify-end">
                  <p className="max-w-[85%] rounded-2xl rounded-br-md bg-slate-900 px-3.5 py-2 text-xs text-white">
                    Make it shorter and add links.
                  </p>
                </div>
                <div className="flex items-end gap-2">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                    <Bot className="size-3.5" aria-hidden="true" />
                  </span>
                  <p className="max-w-[85%] rounded-2xl rounded-bl-md border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-700">
                    Done — three bullets, each with a source link.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature E */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/60 transition hover:shadow-md hover:shadow-slate-200/70">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
                <Gauge className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">
                Every run, accounted for
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">
                Follow live progress, revisit finished runs, and keep an eye on credit usage — all in
                one calm view.
              </p>

              <div className="mt-6 space-y-2.5">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                  <span className="truncate text-xs font-medium text-slate-700">
                    Competitor digest
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                    Completed
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2">
                  <span className="truncate text-xs font-medium text-slate-700">
                    Inbox follow-ups
                  </span>
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                    Running
                  </span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>Credits used</span>
                    <span>34 / 100</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full w-[34%] rounded-full bg-gradient-to-r from-sky-400 to-violet-500" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="workflow" className="scroll-mt-24 pb-16 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading eyebrow="How it works" title="Three small steps to your first working agent">
            No setup maze, no boilerplate. Start with a sentence and refine as you go.
          </SectionHeading>

          <div className="relative mt-12 overflow-hidden rounded-[32px] border border-slate-200 bg-gradient-to-br from-white via-blue-50/50 to-violet-50/70 p-5 shadow-sm shadow-slate-200/70 sm:p-8">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-sky-500 via-violet-500 to-amber-400"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-violet-200/40 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-sky-200/40 blur-3xl"
            />

            <div className="relative grid gap-5 lg:grid-cols-5 lg:items-start">
              <ol className="space-y-2.5 lg:col-span-2">
                {steps.map((step, index) => {
                  const Icon = step.icon;
                  const active = index === activeStep;
                  return (
                    <li key={step.title}>
                      <button
                        type="button"
                        onClick={() => setActiveStep(index)}
                        aria-pressed={active}
                        className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                          active
                            ? "border-violet-200 bg-white shadow-md shadow-violet-100/60"
                            : "border-transparent hover:border-slate-200 hover:bg-white/70"
                        }`}
                      >
                        <span
                          className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                            active
                              ? "bg-gradient-to-br from-sky-500 to-violet-600 text-white shadow-sm"
                              : "bg-slate-200/70 text-slate-500"
                          }`}
                        >
                          {index + 1}
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`flex items-center gap-2 text-sm font-semibold ${
                              active ? "text-slate-950" : "text-slate-700"
                            }`}
                          >
                            <Icon
                              className={`size-4 ${active ? "text-violet-600" : "text-slate-400"}`}
                              aria-hidden="true"
                            />
                            {step.title}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-slate-500">
                            {step.description}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              <div className="lg:col-span-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Step {activeStep + 1} · Example
                    </p>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                      0{activeStep + 1} / 03
                    </span>
                  </div>
                  {steps[activeStep].preview}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-24 pb-16 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading eyebrow="Free beta" title="Use Sinterhal for free during the beta.">
            Billing and paid plans are currently disabled. There are no subscription
            charges or in-app credit limits while we learn from early users.
          </SectionHeading>

          <div className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-4 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
            <p className="text-sm leading-6 text-slate-600">
              Create an account to join the beta. Model providers may still incur
              operating costs for Sinterhal, so usage is monitored to keep the service reliable.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/sign-up"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white no-underline transition hover:bg-slate-800"
              >
                Create a free account
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/sign-in"
                className="inline-flex items-center rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 no-underline transition hover:bg-slate-50"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 pb-16 sm:pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <SectionHeading eyebrow="FAQ" title="Questions, answered simply" />

          <div className="mt-10 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-slate-200 bg-white px-5 shadow-sm shadow-slate-200/60 transition-colors open:border-violet-200 open:bg-violet-50/30 sm:px-6"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-[15px] font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
                  {faq.question}
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-transform group-open:rotate-180 group-open:bg-violet-100 group-open:text-violet-700">
                    <ChevronDown className="size-4" aria-hidden="true" />
                  </span>
                </summary>
                <p className="pb-5 pr-8 text-sm leading-6 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="pb-16 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-[32px] border border-violet-200 bg-gradient-to-br from-white via-blue-50/70 to-violet-50/80 px-6 py-12 text-center shadow-sm shadow-slate-200/70 sm:px-12 sm:py-16">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-sky-500 via-violet-500 to-amber-400"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-violet-200/40 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 -left-10 size-64 rounded-full bg-sky-200/40 blur-3xl"
            />

            <div className="relative mx-auto max-w-2xl">
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-white text-violet-700 shadow-sm ring-1 ring-violet-200">
                <Sparkles className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-5 text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Put your busywork on autopilot.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-pretty text-base leading-7 text-slate-600">
                Create your first agent in minutes and let it handle the recurring work while you
                focus on what matters.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/sign-up"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-violet-600 px-6 py-3 text-sm font-semibold text-white no-underline shadow-lg shadow-violet-500/25 transition hover:brightness-105 sm:w-auto"
                >
                  Start building free
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/sign-in"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 no-underline shadow-sm transition hover:bg-slate-50 sm:w-auto"
                >
                  Sign in to your workspace
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-sm">
            <Link href="/" className="flex items-center gap-2.5 no-underline">
              <Image src="/icon.png" alt="" width={32} height={32} className="rounded-lg" />
              <span className="text-base font-bold tracking-tight text-slate-900">
                Sinterhal AI
              </span>
            </Link>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Agents that plan, use your tools, and get the work done — on your schedule.
            </p>
          </div>

          <nav
            className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-600"
            aria-label="Footer"
          >
            <a href="#features" className="no-underline transition-colors hover:text-slate-900">
              Features
            </a>
            <a href="#workflow" className="no-underline transition-colors hover:text-slate-900">
              How it works
            </a>
            <a href="#pricing" className="no-underline transition-colors hover:text-slate-900">
              Free beta
            </a>
            <a href="#faq" className="no-underline transition-colors hover:text-slate-900">
              FAQ
            </a>
            <Link href="/sign-in" className="no-underline transition-colors hover:text-slate-900">
              Sign in
            </Link>
            <Link href="/sign-up" className="no-underline transition-colors hover:text-slate-900">
              Get started
            </Link>
          </nav>
        </div>

        <div className="border-t border-slate-100">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:px-6">
            <p>© {new Date().getFullYear()} Sinterhal AI. All rights reserved.</p>
            <p>Built with Next.js, Clerk, Drizzle &amp; Inngest.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
