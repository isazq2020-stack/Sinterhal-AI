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
  CalendarDays,
  Calculator,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  Github,
  Globe,
  Languages,
  Mail,
  Plug,
  RefreshCw,
  Search,
  Sparkles,
  Table2,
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
    connectionSlug: string | null,
    name: string,
    icon: string,
    description: string,
    enabled: boolean,
    slug: string,
    account: any

}

function getToolIcon(tool: ToolsType) {
    const label = `${tool.slug} ${tool.name} ${tool.description}`.toLowerCase();
    if (label.includes("github")) return Github;
    if (label.includes("gmail") || label.includes("email")) return Mail;
    if (label.includes("calendar")) return CalendarDays;
    if (label.includes("search")) return Search;
    if (label.includes("translat") || label.includes("language")) return Languages;
    if (label.includes("csv") || label.includes("spreadsheet") || label.includes("sheet")) return Table2;
    if (label.includes("calculator") || label.includes("calculat")) return Calculator;
    if (label.includes("export") || label.includes("download")) return Download;
    if (label.includes("file") || label.includes("document")) return FileText;
    if (label.includes("web") || label.includes("page") || label.includes("reader")) return Globe;
    if (label.includes("summar")) return Sparkles;
    return Plug;
}

function ToolLogo({ tool }: { tool: ToolsType }) {
    const [imageFailed, setImageFailed] = useState(false);
    const Icon = getToolIcon(tool);

    if (!tool.icon || imageFailed) {
        return (
            <div className="flex size-[35px] shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground" aria-hidden="true">
                <Icon className="size-5" />
            </div>
        );
    }

    return (
        <img
            src={tool.icon}
            alt=""
            width={35}
            height={35}
            className="size-[35px] shrink-0 object-contain"
            onError={() => setImageFailed(true)}
        />
    );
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
        const result = await axios.post('/api/integrations/tools-connection',{
            slug: slug
        });

        const redirectUrl = result?.data?.redirectUrl;
        if (redirectUrl) window.location.assign(redirectUrl);
        setLoading(false)
    }

    const disconnectTool = async (connectedAcccountId:string) => {
        setLoading(true);
        const result = await axios.delete('/api/integrations/tools-connection',{
            data:{
                connectedAccountId: connectedAcccountId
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
                {toolList?.map((tool)=>(
                    <div key={tool.slug} className='p-3 border rounded-2xl'>
                        <div className='flex items-center'>
                            <div className='flex items-center justify-between '>
                                <ToolLogo tool={tool} />
                                <Badge className={`text-xs ${!tool.connectionSlug ? "bg-muted text-muted-foreground" : tool.connected.startsWith("Connected") ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                                    {tool.connected}
                                </Badge>
                            </div>
                            <div className='mt-2'>
                                <h2 className='text-lg font-medium'>{tool.name}</h2>
                                <p className='line-clamp-2 text-sm text-muted-foreground'>{tool.description}</p>
                            </div>
                        </div>
                        <div className='mt-4'>
                            {tool.connectionSlug && (tool.connected.startsWith("Connected") ?
                            <Button variant={'destructive'} className={'w-full bg-red-700 text-white hover:bg-red-800'} onClick={()=>disconnectTool(tool?.account?.id)} disabled={loading}>Disconnect</Button>:
                            <Button className={'w-full bg-green-700 text-white hover:bg-green-800'} onClick={()=>connectTool(tool.connectionSlug!)} disabled={loading}>Connect</Button>)}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )

}
