import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {CreateAgent} from "@/components/custom/agents/CreateAgent";
import MyAgents from "@/components/custom/agents/MyAgents";
export default function AgentsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-2 py-8 sm:px-4">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Agents</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create and manage your AI agents.
        </p>
      </div>

      <Tabs defaultValue="create-agent" className="w-full">
        <TabsList className="w-full sm:w-fit">
          <TabsTrigger value="create-agent" className="flex-1 sm:flex-none">
            Create Agent
          </TabsTrigger>
          <TabsTrigger value="my-agents" className="flex-1 sm:flex-none">
            My Agents
          </TabsTrigger>
        </TabsList>
        <TabsContent value="create-agent" className="pt-4">
          <CreateAgent/>
        </TabsContent>
        <TabsContent value="my-agents" className="pt-4">
          <MyAgents />
        </TabsContent>
      </Tabs>
    </div>
  );
}
