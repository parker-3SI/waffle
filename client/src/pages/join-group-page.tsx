import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { 
  Card, 
  CardContent, 
  CardFooter, 
  CardHeader, 
  CardTitle, 
  CardDescription 
} from "@/components/ui/card";
import { 
  ArrowLeft, 
  UserPlus, 
  Check, 
  AlertTriangle, 
  Loader2 
} from "lucide-react";

export default function JoinGroupPage() {
  const { code } = useParams();
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [groupId, setGroupId] = useState<number | null>(null);

  // Mutation for joining a group
  const joinMutation = useMutation({
    mutationFn: async (inviteCode: string) => {
      const response = await apiRequest("POST", "/api/groups/join", { inviteCode });
      return await response.json();
    },
    onSuccess: (data) => {
      console.log("Successfully joined group:", data);
      setStatus("success");
      setGroupId(data.groupId);
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      
      toast({
        title: "Welcome to the group!",
        description: "You've successfully joined"
      });
      
      // After a short delay, redirect to the group page
      setTimeout(() => {
        setLocation(`/group/${data.groupId}`);
      }, 1500);
    },
    onError: (error: any) => {
      console.error("Failed to join group:", error);
      setStatus("error");
      setError(error.message || "Failed to join group. The invite code may be invalid.");
      
      toast({
        title: "Failed to join group",
        description: error.message || "Please check the invite link and try again",
        variant: "destructive"
      });
    }
  });

  // When component mounts, automatically try to join with the code
  useEffect(() => {
    if (code && status === "idle") {
      setStatus("loading");
      joinMutation.mutate(code);
    }
  }, [code]);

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
          <h1 className="text-xl font-bold">Join Group</h1>
        </div>
        
        <Card className="mx-auto max-w-md border-2 border-primary/50">
          <CardHeader>
            <CardTitle className="flex items-center">
              <UserPlus className="h-5 w-5 mr-2 text-primary" />
              {status === "success" ? "Group Joined" : "Joining Group..."}
            </CardTitle>
            <CardDescription>
              {status === "loading" && "Processing your invitation..."}
              {status === "success" && "You've successfully joined the group!"}
              {status === "error" && "There was a problem with your invitation."}
            </CardDescription>
          </CardHeader>
          
          <CardContent className="flex justify-center pb-6">
            {status === "loading" && (
              <div className="text-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                <p className="mt-4 text-muted-foreground">Processing your invitation...</p>
              </div>
            )}
            
            {status === "success" && (
              <div className="text-center">
                <div className="h-16 w-16 rounded-full bg-primary/20 mx-auto flex items-center justify-center">
                  <Check className="h-8 w-8 text-primary" />
                </div>
                <p className="mt-4">You are now a member of this group!</p>
              </div>
            )}
            
            {status === "error" && (
              <div className="text-center">
                <div className="h-16 w-16 rounded-full bg-destructive/20 mx-auto flex items-center justify-center">
                  <AlertTriangle className="h-8 w-8 text-destructive" />
                </div>
                <p className="mt-4 text-destructive">{error}</p>
              </div>
            )}
          </CardContent>
          
          <CardFooter>
            {status === "success" ? (
              <Button 
                className="w-full"
                onClick={() => setLocation(`/group/${groupId}`)}
              >
                View Group
              </Button>
            ) : status === "error" ? (
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setLocation("/")}
              >
                Return to Home
              </Button>
            ) : (
              <Button 
                disabled
                className="w-full"
              >
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Joining...
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </PageLayout>
  );
}