import React from "react"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { AgentRunType } from "@/app/dashboard/runs/page";
import moment from 'moment';
import { Badge } from "@/components/ui/badge";
import { DotIcon } from "lucide-react";
import View from "@/components/custom/run/View";

type Props = {
    agentRunList: AgentRunType[],
}

function getOutputText(output: unknown): string {
    if (output == null) return "";
    if (typeof output === "string") return output;
    if (typeof output === "object" && "finalOutput" in output) {
        const finalOutput = (output as { finalOutput?: unknown }).finalOutput;
        if (typeof finalOutput === "string") return finalOutput;
    }
    try {
        return JSON.stringify(output);
    } catch {
        return String(output);
    }
}

function getResultPreview(run: AgentRunType): { text: string; isError: boolean } {
    const status = run.status?.toLowerCase();
    if (status === "failed") {
        return { text: run.error ? String(run.error) : "This run failed.", isError: true };
    }
    const outputText = getOutputText(run.output).replace(/\s+/g, " ").trim();
    if (outputText) return { text: outputText, isError: false };
    if (status && ["scheduled", "queued", "running"].includes(status)) {
        return { text: "Waiting for the agent to finish…", isError: false };
    }
    return { text: "No output was saved for this run.", isError: false };
}

export default function RecentRuns({agentRunList}:Props){

    const renderStatus = (status: string) => {
        return (
        <Badge className={`${status=='completed'?'bg-green-100 text-green-700':
                             status=='failed'?'bg-red-100 text-red-700':
                             status=='scheduled'?'bg-slate-100 text-slate-700':
                             'bg-yellow-100 text-yellow-700'
        }`}>
          <DotIcon/>  {status}
        </Badge>
        );
    }

    return(
        <div className = 'mt-12 space-y-4'>
            <h2 className='text-2xl font-bold tracking-tight text-slate-100'>Recent Runs</h2>
            <div className='mt-3 overflow-x-auto rounded-2xl border border-slate-700/70 bg-gradient-to-br from-slate-900 via-slate-900 to-violet-950/30 shadow-lg shadow-black/20 ring-1 ring-white/5'>
                <Table className="w-full min-w-[1090px] table-fixed">
                <colgroup>
                    <col className="w-[190px]" />
                    <col className="w-[240px]" />
                    <col className="w-[140px]" />
                    <col className="w-[140px]" />
                    <col className="w-[280px]" />
                    <col className="w-[100px]" />
                </colgroup>
                <TableCaption className="py-4 text-sm text-slate-400">All recent agent runs.</TableCaption>
                <TableHeader>
                    <TableRow className="border-b border-slate-700 bg-slate-800/70 hover:bg-slate-800/70">
                        <TableHead className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Agent</TableHead>
                        <TableHead className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Task</TableHead>
                        <TableHead className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Status</TableHead>
                        <TableHead className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Updated</TableHead>
                        <TableHead className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Result</TableHead>
                        <TableHead className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-300">Action</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {agentRunList.length === 0 ? (
                        <TableRow className='border-0'>
                            <TableCell colSpan={6} className="px-5 py-10 text-center text-sm text-slate-400">
                                No agent runs yet. Run an agent to see its result here.
                            </TableCell>
                        </TableRow>
                    ) : agentRunList.map((run,index)=>{
                        const preview = getResultPreview(run);
                        return (
                        <TableRow key={run.id ?? index} className='border-b border-slate-800/80 transition-colors duration-150 hover:bg-violet-500/[0.07] last:border-0'>
                            <TableCell className="px-5 py-4 font-semibold text-slate-100">
                                <span className="block truncate" title={run?.name ?? "Agent"}>
                                    {run?.name ?? "Agent"}
                                </span>
                            </TableCell>
                            <TableCell className="px-5 py-4 text-slate-300">
                                <span className="block truncate" title={run.task ?? ""}>{run.task}</span>
                            </TableCell>
                            <TableCell className="px-5 py-4">{renderStatus(run.status)}</TableCell>
                            <TableCell className="whitespace-nowrap px-5 py-4 text-sm text-slate-400">{run.completedAt ? moment(run.completedAt).fromNow() : moment(run.createdAt).fromNow()}</TableCell>
                            <TableCell className={`px-5 py-4 text-sm ${preview.isError ? "text-rose-300" : "text-slate-300"}`}>
                                <span className="block truncate" title={preview.text}>{preview.text}</span>
                            </TableCell>
                            <TableCell className="px-5 py-4 text-right">
                                <View run={run} />
                            </TableCell>
                        </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
            </div>
        </div>
    )
}
