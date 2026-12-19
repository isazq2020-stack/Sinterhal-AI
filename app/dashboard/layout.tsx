import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/custom/dashboard/AppSidebar';

export default function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <SidebarProvider>
            <AppSidebar />
            <div className="flex min-h-svh min-w-0 flex-1 flex-col">
                <header className="flex h-16 items-center justify-between border-b px-5">
                    <SidebarTrigger />
                    <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-foreground no-underline">
                        <Image src="/icon.png" alt="" width={32} height={32} priority />
                        <span>Sinterhal AI</span>
                    </Link>
                </header>
                <main className="w-full min-w-0 flex-1 p-6">{children}</main>
            </div>
        </SidebarProvider>
    );
}
