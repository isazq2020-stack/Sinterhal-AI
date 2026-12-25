import { composio } from "@/lib/composio";
import { currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { allowedComposioToolkits } from "@/lib/get-agent-composio-session";

export async function POST(req:NextRequest){
    const user = await currentUser();
    const userEmail = user?.primaryEmailAddress?.emailAddress;
    if (!userEmail) {
        return NextResponse.json({ error: "Sign in to connect an integration." }, { status: 401 });
    }

    const { slug } = await req.json();
    if (!allowedComposioToolkits.some((toolkit) => toolkit.slug === slug)) {
        return NextResponse.json({ error: "This integration does not support a Composio connection." }, { status: 400 });
    }

    const authConfig = await composio.authConfigs.create(slug);
    const connection = await composio.connectedAccounts.link(userEmail, authConfig.id);

    return NextResponse.json({
        redirectUrl: connection.redirectUrl,
    })
}

export async function DELETE(req: NextRequest){
    const user = await currentUser();
    if (!user?.primaryEmailAddress?.emailAddress) {
        return NextResponse.json({ error: "Sign in to disconnect an integration." }, { status: 401 });
    }

    const {connectedAccountId} = await req.json();
    if (typeof connectedAccountId !== "string" || !connectedAccountId.trim()) {
        return NextResponse.json({ error: "A connected account ID is required." }, { status: 400 });
    }

    await composio.connectedAccounts.disable(connectedAccountId);
    return NextResponse.json({'success':true});
}
