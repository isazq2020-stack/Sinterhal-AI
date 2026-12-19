import { CalendarCheck2Icon, Ellipsis, Pause, Pencil, Play, Trash } from "lucide-react";
import type { CreatedAgentType } from "./CreateAgent";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import AgentEditSheet from "./AgentEditSheet";


type Props={
    createdAgent: CreatedAgentType|null,
    onUpdated?: (agent: CreatedAgentType) => void,
}
function NewAgentCard({createdAgent, onUpdated}:Props){
    const nextRun = createdAgent?.schedule?.time ?? createdAgent?.schedule?.details ?? "On demand";
    const runFrequency = createdAgent?.schedule?.frequency ?? "On demand";

    return(
        <div className= "flex items-center justify-between border mt-7 p-4 rounded-2xl shadow-xl hover:shadow-purple-100">
            <div className="flex gap-4 items-center">
                <img className="p-2 bg-slate-150 rounded-xl "src = {createdAgent?.agentImage} alt={createdAgent?.name} width = {60} height={60}/>
                <div className= "flex flex-col -gap-1">
                <h2 className="font-semibold flex gap-2 items-center ">{createdAgent?.name}
                    <span className="text-green-700 bg-green-100 text-sm rounded-2xl px-2">{createdAgent?.status}</span>
                </h2>
                <p className="text-muted-foreground text-md line-clamp-1">{createdAgent?.description}</p>
                <div className = "flex gap-3 items-center text-muted-foreground text-sm items-center mt-2">
                    <div className="flex gap-2">
                        <CalendarCheck2Icon/> Next Run On {nextRun}
                    </div>
                    <h2>Runs {runFrequency}</h2>
                </div>
                </div>
            </div>

            <div className = "flex gap-2 items-center text-muted-foreground">
                <AgentEditSheet agentConfig={createdAgent} onSaved={onUpdated}>
                    <Button variant={'ghost'} size={'icon'} aria-label="Edit agent">
                        <Pencil/>
                    </Button>
                </AgentEditSheet>

                

                <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="More agent actions" />}>
                        <Ellipsis/>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuGroup>
                            <DropdownMenuItem><Play/>Run Agent</DropdownMenuItem>
                            <DropdownMenuItem><Pause/>Pause Agent</DropdownMenuItem>
                            <DropdownMenuItem><Pencil/>Edit Agent</DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                                <DropdownMenuItem variant={'destructive'}><Trash/>Delete</DropdownMenuItem>
                                </DropdownMenuGroup>
                    </DropdownMenuContent>
                </DropdownMenu>

            </div>
        </div>
    );

}

export default NewAgentCard;
