import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { 
  ArrowLeft, 
  Users, 
  Settings, 
  Video, 
  Share2, 
  Lock, 
  Globe, 
  Copy, 
  Check,
  UserPlus
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function GroupViewPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const [_, setLocation] = useLocation();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [inviteUrl, setInviteUrl] = useState("");

  // Fetch group details
  const { data: group, isLoading } = useQuery({
    queryKey: ['/api/groups', id],
    queryFn: async () => {
      const res = await fetch(`/api/groups/${id}`);
      if (!res.ok) throw new Error("Failed to fetch group");
      return res.json();
    }
  });

  // Prepare invite link
  useEffect(() => {
    if (group?.inviteCode) {
      const baseUrl = window.location.origin;
      setInviteUrl(`${baseUrl}/join/${group.inviteCode}`);
    }
  }, [group]);

  // Copy invite link to clipboard
  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteUrl)
      .then(() => {
        setCopied(true);
        toast({
          title: "Copied to clipboard",
          description: "Share this link to invite friends"
        });
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {
        toast({
          title: "Failed to copy",
          description: "Please try again",
          variant: "destructive"
        });
      });
  };

  // Toggle privacy setting mutation
  const togglePrivacyMutation = useMutation({
    mutationFn: async (isPrivate: boolean) => {
      const res = await apiRequest("PATCH", `/api/groups/${id}/privacy`, { isPrivate });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups', id] });
      toast({
        title: "Privacy settings updated",
        description: group?.isPrivate 
          ? "Group is now public and discoverable" 
          : "Group is now private"
      });
    },
    onError: () => {
      toast({
        title: "Failed to update privacy",
        description: "Please try again",
        variant: "destructive"
      });
    }
  });

  // Loading state
  if (isLoading) {
    return (
      <PageLayout>
        <div className="p-4 flex flex-col gap-4">
          <div className="h-8 w-40 bg-muted rounded-md animate-pulse"></div>
          <div className="h-32 bg-muted rounded-lg animate-pulse"></div>
          <div className="h-10 w-full bg-muted rounded-md animate-pulse"></div>
        </div>
      </PageLayout>
    );
  }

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
          <h1 className="text-xl font-bold">{group?.name}</h1>
          
          {group?.isPrivate ? (
            <Badge variant="outline" className="ml-2 flex gap-1 items-center border-primary/70 bg-primary/10 text-primary">
              <Lock className="h-3 w-3" />
              <span>Private</span>
            </Badge>
          ) : (
            <Badge variant="outline" className="ml-2 flex gap-1 items-center border-primary/70 bg-primary/10 text-primary">
              <Globe className="h-3 w-3" />
              <span>Public</span>
            </Badge>
          )}
        </div>

        {/* Add the Invite Friends Card with prominent placement */}
        <Card className="mb-6 border-2 border-primary waffle-neon-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center">
              <UserPlus className="h-5 w-5 mr-2 text-primary" />
              Invite Friends
            </CardTitle>
            <CardDescription>
              Share this link to invite friends to your group
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Input 
                value={inviteUrl} 
                readOnly 
                className="bg-muted/50 font-mono text-sm"
              />
              <Button 
                variant="outline" 
                size="icon" 
                className="flex-shrink-0 border-primary/50 hover:border-primary"
                onClick={copyInviteLink}
              >
                {copied ? (
                  <Check className="h-4 w-4 text-primary" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="members" className="w-full">
          <TabsList className="w-full grid grid-cols-3 mb-4">
            <TabsTrigger value="members" className="flex gap-1 items-center justify-center">
              <Users className="h-4 w-4" />
              <span>Members</span>
            </TabsTrigger>
            <TabsTrigger value="videos" className="flex gap-1 items-center justify-center">
              <Video className="h-4 w-4" />
              <span>Videos</span>
            </TabsTrigger>
            {group?.isAdmin && (
              <TabsTrigger value="settings" className="flex gap-1 items-center justify-center">
                <Settings className="h-4 w-4" />
                <span>Admin</span>
              </TabsTrigger>
            )}
          </TabsList>
          
          <TabsContent value="members" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Group Members</CardTitle>
                <CardDescription>
                  {group?.members?.length || 0} member{group?.members?.length !== 1 ? 's' : ''}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {group?.members && group.members.length > 0 ? (
                  <div className="space-y-3">
                    {group.members.map((member: any) => (
                      <div key={member.userId} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                            {member.username?.charAt(0).toUpperCase() || '?'}
                          </div>
                          <div>
                            <p className="font-medium">{member.username || 'Unknown User'}</p>
                            <p className="text-xs text-muted-foreground capitalize">{member.role}</p>
                          </div>
                        </div>
                        
                        {member.role === 'admin' && (
                          <Badge variant="secondary" className="text-xs">Admin</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">No members yet.</p>
                )}
              </CardContent>
              <CardFooter>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full">
                      <Share2 className="h-4 w-4 mr-2" />
                      Invite More Friends
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Invite to {group?.name}</DialogTitle>
                      <DialogDescription>
                        Share this link with friends to invite them to join your group
                      </DialogDescription>
                    </DialogHeader>
                    
                    <div className="flex items-center gap-2 mt-2">
                      <Input 
                        value={inviteUrl} 
                        readOnly 
                        className="bg-muted/50 font-mono text-sm"
                      />
                      <Button 
                        variant="outline" 
                        size="icon" 
                        className="flex-shrink-0"
                        onClick={copyInviteLink}
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-primary" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    
                    <DialogFooter className="mt-4">
                      <Button onClick={copyInviteLink} className="w-full">
                        {copied ? "Copied!" : "Copy Invite Link"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="videos" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Weekly Videos</CardTitle>
                <CardDescription>
                  Videos shared by group members
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">No videos yet.</p>
              </CardContent>
              <CardFooter>
                <Button className="w-full">
                  Record Your Waffle
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
          
          {group?.isAdmin && (
            <TabsContent value="settings" className="mt-0">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Group Settings</CardTitle>
                  <CardDescription>
                    Manage your group settings
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label htmlFor="privacy" className="text-base">Group Privacy</Label>
                        <p className="text-sm text-muted-foreground">
                          {group?.isPrivate 
                            ? "Only visible to members and through invite links" 
                            : "Visible to everyone in discovery"}
                        </p>
                      </div>
                      <Switch 
                        id="privacy" 
                        checked={!group?.isPrivate}
                        onCheckedChange={(checked) => togglePrivacyMutation.mutate(!checked)} 
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </PageLayout>
  );
}