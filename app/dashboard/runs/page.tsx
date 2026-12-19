"use client"
import Stats from '@/components/custom/run/Stats';
import React, {useEffect, useState} from "react";
import axios from "axios";
import RecentRuns from '@/components/custom/run/RecentRuns';

export type AgentRunType={
    id:string,
    agentId: string,
    email: string, 
    status: string,
    output: any,
    error: any,
    scheduledFor: string | Date,
    timezone: string,
    startedAt: string | Date | null,
    completedAt: any,
    createdAt: any,
    name: string | null,
    agentImage: string | null,
    description: string | null,
    task: string | null,
}

type statsType={
    completed: number,
    failed: number,
    scheduled: number,
}



function RunPage(){
    const [agentRunList, setAgentRunList] = useState<AgentRunType[]>();
    const [loading,setLoading] = useState(false);
    const [stats,setStats] = useState<statsType>()

    useEffect(() => {
        GetAllUserAgentRun();
    },[])


    const GetAllUserAgentRun = async () => {
        setLoading(true);
        const result = await axios.get('/api/agentlog')
        console.log(result);
        setAgentRunList(result.data);


        const completedRun = result?.data.filter((item:AgentRunType)=>item.status=='completed');
        const failedRun = result?.data.filter((item:AgentRunType)=>item.status=='failed');
        const scheduledRun = result?.data.filter((item:AgentRunType)=>item.status=='scheduled');

        setStats({
            completed: completedRun.length,
            failed: failedRun.length,
            scheduled: scheduledRun.length,
        });
        setLoading(false);
    }
    return(
        <div className='p-10 md:px-15 lg:px-28'>
            <h2 className = 'font-bold text-3xl'>Agent Runs</h2>
            <p className='mt-1 text-muted-foreground '>See what your Agents are working on and review their results</p>
            <Stats
            completed={stats?.completed}
            failed={stats?.failed}
            scheduled={stats?.scheduled}
            />

            <RecentRuns agentRunList={agentRunList ?? []}/>
        </div>
    )
}

export default RunPage;
