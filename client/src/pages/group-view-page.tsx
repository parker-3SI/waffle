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
// Removed dialog imports to favor direct page flow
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
  UserPlus,
  MessageSquare
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function GroupViewPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const [_, setLocation] = useLocation();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [inviteUrl, setInviteUrl] = useState("");
  
  // Get the tab from URL query parameter (if any)
  const [location] = useLocation();
  const [tabFromURL, setTabFromURL] = useState<string | null>(null);
  
  // Update the tab parameter when location changes
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    setTabFromURL(urlParams.get('tab'));
  }, [location]);

  // Fetch group details
  const { data: group, isLoading } = useQuery({
    queryKey: ['/api/groups', id],
    queryFn: async () => {
      console.log("Fetching group with ID:", id);
      const res = await fetch(`/api/groups/${id}`);
      if (!res.ok) {
        console.error("Failed to fetch group:", await res.text());
        throw new Error("Failed to fetch group");
      }
      const data = await res.json();
      console.log("Group data:", data);
      return data;
    },
    enabled: !!id // Only run the query if we have an ID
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

        {/* Add Member Button - Opens SMS with invite link */}
        <Button 
          variant="outline" 
          className="mb-6 w-full py-4 border-2 border-primary rounded-xl text-primary 
            text-lg font-medium transition-all duration-300 waffle-selection"
          onClick={() => {
            // This would open the SMS app in a real mobile implementation
            // For web, we'll simulate it with a toast and copy to clipboard
            navigator.clipboard.writeText(inviteUrl);
            toast({
              title: "Invite link copied",
              description: "Now you can paste it in a text message to add members"
            });
            // In a real mobile app, we would use something like:
            // window.open(`sms:?body=${encodeURIComponent('Join my waffle group: ' + inviteUrl)}`, '_system');
          }}
        >
          <UserPlus className="h-5 w-5 mr-2 text-primary waffle-icon-glow" />
          Add Members
        </Button>

        <Tabs defaultValue={tabFromURL || "members"} className="w-full">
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
                    {group.members.map((member: any) => {
                      // Get the initial from the role (first letter)
                      const initial = member.role?.charAt(0).toUpperCase() || '?';
                      
                      // Mock submission status for demo purposes
                      const hasSubmitted = member.userId % 2 === 0; // Just for demo
                      
                      // This would come from your API in a real implementation
                      const mockUsername = `User ${member.userId}`;
                      
                      return (
                        <div 
                          key={member.userId || member.id} 
                          className={`flex items-center justify-between p-3 rounded-xl border-2 
                            ${hasSubmitted ? 'border-primary waffle-selection cursor-pointer' : 'border-primary/30'}
                            transition-all duration-300`}
                          onClick={() => {
                            if (hasSubmitted) {
                              // Would navigate to video player in a real implementation
                              toast({
                                title: `Playing ${mockUsername}'s video`,
                                description: "This would play the member's video in a real implementation"
                              });
                              // Example navigation that would be used:
                              // setLocation(`/group/${id}/videos/${member.userId}`)
                            }
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`h-10 w-10 rounded-full flex items-center justify-center
                              ${hasSubmitted ? 'bg-primary waffle-glow text-black' : 'bg-primary/20 text-primary'}`}>
                              {initial}
                            </div>
                            <div>
                              <p className={`font-medium flex items-center gap-1
                                ${hasSubmitted ? 'text-primary' : 'text-primary/70'}`}>
                                {mockUsername}
                                {hasSubmitted && <Video className="h-3 w-3 ml-1 text-primary waffle-icon-glow" />}
                              </p>
                              <p className="text-xs text-muted-foreground flex items-center">
                                <span className="capitalize">{member.role}</span>
                                {hasSubmitted ? (
                                  <span className="ml-2 text-primary text-xs">• Video submitted</span>
                                ) : (
                                  <span className="ml-2 text-muted-foreground text-xs">• No video yet</span>
                                )}
                              </p>
                            </div>
                          </div>
                          
                          {member.role === 'admin' && (
                            <Badge variant="secondary" className="text-xs ml-2">Admin</Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">No members yet.</p>
                )}
              </CardContent>
              <CardFooter>
                <div className="flex flex-col gap-2 w-full">
                  <div className="flex items-center gap-2">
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
                  <Button onClick={copyInviteLink} className="w-full">
                    <Share2 className="h-4 w-4 mr-2" />
                    {copied ? "Copied!" : "Copy Invite Link"}
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="videos" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Weekly Videos</CardTitle>
                <CardDescription>
                  Videos shared by group members this week
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* We'll create mock video data for demo purposes */}
                {group?.members?.some((member: any) => member.userId % 2 === 0) ? (
                  <div className="space-y-4">
                    {group.members
                      .filter((member: any) => member.userId % 2 === 0) // Only show members with videos
                      .map((member: any) => {
                        // Get the initial from the role (first letter)
                        const initial = member.role?.charAt(0).toUpperCase() || '?';
                        // This would come from your API in a real implementation
                        const mockUsername = `User ${member.userId}`;
                        
                        return (
                          <div key={member.userId || member.id} className="border-2 border-primary rounded-xl p-3 waffle-selection cursor-pointer"
                            onClick={() => {
                              toast({
                                title: `Playing ${mockUsername}'s video`,
                                description: "This would play the member's video in a real implementation"
                              });
                            }}
                          >
                            <div className="flex items-center gap-2 mb-2">
                              <div className="h-8 w-8 rounded-full bg-primary waffle-glow flex items-center justify-center text-black">
                                {initial}
                              </div>
                              <div className="flex-1">
                                <p className="font-medium text-primary">{mockUsername}</p>
                                <p className="text-xs text-muted-foreground">Posted yesterday</p>
                              </div>
                              <Video className="h-5 w-5 text-primary" />
                            </div>
                            
                            {/* Video thumbnail placeholder */}
                            <div className="relative rounded-lg bg-black/50 aspect-video flex items-center justify-center overflow-hidden border border-primary/40">
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                                  <Video className="h-6 w-6 text-primary waffle-icon-glow" />
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <div className="mb-2">
                      <Video className="h-12 w-12 mx-auto text-primary/40" />
                    </div>
                    <p className="text-muted-foreground">No videos yet this week</p>
                    <p className="text-xs text-muted-foreground mt-1">Videos will appear here when members record them</p>
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button className="w-full py-3">
                  <Video className="h-5 w-5 mr-2" />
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