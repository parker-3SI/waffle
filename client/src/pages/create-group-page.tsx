import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";
import { CreateGroupFlow } from "@/components/groups/create-group-flow";

export default function CreateGroupPage() {
  const [_, setLocation] = useLocation();
  
  return (
    <PageLayout>
      <div className="p-4">
        <div className="flex items-center mb-4">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setLocation("/")}
            className="mr-2"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold">Create a Group</h1>
        </div>
        
        <div className="max-w-md mx-auto">
          <CreateGroupFlow onClose={() => setLocation("/")} />
        </div>
      </div>
    </PageLayout>
  );
}