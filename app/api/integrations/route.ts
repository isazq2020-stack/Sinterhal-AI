import { NextRequest, NextResponse } from "next/server";
import {currentUser} from "@clerk/nextjs/server"
import { db, tools } from "@/db";
import { eq } from "drizzle-orm";
import { composio } from "@/lib/composio";
export async function GET(req:NextRequest){
    const user = await currentUser();

    // Get All Tools from DB
    const toolsResult = await db.select().from(tools).where(eq(tools.status,'active'));
    
    const slugs = toolsResult.map((tool)=>tool.slug);
    // Get User Connected Tools list using Composio
    const accounts = await composio.connectedAccounts.list({
        //@ts-ignore
        userIds: [user?.primaryEmailAddress?.emailAddress??''],
        toolkitSlugs: slugs
    })

    //Integration Process
    const integrations = toolsResult.map((tool)=>{
        const toolAccount = accounts.items.find((account)=>
            account.toolkit.slug.toLowerCase()==tool.slug
        )

        return{
            ...tool,
            account:toolAccount??null,
            connected:toolAccount?.status == 'ACTIVE' ? 'Connected!' :'Not Connected!'
        };
    });

    return NextResponse.json(integrations);
}