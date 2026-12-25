import { NextRequest, NextResponse } from "next/server";
import {currentUser} from "@clerk/nextjs/server"
import { db, tools } from "@/db";
import { eq } from "drizzle-orm";
import { composio } from "@/lib/composio";
import { allowedComposioToolkits } from "@/lib/get-agent-composio-session";

const normalizeToolkitLabel = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

function getComposioToolkit(tool: { slug: string; name: string; provider: string }) {
    const label = normalizeToolkitLabel(`${tool.slug} ${tool.name} ${tool.provider}`);
    const aliases: Record<string, string[]> = {
        github: ["github"],
        gmail: ["gmail", "email"],
        googlecalendar: ["googlecalendar", "calendar"],
        googlesheets: ["googlesheets", "spreadsheet"],
        googledocs: ["googledocs"],
        slack: ["slack"],
        notion: ["notion"],
        reddit: ["reddit"],
    };

    return allowedComposioToolkits.find((toolkit) =>
        (aliases[toolkit.slug] ?? [toolkit.slug]).some((alias) => label.includes(normalizeToolkitLabel(alias)))
    );
}

export async function GET(req:NextRequest){
    const user = await currentUser();
    const userEmail = user?.primaryEmailAddress?.emailAddress;
    if (!userEmail) {
        return NextResponse.json({ error: "Sign in to view integrations." }, { status: 401 });
    }

    // Get All Tools from DB
    const toolsResult = await db.select().from(tools).where(eq(tools.status,'active'));
    const toolkitSlugs = [...new Set(
        toolsResult
            .map(getComposioToolkit)
            .filter((toolkit): toolkit is (typeof allowedComposioToolkits)[number] => Boolean(toolkit))
            .map((toolkit) => toolkit.slug),
    )];

    // Get User Connected Tools list using Composio
    const accounts = toolkitSlugs.length
        ? await composio.connectedAccounts.list({
            //@ts-ignore
            userIds: [userEmail],
            toolkitSlugs,
        })
        : { items: [] };

    //Integration Process
    const integrations = toolsResult.map((tool)=>{
        const composioToolkit = getComposioToolkit(tool);
        const toolAccount = accounts.items.find((account)=>
            account.toolkit.slug.toLowerCase() === composioToolkit?.slug
        );

        return{
            ...tool,
            icon: composioToolkit?.logo ?? tool.icon,
            connectionSlug: composioToolkit?.slug ?? null,
            account:toolAccount??null,
            connected: composioToolkit
                ? toolAccount?.status === 'ACTIVE' ? 'Connected!' : 'Not Connected!'
                : 'Built-in',
        };
    });

    return NextResponse.json(integrations);
}
