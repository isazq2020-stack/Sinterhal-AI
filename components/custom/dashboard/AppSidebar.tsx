"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  AppWindow,
  Blocks,
  Bot,
  CreditCard,
  Layers,
  Play,
  Settings,
} from "lucide-react";
import { useContext } from "react";
import { UserButton } from "@clerk/nextjs";
import { UserDetailContext } from "@/context/UserDetailContext";
import { Progress } from "@/components/ui/progress";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

export function AppSidebar() {
  const path = usePathname();
  const router = useRouter();
  const { userDetail } = useContext(UserDetailContext) ?? {};

  return (
    <Sidebar>
      <SidebarHeader className="flex flex-row items-center gap-2.5 px-4 py-4">
        <Image src="/icon.png" alt="" width={36} height={36} priority />
        <h2 className="text-lg font-semibold text-slate-900">Sinterhal AI</h2>
      </SidebarHeader>

      <SidebarContent className="gap-2">
        <SidebarGroup className="flex gap-1 px-3 py-2">
          <SidebarGroupLabel className="mb-1 px-1 text-[11px] font-medium text-slate-500">
            Workspace
          </SidebarGroupLabel>

          <SidebarMenuButton
            onClick={() => router.push("/dashboard")}
            isActive={path === "/dashboard"}
            className={`h-10 gap-2.5 px-2.5 text-sm ${path === "/dashboard" ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-blue-50"}`}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-blue-100">
              <AppWindow className="size-4 text-blue-700" aria-hidden="true" />
            </span>
            <span>Dashboard</span>
          </SidebarMenuButton>

          <SidebarMenuButton
            onClick={() => router.push("/dashboard/agents")}
            isActive={path.startsWith("/dashboard/agents")}
            className={`h-10 gap-2.5 px-2.5 text-sm ${path.startsWith("/dashboard/agents") ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-violet-50"}`}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-violet-100">
              <Bot className="size-4 text-violet-700" aria-hidden="true" />
            </span>
            <span>Agents</span>
          </SidebarMenuButton>

          <SidebarMenuButton
            onClick={() => router.push("/dashboard/runs")}
            isActive={path.startsWith("/dashboard/runs")}
            className={`h-10 gap-2.5 px-2.5 text-sm ${path.startsWith("/dashboard/runs") ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-emerald-50"}`}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
              <Play className="size-4 text-emerald-700" aria-hidden="true" />
            </span>
            <span>Runs</span>
          </SidebarMenuButton>

          <SidebarMenuButton
            onClick={() => router.push("/dashboard/integrations")}
            isActive={path.startsWith("/dashboard/integrations")}
            className={`h-10 gap-2.5 px-2.5 text-sm ${path.startsWith("/dashboard/integrations") ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-orange-50"}`}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-orange-100">
              <Blocks className="size-4 text-orange-700" aria-hidden="true" />
            </span>
            <span>Integrations</span>
          </SidebarMenuButton>

          <SidebarMenuButton
            onClick={() => router.push("/dashboard/templates")}
            isActive={path.startsWith("/dashboard/templates")}
            className={`h-10 gap-2.5 px-2.5 text-sm ${path.startsWith("/dashboard/templates") ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-pink-50"}`}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-pink-100">
              <Layers className="size-4 text-pink-700" aria-hidden="true" />
            </span>
            <span>Templates</span>
          </SidebarMenuButton>
        </SidebarGroup>

        <SidebarGroup className="flex gap-1 px-3 py-2">
          <SidebarGroupLabel className="mb-1 px-1 text-[11px] font-medium text-slate-500">
            Users
          </SidebarGroupLabel>

          <SidebarMenuButton
            onClick={() => router.push("/dashboard/settings")}
            isActive={path.startsWith("/dashboard/settings")}
            className={`h-10 gap-2.5 px-2.5 text-sm ${path.startsWith("/dashboard/settings") ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-slate-100"}`}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100">
              <Settings className="size-4 text-slate-600" aria-hidden="true" />
            </span>
            <span>Settings</span>
          </SidebarMenuButton>

          <SidebarMenuButton
            onClick={() => router.push("/dashboard/billing")}
            isActive={path.startsWith("/dashboard/billing")}
            className={`h-10 gap-2.5 px-2.5 text-sm ${path.startsWith("/dashboard/billing") ? "bg-slate-100 text-slate-900" : "text-slate-700 hover:bg-green-50"}`}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-green-100">
              <CreditCard className="size-4 text-green-700" aria-hidden="true" />
            </span>
            <span>Billing</span>
          </SidebarMenuButton>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <h2 className="flex items-center justify-between text-sm font-medium text-slate-500">
            Agents
            <span>{userDetail?.agentCredits}/5</span>
          </h2>
          <h2 className="flex items-center justify-between text-sm font-medium text-slate-500">
            Credits
            <span>{userDetail?.usageCredits}</span>
          </h2>
          <Progress value={75} className="mt-2 w-full" aria-label="Credit usage" />
        </div>

        <div className="flex items-center gap-2 px-2 py-2">
          <UserButton />
          <span className="min-w-0 truncate text-sm font-medium text-slate-700">
            {userDetail?.name ?? userDetail?.email ?? "Account"}
          </span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
