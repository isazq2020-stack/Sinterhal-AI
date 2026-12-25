import { eq } from "drizzle-orm";
import { composio } from "./composio";
import { AgentConfig, db } from "@/db";

type AgentSessionConfig = {
    agentId: string;
    composioSessionId?: string | null;
    requiredToolkits?: string[] | null;
    disabledToolkits?: string[] | null;
};

export const allowedComposioToolkits = [
    { slug: "github", name: "GitHub", logo: "https://logos.composio.dev/api/github" },
    { slug: "reddit", name: "Reddit", logo: "https://logos.composio.dev/api/reddit" },
    { slug: "notion", name: "Notion", logo: "https://logos.composio.dev/api/notion" },
    { slug: "googlesheets", name: "Google Sheets", logo: "https://logos.composio.dev/api/googlesheets" },
    { slug: "gmail", name: "Gmail", logo: "https://logos.composio.dev/api/gmail" },
    { slug: "slack", name: "Slack", logo: "https://logos.composio.dev/api/slack" },
    { slug: "googlecalendar", name: "Google Calendar", logo: "https://logos.composio.dev/api/googlecalendar" },
    { slug: "googledocs", name: "Google Docs", logo: "https://logos.composio.dev/api/googledocs" },
    { slug: "googledrive", name: "Google Drive", logo: "https://logos.composio.dev/api/googledrive" },
] as const;

export const allowedComposioToolkitSlugs = allowedComposioToolkits.map(({ slug }) => slug);

export async function getOrCreateAgentSession(agentConfig: AgentSessionConfig,userEmail: string) {

    const requestedToolkits = new Set(agentConfig.requiredToolkits ?? []);
    const disabledToolkits = new Set(agentConfig.disabledToolkits ?? []);
    const toolkits = allowedComposioToolkitSlugs.filter(
        (slug) => requestedToolkits.has(slug) && !disabledToolkits.has(slug),
    );


    if (agentConfig.composioSessionId) {
        const session = await composio.use(agentConfig.composioSessionId);
        await session.update({ toolkits });
        return session;
}

    const session = await composio.sessions.create(userEmail, { toolkits });

    await saveComposioSessionId(agentConfig?.agentId, session);
    return session;
}

const saveComposioSessionId = async (
    agentId: string,
    session: { sessionId: string },
) => {
    return db.update(AgentConfig).set({
        composioSessionId: session.sessionId,
    }).where(eq(AgentConfig.agentId, agentId));
};
