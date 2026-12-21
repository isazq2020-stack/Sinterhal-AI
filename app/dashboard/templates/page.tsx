import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  Globe,
  Mail,
  Sparkles,
} from "lucide-react";

const templates = [
  {
    title: "Find latest jobs",
    description:
      "Search the web for the latest jobs matching my profile and summarize the best opportunities.",
    icon: BriefcaseBusiness,
    iconBg: "bg-orange-100",
    iconColor: "text-orange-600",
  },
  {
    title: "Daily inbox summary",
    description:
      "Summarize important emails and highlight what needs my attention or a reply.",
    icon: Mail,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
  },
  {
    title: "Research a topic",
    description:
      "Search the web for a topic, compare reliable sources, and prepare a cited summary.",
    icon: Globe,
    iconBg: "bg-violet-100",
    iconColor: "text-violet-600",
  },
  {
    title: "Plan my day",
    description:
      "Review my calendar and tasks, then create a prioritized plan for today.",
    icon: CalendarDays,
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
  },
];

export default function TemplatesPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 pb-10 text-slate-900">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Templates</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Start faster with ready-made agent ideas. Open Agents and describe what you want
          to build.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {templates.map((template) => {
          const Icon = template.icon;
          return (
            <div
              key={template.title}
              className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/60 transition hover:shadow-md hover:shadow-slate-200/70"
            >
              <span
                className={`flex size-11 items-center justify-center rounded-2xl ${template.iconBg} ${template.iconColor}`}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">
                {template.title}
              </h2>
              <p className="mt-1.5 flex-1 text-sm leading-6 text-slate-600">
                {template.description}
              </p>
              <Link
                href="/dashboard/agents"
                className="mt-5 inline-flex items-center gap-2 self-start rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white no-underline shadow-sm transition hover:bg-slate-800"
              >
                Use template
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          );
        })}
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50/60 px-4 py-3.5 text-sm text-violet-900">
        <Sparkles className="mt-0.5 size-4 shrink-0 text-violet-600" aria-hidden="true" />
        <p>
          Templates are starting points — copy a description into the Create Agent form and
          adjust the schedule, tools, and output to fit your workflow.
        </p>
      </div>
    </div>
  );
}
