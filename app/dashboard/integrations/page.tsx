"use client";
import React from 'react';
import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import moment from "moment";
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserDetailContext } from "@/context/UserDetailContext";
import View from "@/components/custom/run/View";
import type { AgentRunType } from "@/app/dashboard/runs/page";
import axios from 'axios';
import Image from 'next/image';
import { composio } from '@/lib/composio';
import { currentUser } from '@clerk/nextjs/server';

type ToolsType = {
    connected: string,
    name: string,
    icon: string,
    description: string,
    enabled: boolean,
    slug: string,
    account: any

}

export default function Integrations(){
    const {user} = useUser();
    const [toolList,setToolList] = useState<ToolsType[]>()
    const [loading,setLoading] = useState(false);

    useEffect(()=>{
        GetAllTools();
    },[])

    const GetAllTools = async () =>{
        const result = await axios.get('/api/integrations');
        setToolList(result.data);
    }

    const connectTool=async (slug: string)=>{
        setLoading(true)
        const result = await axios.post('/api/integration/tools-connection',{
            slug: slug
        });

        window.open(result?.data?.redirectUrl);
        setLoading(false)
    }

    const disconnectTool = async (connectedAcccountId:string) => {
        setLoading(true);
        const result = await axios.delete('/api/integration/tools-connection',{
            data:{
                connectedAcccountId: connectedAcccountId
            }
        });
        console.log(result.data);
        GetAllTools();
        setLoading(false);
    }


    return(
        <div className='p-10 md:px-10 lg:px-28'>
            <h2 className='text-3xl font-bold tracking-tight'>Integrations</h2>
            <p className='mt-1 text-muted-foreground'>Connect the tools your Agents need to get the work done.</p>

            <div className='grid md:grid-cols-2 lg:grid-cols-3 gap-5 mt-5'>
                {toolList?.map((tool,index)=>(
                    <div className='p-3 border rounded-2xl'>
                        <div className='flex items-center'>
                            <div className='flex items-center justify-between '>
                                <img src={tool.icon} width={35} height={35} />
                                <Badge className={`text-xs ${tool.connected.toLowerCase().startsWith("connected") ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                                    {tool.connected}
                                </Badge>
                            </div>
                            <div className='mt-2'>
                                <h2 className='text-lg font-medium'>{tool.name}</h2>
                                <p className='line-clamp-2 text-sm text-muted-foreground'>{tool.description}</p>
                            </div>
                        </div>
                        <div className='mt-4'>
                            {tool.connected.toLowerCase().startsWith("connected") ?
                            <Button variant={'destructive'} className={'w-full bg-red-700 text-white hover:bg-red-800'} onClick={()=>disconnectTool(tool?.account?.id)} disabled={loading}>Disconnect</Button>:
                            <Button className={'w-full bg-green-700 text-white hover:bg-green-800'} onClick={()=>connectTool(tool.slug)} disabled={loading}>Connect</Button>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )

}
