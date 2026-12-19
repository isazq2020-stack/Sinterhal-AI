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
                <Table className="min-w-[760px]">
                <TableCaption className="py-4 text-sm text-slate-400">All recent agents log.</TableCaption>
                <TableHeader>
                    <TableRow className="border-b border-slate-700 bg-slate-800/70 hover:bg-slate-800/70">
                        <TableHead className="w-[140px] px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Agent</TableHead>
                        <TableHead className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Task</TableHead>
                        <TableHead className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Status</TableHead>
                        <TableHead className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Updated</TableHead>
                        <TableHead className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-300">Result</TableHead>
                        <TableHead className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-300">Action</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {agentRunList.map((run,index)=>(
                    <TableRow key={run.id ?? index} className='border-b border-slate-800/80 transition-colors duration-150 hover:bg-violet-500/[0.07] last:border-0'>
                        <TableCell className="max-w-[180px] px-5 py-4 font-semibold text-slate-100">{run?.name}</TableCell>
                        <TableCell className="max-w-[240px] truncate px-5 py-4 text-slate-300">{run.task}</TableCell>
                        <TableCell className="px-5 py-4">{renderStatus(run.status)}</TableCell>
                        <TableCell className="whitespace-nowrap px-5 py-4 text-sm text-slate-400">{run.completedAt ? moment(run.completedAt).fromNow() : moment(run.createdAt).fromNow()}</TableCell>
                        <TableCell className="px-5 py-4"><View run={run} /></TableCell>
                    </TableRow> 
                    ))}
                </TableBody>
            </Table>
            </div>
        </div>
    )
}
