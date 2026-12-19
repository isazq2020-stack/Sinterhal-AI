import Browserbase from "@browserbasehq/sdk"
import { tool } from "@openai/agents";
import { z } from "zod";

async function researchWithBrowserbase(task:string){
    const bb = new Browserbase({
        apiKey: process.env.BROWSERBASE_API_KEY,
    })

    const {runId} = await bb.agents.runs.create({
        agentId: process.env.BROWSERBASE_AGENT_ID,
        task: `Perform read-only web research. Do not sign in, submit forms, purchase items, post content, or change website data. Research request: ${task}`,
        browserSettings: {proxies:true},
    })

    const deadline = Date.now() + 4 * 60 * 1000;
    const terminaL = ["COMPLETED","FAILED","STOPPED","TIMED_OUT"]; 

    while (Date.now() < deadline) {
        const run = await bb.agents.runs.retrieve(runId);

        if (terminaL.includes(run.status)) {
            return {
                runId,status: run.status, result: run.result,
            };
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    throw new Error("Timeout: The Browserbase agent did not complete");
}

export const browserbaseResearchTool = tool({
    name: "browser_research",
    description:
        "Use this tool to browse or search websites, compare current product prices, check current availability, or verify information from websites. It is for read-only research; do not use it to sign in, submit forms, purchase items, post content, or modify websites.",
    parameters: z.object({
        task: z.string().trim().min(1).max(2000).describe(
            "A clear web research request, including the product, topic, location, or websites to check."
        ),  
    }),
    async execute({ task }) {
        try {
            const resp = await researchWithBrowserbase(task);
            return JSON.stringify(resp);
        } catch (e: unknown) {
            return JSON.stringify({
                status: "ERROR",
                error: e instanceof Error ? e.message : String(e),
            });
        }
    },
})
