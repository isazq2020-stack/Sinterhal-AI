import {serve} from "inngest/next"
import {inngest} from "../../../inngest/client"
import { ProcessScheduledAgent, executeScheduledAgentRun } from "@/inngest/function"
export const {GET,POST,PUT} = serve({
    client: inngest,
    functions: [ProcessScheduledAgent, executeScheduledAgentRun],

})
