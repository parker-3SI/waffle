import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VideoUpload } from "@/components/video/video-upload";
import { VideoPlayer } from "@/components/video/video-player";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Group, Video, Prompt } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Users, Calendar, Settings, Copy, Check, Lock } from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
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
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [_, setLocation] = useLocation();
  
  // Fetch videos for this group
  const { data: videos, isLoading: isLoadingVideos } = useQuery<Video[]>({
    queryKey: [`/api/videos/group/${group.id}`],
    enabled: group.isMember,
  });
  
  // Join group mutation
  const joinMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/groups/${group.id}/join`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ title: "Successfully joined group" });
      // Navigate to the group page after joining, go directly to videos tab
      setLocation(`/group/${group.id}?tab=videos`);
    },
    onError: () => {
      toast({ 
        title: "Failed to join group", 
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
              <CardTitle className="text-base sm:text-lg" style={{ color: '#FFEA00' }}>{group.name}</CardTitle>
              {group.isPrivate && (
                <Badge variant="secondary" className="text-xs flex items-center gap-1 bg-primary/20 border border-primary/50" style={{ color: '#FFEA00' }}>
                  <Lock className="h-3 w-3" style={{ color: '#FFEA00' }} /> Private
                </Badge>
              )}
            </div>
            
            {!group.isMember ? (
              <Button 
                variant="default" 
                size="sm"
                className="h-7 px-2 text-xs waffle-button"
                style={{ backgroundColor: '#FFEA00', color: '#000000' }}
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
                  className="h-7 px-2 text-xs border-primary/50 bg-primary/10"
                  style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
                  onClick={() => setLocation(`/group/${group.id}?tab=videos`)}
                >
                  <Users className="h-3.5 w-3.5" style={{ color: '#FFEA00' }} />
                </Button>
                
                {group.isAdmin && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="h-7 px-2 text-xs border-primary/50 bg-primary/10"
                    style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
                    onClick={() => setLocation(`/group/${group.id}?tab=settings`)}
                  >
                    <Settings className="h-3.5 w-3.5" style={{ color: '#FFEA00' }} />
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
              <Calendar className="h-3 w-3 mr-1" style={{ color: '#FFEA00' }} />
              <span>Waffle: <strong style={{ color: '#FFEA00' }}>{getDayName(group.waffleDay)}</strong></span>
            </div>
            
            {group.currentPrompt && (
              <Badge 
                variant="outline" 
                className="text-xs h-5 px-1.5 border-primary/50 bg-primary/10"
                style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
              >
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
    </Card>
  );
}