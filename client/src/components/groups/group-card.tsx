import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VideoUpload } from "@/components/video/video-upload";
import { VideoPlayer, SimpleVideoPlayer } from "@/components/video/video-player";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Group, Video, Prompt, User } from "@shared/schema";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Users, Calendar, Settings, ExternalLink, Copy, Check, Lock, Globe } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useEffect, useState } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

// Get the day name from number (0 = Sunday, 1 = Monday, etc.)
const getDayName = (dayNum: number): string => {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[dayNum] || "Unknown";
};

type GroupWithMembership = Group & { 
  isMember: boolean;
  currentPrompt?: Prompt | null;
  isAdmin?: boolean;
  members?: Array<GroupMember & { username?: string }>;
};

type GroupMember = {
  userId: number;
  groupId: number;
  role: string;
  joinedAt: Date | null;
};

// Skeleton loading state
export function GroupCardSkeleton() {
  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-9 w-24" />
        </div>
      </CardHeader>
      <CardContent className="pb-3">
        <div className="space-y-4">
          <Skeleton className="h-10 w-full md:w-48" />
          <div className="space-y-3">
            <Skeleton className="w-full h-48 rounded-md" />
            <div className="flex justify-between">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function GroupCard({ group }: { group: GroupWithMembership }) {
  const { toast } = useToast();
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [promptsDialogOpen, setPromptsDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  
  // Fetch group details including members and current prompt
  const { data: groupDetails, isLoading: isLoadingDetails } = useQuery<GroupWithMembership>({
    queryKey: [`/api/groups/${group.id}`],
    enabled: group.isMember && showDetailsDialog
  });
  
  // Fetch videos for this group
  const { data: videos, isLoading: isLoadingVideos } = useQuery<Video[]>({
    queryKey: [`/api/videos/group/${group.id}`],
    enabled: group.isMember,
  });
  
  // Fetch prompts for selection
  const { data: prompts } = useQuery<Prompt[]>({
    queryKey: [`/api/groups/${group.id}/prompts`],
    enabled: promptsDialogOpen && group.isAdmin,
  });
  
  // Join group mutation
  const joinMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/groups/${group.id}/join`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ title: "Successfully joined group" });
    },
    onError: () => {
      toast({ 
        title: "Failed to join group", 
        variant: "destructive" 
      });
    }
  });
  
  // Update group prompt mutation
  const updatePromptMutation = useMutation({
    mutationFn: async (promptId: number) => {
      return await apiRequest("PATCH", `/api/groups/${group.id}/prompt`, { promptId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/groups/${group.id}`] });
      toast({ title: "Weekly prompt updated" });
      setPromptsDialogOpen(false);
    },
    onError: () => {
      toast({ 
        title: "Failed to update prompt", 
        variant: "destructive" 
      });
    }
  });
  
  // Update group privacy mutation
  const updatePrivacyMutation = useMutation({
    mutationFn: async (isPrivate: boolean) => {
      return await apiRequest("PATCH", `/api/groups/${group.id}/privacy`, { isPrivate });
    },
    onSuccess: (response, isPrivate) => {
      queryClient.invalidateQueries({ queryKey: [`/api/groups/${group.id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ title: `Group is now ${isPrivate ? 'private' : 'public'}` });
    },
    onError: () => {
      toast({ 
        title: "Failed to update privacy setting", 
        variant: "destructive" 
      });
    }
  });
  
  // Join by invite code
  const joinByInviteMutation = useMutation({
    mutationFn: async (inviteCode: string) => {
      return await apiRequest("POST", `/api/groups/join`, { inviteCode });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ title: "Successfully joined group" });
    },
    onError: () => {
      toast({ 
        title: "Invalid invite code", 
        variant: "destructive" 
      });
    }
  });
  
  // Copy invite URL to clipboard
  const copyInviteCode = () => {
    if (group.inviteCode) {
      const baseUrl = window.location.origin;
      const inviteUrl = `${baseUrl}/join/${group.inviteCode}`;
      
      navigator.clipboard.writeText(inviteUrl);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2000);
      toast({ 
        title: "Invite link copied",
        description: "Share this link to invite friends" 
      });
    }
  };

  return (
    <Card className="w-full waffle-card shadow-md">
      <CardHeader className="pb-2 pt-3 px-3">
        <div className="flex flex-col gap-2">
          {/* Group header with name, badge and buttons */}
          <div className="flex justify-between items-start">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base sm:text-lg">{group.name}</CardTitle>
              {group.isPrivate && (
                <Badge variant="secondary" className="text-xs flex items-center gap-1 bg-primary/20 text-primary border border-primary/50 shadow-[0_0_5px_rgba(255,215,0,0.2)]">
                  <Lock className="h-3 w-3" /> Private
                </Badge>
              )}
            </div>
            
            {!group.isMember ? (
              <Button 
                variant="default" 
                size="sm"
                className="h-7 px-2 text-xs waffle-button"
                onClick={() => joinMutation.mutate()}
                disabled={joinMutation.isPending}
              >
                <UserPlus className="h-3.5 w-3.5 mr-1" />
                {joinMutation.isPending ? "Joining..." : "Join"}
              </Button>
            ) : (
              <div className="flex gap-1">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => setShowDetailsDialog(true)}
                >
                  <Users className="h-3.5 w-3.5" />
                </Button>
                
                {group.isAdmin && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setPromptsDialogOpen(true)}
                  >
                    <Settings className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            )}
          </div>
          
          {/* Group description */}
          <CardDescription className="text-xs line-clamp-2">
            {group.description || `A group for sharing weekly updates`}
          </CardDescription>
          
          {/* Group metadata */}
          <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-muted-foreground">
            <div className="flex items-center">
              <Calendar className="h-3 w-3 mr-1" />
              <span>Waffle: <strong>{getDayName(group.waffleDay)}</strong></span>
            </div>
            
            {group.currentPrompt && (
              <Badge variant="outline" className="text-xs h-5 px-1.5">
                {group.currentPrompt.name}
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-3 pt-1">
        <div className="space-y-3">
          {group.isMember && (
            <VideoUpload groupId={group.id} promptId={group.currentPrompt?.id} />
          )}

          {isLoadingVideos ? (
            <div className="space-y-3">
              <Skeleton className="w-full h-32 rounded-md" />
              <Skeleton className="w-full h-32 rounded-md" />
            </div>
          ) : videos && videos.length > 0 ? (
            <div className="space-y-4">
              {videos.map((video) => (
                <div key={video.id} className="space-y-1 rounded-md overflow-hidden">
                  <VideoPlayer 
                    video={{
                      ...video,
                      prompt: null, // We'd fetch the actual prompt in a real app
                      username: "User" // In a real app, fetch the username
                    }} 
                  />
                </div>
              ))}
            </div>
          ) : group.isMember ? (
            <div className="text-center py-6 text-muted-foreground border border-dashed rounded-md">
              <p className="text-sm">No videos shared yet</p>
              <p className="text-xs mt-1">Be the first to share your weekly waffle!</p>
            </div>
          ) : null}
        </div>
      </CardContent>
      
      {/* Group Details Dialog */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md mx-auto">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-base">{group.name}</DialogTitle>
            <DialogDescription className="text-xs">
              Group details and members
            </DialogDescription>
          </DialogHeader>
          
          <Tabs defaultValue="members">
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="members" className="text-xs">Members</TabsTrigger>
              <TabsTrigger value="invite" className="text-xs">Invite</TabsTrigger>
              <TabsTrigger value="info" className="text-xs">Info</TabsTrigger>
            </TabsList>
            
            <TabsContent value="members" className="space-y-3 pt-3">
              {isLoadingDetails ? (
                Array(3).fill(0).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 py-2">
                    <Skeleton className="h-8 w-8 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-5 w-16 ml-auto" />
                  </div>
                ))
              ) : groupDetails?.members && groupDetails.members.length > 0 ? (
                groupDetails.members.map((member) => (
                  <div key={member.userId} className="flex items-center gap-3 py-2 border-b last:border-0">
                    <div className="h-8 w-8 bg-primary/20 rounded-full flex items-center justify-center text-primary font-medium shadow-[0_0_5px_rgba(255,215,0,0.3)]">
                      {member.username?.[0] || 'U'}
                    </div>
                    <div className="font-medium">{member.username || `User ${member.userId}`}</div>
                    <Badge variant={member.role === 'admin' ? 'default' : 'outline'} className="ml-auto">
                      {member.role}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <p>No members found</p>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="invite" className="pt-3">
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Share this invite link with friends to let them join this group:
                </p>
                
                <div className="flex gap-2">
                  <Input 
                    value={group.inviteCode ? `${window.location.origin}/join/•••••••` : "No invite link available"} 
                    readOnly 
                    className="text-sm text-ellipsis" 
                  />
                  <Button size="sm" onClick={copyInviteCode} disabled={!group.inviteCode}>
                    {copiedInvite ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                
                <p className="text-xs text-muted-foreground">
                  Anyone with this link can join your group
                </p>
              </div>
            </TabsContent>
            
            <TabsContent value="info" className="pt-3">
              <div className="space-y-3">
                <div>
                  <h4 className="text-sm font-medium">Group Description</h4>
                  <p className="text-sm text-muted-foreground">
                    {group.description || "No description provided"}
                  </p>
                </div>

                <div>
                  <h4 className="text-sm font-medium">Group Privacy</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={group.isPrivate ? "secondary" : "outline"} className="flex items-center gap-1">
                      {group.isPrivate ? <><Lock className="h-3 w-3" /> Private</> : <><Globe className="h-3 w-3" /> Public</>}
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      {group.isPrivate 
                        ? "Only accessible via invite code" 
                        : "Visible to everyone in Explore"}
                    </p>
                  </div>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium">Waffle Day</h4>
                  <p className="text-sm text-muted-foreground">
                    {getDayName(group.waffleDay)}
                  </p>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium">Current Prompt</h4>
                  <p className="text-sm text-muted-foreground">
                    {groupDetails?.currentPrompt?.name || "No prompt set"}
                  </p>
                  {groupDetails?.currentPrompt?.sections && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {groupDetails.currentPrompt.sections.map(section => (
                        <Badge key={section} variant="outline" className="text-xs">
                          {section}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                
                <div>
                  <h4 className="text-sm font-medium">Created</h4>
                  <p className="text-sm text-muted-foreground">
                    {group.createdAt ? format(new Date(group.createdAt), 'MMMM d, yyyy') : 'Unknown'}
                  </p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
      
      {/* Group Settings Dialog for Admins */}
      <Dialog open={promptsDialogOpen} onOpenChange={setPromptsDialogOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md mx-auto">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-base">Group Settings</DialogTitle>
            <DialogDescription className="text-xs">
              Manage your group settings
            </DialogDescription>
          </DialogHeader>
          
          <Tabs defaultValue="prompt">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="prompt" className="text-xs">Weekly Prompt</TabsTrigger>
              <TabsTrigger value="settings" className="text-xs">Settings</TabsTrigger>
            </TabsList>
            
            <TabsContent value="prompt" className="pt-3">
              <div className="space-y-4">
                <h3 className="text-sm font-medium">Choose a weekly prompt:</h3>
                
                {prompts ? (
                  prompts.length > 0 ? (
                    <div className="grid gap-3">
                      {prompts.map(prompt => (
                        <Card 
                          key={prompt.id}
                          className={`cursor-pointer transition-all duration-300 ${
                            prompt.id === group.currentPromptId 
                              ? 'waffle-neon-border bg-background' 
                              : 'hover:border-primary/50 hover:shadow-[0_0_8px_rgba(255,215,0,0.2)]'
                          }`}
                          onClick={() => updatePromptMutation.mutate(prompt.id)}
                        >
                          <CardHeader className="py-3">
                            <CardTitle className="text-base">{prompt.name}</CardTitle>
                          </CardHeader>
                          <CardFooter className="pt-0 pb-3">
                            <div className="flex flex-wrap gap-1">
                              {prompt.sections.map(section => (
                                <Badge key={section} variant="outline" className="text-xs">
                                  {section}
                                </Badge>
                              ))}
                            </div>
                          </CardFooter>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center py-4 text-muted-foreground">
                      No prompts available
                    </p>
                  )
                ) : (
                  <div className="space-y-3">
                    <Skeleton className="w-full h-24" />
                    <Skeleton className="w-full h-24" />
                    <Skeleton className="w-full h-24" />
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="settings" className="pt-3">
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-medium">Group Privacy</h3>
                      <p className="text-xs text-muted-foreground">
                        {group.isPrivate 
                          ? "Private groups can only be joined with an invite code" 
                          : "Public groups can be discovered in Explore"}
                      </p>
                    </div>
                    <Switch 
                      checked={!!group.isPrivate}
                      onCheckedChange={(checked) => updatePrivacyMutation.mutate(checked)}
                      disabled={updatePrivacyMutation.isPending}
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={group.isPrivate ? "secondary" : "outline"} className="flex items-center gap-1">
                      {group.isPrivate ? <><Lock className="h-3 w-3" /> Private</> : <><Globe className="h-3 w-3" /> Public</>}
                    </Badge>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setPromptsDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}