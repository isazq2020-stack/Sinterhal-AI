"use client"
import axios from "axios";
import { useEffect, useState } from "react";
import { CreatedAgentType } from "./CreateAgent";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button";
import { Ellipsis, Play, Pause, Pencil, Trash, CalendarClockIcon, MessageCircle, Loader2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";
import AgentEditSheet from "./AgentEditSheet";
import AgentChatDrawer from "./AgentChatDrawer";
import DeleteAgent from "./DeleteAgent";

function MyAgents(){

    const [myAgents,setMyAgents] = useState<CreatedAgentType[]|null>();
    const [editingAgent, setEditingAgent] = useState<CreatedAgentType | null>(null);
    const [openEditAgentSheet, setOpenEditAgentSheet] = useState(false);
    const [selectedEditAgent,setSelectedEditAgent] = useState<CreatedAgentType|null>();
    const [openChatDrawer, setOpenChatDrawer] = useState(false);
    const [agentToDelete, setAgentToDelete] = useState<CreatedAgentType | null>(null);
    const [deletingAgentId, setDeletingAgentId] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [openDeleteAlert, setOpenDeleteAlert] = useState(false);
    const [updatingAgentStatusId, setUpdatingAgentStatusId] = useState<string | null>(null);
    const [runningAgentId, setRunningAgentId] = useState<string | null>(null);

    useEffect(() => {
        AllUsersAgent();

    },[])
    const AllUsersAgent =  async () => {
        const result = await axios.get('/api/agent');
        console.log(result);
        setMyAgents(result.data.agents ?? [])
    }

    const runAgentNow = async (agent: CreatedAgentType) => {
        if (runningAgentId !== null) return;

        setRunningAgentId(agent.agentId);
        try {
            const result = await axios.post("/api/agent/run", { agentId: agent.agentId });
            if (!result.data.finalOutput) throw new Error("The agent returned an empty response.");

            toast.add({
                type: "success",
                title: `${agent.name || "Agent"} finished running.`,
            });
            setSelectedEditAgent(agent);
            setOpenChatDrawer(true);
        } catch (error) {
            const message = axios.isAxiosError(error)
                ? error.response?.data?.error ?? error.message
                : error instanceof Error ? error.message : "Could not run this agent.";
            toast.add({ type: "error", title: String(message) });
        } finally {
            setRunningAgentId(null);
        }
    };

    const updateAgentStatus = async (agentConfig: CreatedAgentType) => {
        if (updatingAgentStatusId) return;

        const isPaused = ["pause", "paused"].includes(agentConfig.status.toLowerCase());
        const nextStatus = isPaused ? "active" : "pause";
        setUpdatingAgentStatusId(agentConfig.agentId);

        try {
            const result = await axios.put("/api/agent/configure", {
                agentId: agentConfig.agentId,
                status: nextStatus,
            });
            const updatedAgent = result.data.agent as CreatedAgentType;
            setMyAgents((currentAgents) =>
                (currentAgents ?? []).map((agent) =>
                    agent.agentId === updatedAgent.agentId
                        ? { ...agent, status: updatedAgent.status }
                        : agent,
                ),
            );
            toast.add({
                type: "success",
                title: `${agentConfig.name} is now ${nextStatus.toUpperCase()}.`,
            });
        } catch (error) {
            const message = axios.isAxiosError(error)
                ? error.response?.data?.error ?? error.message
                : error instanceof Error ? error.message : "Could not update the agent status.";
            toast.add({ type: "error", title: String(message) });
        } finally {
            setUpdatingAgentStatusId(null);
        }
    }

    const deleteSelectedAgent = async () => {
        if (!agentToDelete) return;

        const target = agentToDelete;
        setDeletingAgentId(target.agentId);
        setDeleteError(null);
        try {
            const result = await axios.delete("/api/agent/configure", {
                data: { agentId: target.agentId },
            });
            if (!result.data.deleted) throw new Error("The agent was not deleted.");
            setMyAgents((currentAgents) => (currentAgents ?? []).filter((agent) => agent.agentId !== target.agentId));
            toast.add({
                type: "success",
                title: `${target.name || "Agent"} has been successfully deleted.`,
            });
            setAgentToDelete(null);
            setOpenDeleteAlert(false);
        } catch (error) {
            const message = axios.isAxiosError(error)
                ? error.response?.data?.error ?? error.message
                : error instanceof Error ? error.message : "Could not delete the agent.";
            setDeleteError(String(message));
        } finally {
            setDeletingAgentId(null);
        }
    };
    return(
        <div className="mt-5">
            <h2 className="font-bold text-2xl ">My Agents</h2>
            <p className="text-sm text-muted-foreground mt-1">Run, Manage, and Update All the Agents you have created!</p>

            <div className= "grid grid-cols-2 2xl:grid-cols-3 gap-5 mt-5">
                {myAgents?.map((agent) => {
                    const isPaused = ["pause", "paused"].includes(agent.status.toLowerCase());
                    return (
                    <div key={agent.agentId} className="p-3 border rounded-2xl ">
                        <div className="flex justify-between items-center">
                            <img src={agent?.agentImage} alt={agent?.name} width={30} height={30} className="p-2 border size-16 rounded-xl bg-slate-200"/>
                            <div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="More agent actions" />}>
                                        <Ellipsis/>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuGroup>
                                            <DropdownMenuItem
                                                disabled={isPaused || runningAgentId !== null}
                                                onClick={() => { void runAgentNow(agent); }}
                                            >
                                                {runningAgentId === agent.agentId
                                                    ? <Loader2 className="animate-spin" />
                                                    : <Play />}
                                                {runningAgentId === agent.agentId ? "Running..." : "Run Agent"}
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                disabled={updatingAgentStatusId !== null}
                                                onClick={() => { void updateAgentStatus(agent); }}
                                            >
                                                {isPaused ? (
                                                    <svg
                                                        aria-hidden="true"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        className="size-4"
                                                    >
                                                        <rect x="3" y="3" width="18" height="18" rx="2" />
                                                        <path d="m10 8 6 4-6 4z" />
                                                    </svg>
                                                ) : <Pause />}
                                                {updatingAgentStatusId === agent.agentId
                                                    ? "Updating..."
                                                    : isPaused ? "Activate Agent" : "Pause Agent"}
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => {
                                                setEditingAgent(agent);
                                                setOpenEditAgentSheet(true);
                                                setSelectedEditAgent(agent)
                                            }}>
                                                <Pencil /> Edit Agent
                                            </DropdownMenuItem>
                                        </DropdownMenuGroup>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuGroup>
                                            <DropdownMenuItem
                                                variant="destructive"
                                                onClick={() => {
                                                    setAgentToDelete(agent);
                                                    setDeleteError(null);
                                                    setOpenDeleteAlert(true);
                                                }}
                                            >
                                                <Trash /> Delete Agent
                                            </DropdownMenuItem>
                                        </DropdownMenuGroup>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                        </div>

                        <div className="my-2">
                            <h2 className="font-bold flex gap-2">{agent?.name} <span className={`font-normal px-2 py-0.5 rounded-2xl ${isPaused ? "text-yellow-700 bg-yellow-100" : "text-green-700 bg-green-100"}`}>{isPaused ? "PAUSE" : "ACTIVE"}</span></h2>
                            <p className="line-clamp-1 mt-1">{agent?.description}</p>
                            <div className="flex gap-1 items-center mt-4">
                                <CalendarClockIcon className="h-4 w-4 text-purple-700"/>
                                <p className="text-sm text-muted-foreground">{agent?.schedule?.frequency}
                                    {agent?.schedule?.type == 'recurring' &&
                                    <span>
                                        &nbsp; at {agent?.schedule?.time}
                                    </span>}
                                </p>
                            </div>
                            <Separator className={'my-3'}/>
                            <div className="flex items-center gap-2.5 w-full ">
                                <Button
                                    variant="outline"
                                    className="bg-green-700 text-white hover:bg-green-800 flex-1 mt-3"
                                    disabled={isPaused || runningAgentId !== null}
                                    onClick={() => { void runAgentNow(agent); }}
                                >
                                    {runningAgentId === agent.agentId
                                        ? <Loader2 className="animate-spin" />
                                        : <Play />}
                                    {runningAgentId === agent.agentId ? "Running..." : "Run Agent"}
                                </Button>
                                <Button
                                    className="bg-purple-700 hover:bg-purple-800 flex-1 mt-3"
                                    onClick={() => {
                                        setOpenChatDrawer(true);
                                        setSelectedEditAgent(agent);
                                    }}
                                >
                                    <MessageCircle/>Chat With Agent
                                </Button>
                            </div>
                        </div>
                        <AgentEditSheet
                            agentConfig={editingAgent}
                            open={openEditAgentSheet && editingAgent?.agentId === agent.agentId}
                            onOpenChange={(isOpen) => {
                                setOpenEditAgentSheet(isOpen);
                                setEditingAgent(isOpen ? agent : null);
                            }}
                            onSaved={() => { void AllUsersAgent(); }}
                        />
                    </div>
                    );
                })}
            </div>
            <DeleteAgent
                openAlert={openDeleteAlert}
                agentName={agentToDelete?.name}
                deleting={agentToDelete !== null && deletingAgentId === agentToDelete.agentId}
                error={deleteError}
                onOpenChange={(isOpen) => {
                    if (deletingAgentId !== null) return;
                    setOpenDeleteAlert(isOpen);
                    if (!isOpen) {
                        setAgentToDelete(null);
                        setDeleteError(null);
                    }
                }}
                onConfirm={() => { void deleteSelectedAgent(); }}
            />
            {openChatDrawer && selectedEditAgent && (
                <AgentChatDrawer
                    agent={selectedEditAgent}
                    open={openChatDrawer}
                    onOpenChange={(isOpen) => {
                        setOpenChatDrawer(isOpen);
                        if (!isOpen) setSelectedEditAgent(null);
                    }}
                />
            )}
        </div>
    )

}

export default MyAgents;
