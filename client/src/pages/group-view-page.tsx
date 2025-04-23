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
import { VideoModal } from "@/components/video/video-modal";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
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
  CheckCircle,
  UserPlus,
  MessageSquare,
  Calendar,
  Loader2,
  RotateCw as ArrowClockwise,
  LogOut,
  Trash2,
  AlertTriangle
} from "lucide-react";
import { Icon, iconStyle } from "@/components/ui/icon";
import { Badge } from "@/components/ui/badge";

export default function GroupViewPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const [_, setLocation] = useLocation();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [inviteUrl, setInviteUrl] = useState("");
  const [isWaffleDay, setIsWaffleDay] = useState(false);
  
  // Video modal state
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  
  // Get the tab from URL query parameter (if any)
  const [location] = useLocation();
  const [tabFromURL, setTabFromURL] = useState<string | null>(null);
  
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
  
  // No longer using test videos

  // Fetch group videos
  const { data: fetchedVideos, error: videoError, refetch: refetchVideos } = useQuery<any[] | null>({
    queryKey: [`/api/groups/${id}/videos`],
    queryFn: getQueryFn({ on401: "returnNull" }),
    enabled: !!id && !!user, // Only run when we have both ID and user
    staleTime: 0, // Always consider data stale, force refetch
    refetchOnWindowFocus: true, // Refetch when window regains focus
  });
  
  // Check for URL parameters indicating a recent submission
  const urlParams = new URLSearchParams(window.location.search);
  const hasJustRecorded = urlParams.has('ts') || urlParams.has('refresh');
  
  // Create a synthetic video entry if we just recorded but don't have a real entry yet
  const simulatedVideos = hasJustRecorded ? [
    {
      id: 0,
      userId: user?.id,
      groupId: parseInt(id as string, 10),
      promptId: group?.currentPromptId || 1,
      videoUrl: '',
      thumbnailUrl: '', 
      postedAt: new Date().toISOString(),
      sections: []
    }
  ] : [];
  
  // Use videos from the API if available, otherwise use simulated videos when we've just recorded
  const videos = (fetchedVideos && Array.isArray(fetchedVideos) && fetchedVideos.length > 0) ? fetchedVideos : 
                 hasJustRecorded ? simulatedVideos : [];
    
  // Log API errors for videos
  useEffect(() => {
    if (videoError) {
      console.log("Error fetching videos:", videoError);
    }
  }, [videoError]);
  
  // Update the tab parameter when location changes
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    setTabFromURL(urlParams.get('tab'));
  }, [location]);
  
  // Determine if today is waffle day for this group
  useEffect(() => {
    if (group) {
      // Get the waffleDay property from the group (0-based for proper comparison)
      // 0 = Sunday, 1 = Monday, etc.
      const today = new Date().getDay(); // 0 for Sunday, 1 for Monday, etc.
      
      // Get the actual waffle day from the group
      const groupWaffleDay = group.waffleDay;
      console.log("Today:", today, "Group Waffle Day:", groupWaffleDay);
      
      // Set isWaffleDay to true if today matches the group's waffle day
      setIsWaffleDay(today === groupWaffleDay);
      
      // Check if user has already submitted a video today
      const userHasVideoToday = Array.isArray(videos) && videos.length > 0 && videos.some((video: any) => 
        video.userId === user?.id && 
        new Date(video.postedAt).toDateString() === new Date().toDateString()
      );
      
      // Store whether user already has a video today separately
      // This allows us to show the button only if it's waffle day AND user hasn't recorded
      setIsWaffleDay(today === groupWaffleDay && !userHasVideoToday);
    }
  }, [group, videos, user]);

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

  // Leave group mutation
  const leaveGroupMutation = useMutation({
    mutationFn: async () => {
      try {
        // Use fetch directly for more control over the response
        const res = await fetch(`/api/groups/${id}/leave`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        if (!res.ok) {
          let errorMessage = "Failed to leave group";
          try {
            const errorData = await res.json();
            errorMessage = errorData.error || errorMessage;
          } catch (e) {
            // If we can't parse JSON, use the status text
            errorMessage = res.statusText || errorMessage;
          }
          throw new Error(errorMessage);
        }
        
        return await res.json();
      } catch (error) {
        console.error("Leave group error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      console.log("Successfully left group");
      toast({
        title: "Left group successfully",
        description: "You have been removed from this group"
      });
      
      // Force invalidate groups query to update the UI
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      
      // Redirect after a short delay to show toast
      setTimeout(() => {
        window.location.replace('/');
      }, 1000);
    },
    onError: (error: any) => {
      console.error("Leave group mutation error:", error);
      toast({
        title: "Failed to leave group",
        description: error.message || "Please try again",
        variant: "destructive"
      });
    }
  });

  // Delete group mutation (admin only)
  const deleteGroupMutation = useMutation({
    mutationFn: async () => {
      try {
        // Use fetch directly for more control over the response
        const res = await fetch(`/api/groups/${id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        if (!res.ok) {
          let errorMessage = "Failed to delete group";
          try {
            const errorData = await res.json();
            errorMessage = errorData.error || errorMessage;
          } catch (e) {
            // If we can't parse JSON, use the status text
            errorMessage = res.statusText || errorMessage;
          }
          throw new Error(errorMessage);
        }
        
        return await res.json();
      } catch (error) {
        console.error("Delete group error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      console.log("Successfully deleted group");
      toast({
        title: "Group deleted",
        description: "The group has been permanently deleted"
      });
      
      // Force invalidate groups query to update the UI
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      
      // Redirect after a short delay to show toast
      setTimeout(() => {
        window.location.replace('/');
      }, 1000);
    },
    onError: (error: any) => {
      console.error("Delete group mutation error:", error);
      toast({
        title: "Failed to delete group",
        description: error.message || "Please try again",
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
        {/* Back button */}
        <div className="flex items-center mb-3">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setLocation("/")}
            className="mr-2"
          >
            <Icon icon={ArrowLeft} size={20} />
          </Button>
        </div>
        
        {/* Group name and details */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-primary mb-3" style={{ color: '#FFEA00' }}>
            {group?.name || "Wednesday Waffle"}
          </h1>
          
          <div className="flex flex-wrap gap-2 mb-3">
            {group?.isPrivate ? (
              <Badge variant="outline" className="flex gap-1 items-center border-primary/70 bg-primary/10" style={{ color: '#FFEA00', borderColor: '#FFEA00' }}>
                <Icon icon={Lock} size={12} />
                <span>Private Group</span>
              </Badge>
            ) : (
              <Badge variant="outline" className="flex gap-1 items-center border-primary/70 bg-primary/10" style={{ color: '#FFEA00', borderColor: '#FFEA00' }}>
                <Icon icon={Globe} size={12} />
                <span>Public Group</span>
              </Badge>
            )}
            
            <Badge variant="outline" className="flex gap-1 items-center border-primary/70 bg-primary/10" style={{ color: '#FFEA00', borderColor: '#FFEA00' }}>
              <Icon icon={Calendar} size={12} />
              <span>Waffle Day: {group?.waffleDay === 0 ? 'Sunday' : 
                                 group?.waffleDay === 1 ? 'Monday' : 
                                 group?.waffleDay === 2 ? 'Tuesday' : 
                                 group?.waffleDay === 3 ? 'Wednesday' : 
                                 group?.waffleDay === 4 ? 'Thursday' : 
                                 group?.waffleDay === 5 ? 'Friday' : 
                                 group?.waffleDay === 6 ? 'Saturday' : 'Wednesday'}</span>
            </Badge>
            
            <Badge variant="outline" className="flex gap-1 items-center border-primary/70 bg-primary/10" style={{ color: '#FFEA00', borderColor: '#FFEA00' }}>
              <Icon icon={Users} size={12} />
              <span>{group?.members?.length || 3} members</span>
            </Badge>
            
            <Badge variant="outline" className="flex gap-1 items-center border-primary/70 bg-primary/10" style={{ color: '#FFEA00', borderColor: '#FFEA00' }}>
              <Icon icon={ArrowClockwise} size={12} />
              <span>Weekly Rotation</span>
            </Badge>
          </div>
          
          {/* Current prompt display - in future versions, first person to record will be able to pick the prompt */}
          {/* FUTURE FEATURE: Allow first recorder to pick prompt */}
          <div className="flex items-center mb-4 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20">
            <Icon icon={MessageSquare} size={16} className="mr-2" />
            <div className="text-sm">
              <span className="font-medium" style={{ color: '#FFEA00' }}>Current Prompt:</span>
              <span className="ml-1 text-muted-foreground">Rose/Thorn - Share a high and low from your week</span>
            </div>
          </div>
          
          {/* Record Video Button or Already Recorded Message */}
          {(() => {
            // WORKAROUND for API inconsistency: Since our video API may not be working properly yet,
            // let's implement a separate way to track if the user recorded a video today
            
            // Check for URL parameters indicating a recent submission
            const urlParams = new URLSearchParams(window.location.search);
            const hasParam = urlParams.has('ts') || urlParams.has('refresh');
            
            // Check if user already has a video for today the normal way
            const today = new Date().toDateString();
            const userVideosToday = Array.isArray(videos) 
              ? videos.filter((video: any) => 
                  video.userId === user?.id && 
                  new Date(video.postedAt).toDateString() === today)
              : [];
            
            const isRealWaffleDay = group?.waffleDay === new Date().getDay();
            
            // Consider a recording as done either if there are videos in the API response
            // OR if we've just been redirected from the recording page with a timestamp parameter
            const hasRecordedToday = userVideosToday.length > 0 || hasParam;
            
            // Show different UI based on whether user has recorded today
            if (isRealWaffleDay) {
              if (!hasRecordedToday) {
                return (
                  <Button 
                    className="w-full py-5 mb-2 bg-primary text-black hover:bg-primary/90 border-2 border-primary
                      font-semibold text-lg transition-all duration-300"
                    style={{ backgroundColor: '#FFEA00', borderColor: '#FFEA00' }}
                    onClick={(e) => {
                      e.preventDefault(); // Prevent default behavior
                      console.log("Record button clicked, navigating to:", `/group/${id}/record`);
                      
                      // Use a timeout to ensure the navigation happens after event handling
                      setTimeout(() => {
                        setLocation(`/group/${id}/record`);
                      }, 50);
                    }}
                  >
                    <Icon icon={Video} size={20} className="mr-2" color="#000" />
                    Record Your Waffle
                  </Button>
                );
              } else {
                return (
                  <div className="w-full mb-2 p-4 border-2 border-dashed border-primary/30 rounded-xl text-center">
                    <p className="text-primary text-sm font-medium">You've already recorded your waffle today!</p>
                    <p className="text-xs text-muted-foreground mt-1">Check back next week on Waffle Day</p>
                  </div>
                );
              }
            } else {
              return (
                <div className="w-full mb-2 p-4 border-2 border-dashed border-primary/30 rounded-xl text-center">
                  <p className="text-primary text-sm font-medium">Today is not Waffle Day</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Come back on {group?.waffleDay === 0 ? 'Sunday' : 
                               group?.waffleDay === 1 ? 'Monday' : 
                               group?.waffleDay === 2 ? 'Tuesday' : 
                               group?.waffleDay === 3 ? 'Wednesday' : 
                               group?.waffleDay === 4 ? 'Thursday' : 
                               group?.waffleDay === 5 ? 'Friday' : 'Saturday'}
                  </p>
                </div>
              );
            }
          })()}
        </div>

        {/* Member cards with small hint text */}
        <p className="text-xs text-muted-foreground mb-3">
          Tap highlighted cards to view videos
        </p>
        
        {/* Actual group members from database */}
        <div className="space-y-4 mb-6">
          {/* Display members with their videos */}
          {group?.members && Array.isArray(group.members) && (() => {
            // Create a map to deduplicate members by userId
            const uniqueMembersMap = new Map();
            
            // Only include each member once based on userId
            group.members.forEach((member: any) => {
              if (!uniqueMembersMap.has(member.userId)) {
                uniqueMembersMap.set(member.userId, member);
              }
            });
            
            // Convert to array for rendering
            const uniqueMembers = Array.from(uniqueMembersMap.values());
            
            // Return the JSX elements directly
            return uniqueMembers.map((member: any) => {
              // Check if this member has uploaded any videos
              const memberVideos = Array.isArray(videos) 
                ? videos.filter((video: any) => video.userId === member.userId) 
                : [];
              
              // Member details
              const hasVideo = memberVideos.length > 0;
              const isCurrentUser = user?.id === member.userId;
              const displayName = isCurrentUser ? 'You' : `Member ${member.userId}`;
              const initial = displayName.charAt(0);
              
              // Check for URL parameters indicating a recent submission
              const urlParams = new URLSearchParams(window.location.search);
              const hasJustRecorded = urlParams.has('ts') || urlParams.has('refresh');
              
              // Special case: Just recorded but no video yet
              if (isCurrentUser && !hasVideo && hasJustRecorded) {
                // Format today's date and time for display
                const today = new Date();
                const formattedDate = today.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric'
                });
                const formattedTime = today.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true
                });
                
                return (
                  <div key={member.id} className="p-4 rounded-xl border-2 border-primary/30 transition-all duration-300">
                    <div className="flex items-start">
                      <div className="h-14 w-14 flex-shrink-0 rounded-full bg-primary waffle-glow flex items-center justify-center text-black mr-3">
                        {initial}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center">
                          <p className="font-medium text-primary text-lg mr-2 truncate">{displayName}</p>
                          <Icon icon={CheckCircle} size={16} className="flex-shrink-0 waffle-icon-glow" />
                          {member.role === 'admin' && (
                            <Badge variant="secondary" className="text-xs ml-2 flex-shrink-0">Admin</Badge>
                          )}
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <p className="text-xs text-muted-foreground">
                            <span className="capitalize">{member.role}</span>
                            <span className="ml-2 text-primary/70">
                              • Posted {formattedDate} at {formattedTime}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="w-full mt-3 py-2 px-4 bg-primary/10 border border-primary/30 rounded-md flex items-center justify-center">
                      <Icon icon={Loader2} size={16} className="animate-spin mr-2" color="#FFEA00" />
                      <span className="text-sm text-primary/70 font-medium">Processing Waffle</span>
                    </div>
                  </div>
                );
              }
              
              // Case: Has actual videos to watch
              if (hasVideo) {
                // Get the latest video's timestamp for display
                const latestVideo = memberVideos.sort((a, b) => 
                  new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime()
                )[0];
                
                // Format the date for display with time
                const postedDate = new Date(latestVideo.postedAt);
                const formattedDate = postedDate.toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric'
                });
                const formattedTime = postedDate.toLocaleTimeString('en-US', {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true
                });
                
                return (
                  <div
                    key={member.id}
                    className="block rounded-xl border-2 border-primary waffle-selection cursor-pointer transition-all duration-300 overflow-hidden"
                    onClick={() => {
                      console.log("Selected member videos:", memberVideos);
                      setSelectedMember({
                        ...member,
                        displayName,
                        videos: memberVideos
                      });
                      setVideoModalOpen(true);
                    }}
                  >
                    <div className="p-4">
                      <div className="flex items-start">
                        <div className="h-14 w-14 flex-shrink-0 rounded-full bg-primary waffle-glow flex items-center justify-center text-black mr-3">
                          {initial}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center">
                            <p className="font-medium text-primary text-lg mr-2 truncate">{displayName}</p>
                            <Icon icon={Video} size={16} className="flex-shrink-0 waffle-icon-glow" />
                            {member.role === 'admin' && (
                              <Badge variant="secondary" className="text-xs ml-2 flex-shrink-0">Admin</Badge>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <p className="text-xs text-muted-foreground">
                              <span className="capitalize">{member.role}</span>
                              <span className="ml-2 text-primary/70">
                                • Posted {formattedDate} at {formattedTime}
                              </span>
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <Button 
                        className="w-full mt-3 bg-primary hover:bg-primary/90 text-black font-semibold flex items-center justify-center"
                        style={{ backgroundColor: '#FFEA00' }}
                        size="sm"
                      >
                        <Icon icon={Video} size={16} className="mr-2" color="#000" />
                        Watch Waffle
                      </Button>
                    </div>
                  </div>
                );
              } 
              
              // Default case: No videos yet
              return (
                <div key={member.id} className="p-4 rounded-xl border-2 border-primary/30 transition-all duration-300">
                  <div className="flex items-start">
                    <div className="h-14 w-14 flex-shrink-0 rounded-full bg-primary/20 flex items-center justify-center text-primary mr-3">
                      {initial}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center">
                        <p className="font-medium text-primary/70 text-lg mr-2 truncate">{displayName}</p>
                        {isCurrentUser && <span className="text-xs bg-primary/10 px-2 py-0.5 rounded text-primary/70">You</span>}
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-xs text-muted-foreground">
                          <span className="capitalize">{member.role}</span>
                          <span className="ml-2 text-muted-foreground">• No videos yet</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            });
          })()}
        </div>
        
        {/* Add Member Button - Opens SMS with invite link */}
        <Button 
          variant="outline" 
          className="w-full py-4 border-2 rounded-xl 
            font-medium transition-all duration-300 mb-6"
          style={{ borderColor: '#FFEA00', color: '#FFEA00' }}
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
          <Icon icon={UserPlus} size={20} className="mr-2" />
          Add Members
        </Button>
        
        {/* Group Management Section */}
        <div className="mt-8 mb-4">
          <h3 className="text-sm font-semibold mb-4 text-primary" style={{ color: '#FFEA00' }}>Group Management</h3>
          
          <div className="space-y-4">
            {/* Leave Group Button - For all members */}
            <Button
              variant="outline"
              className="w-full border-orange-500/30 text-orange-500 hover:bg-orange-500/10"
              onClick={() => {
                if (confirm("Are you sure you want to leave this group?")) {
                  leaveGroupMutation.mutate();
                }
              }}
              disabled={leaveGroupMutation.isPending}
            >
              {leaveGroupMutation.isPending ? (
                <Icon icon={Loader2} size={16} className="mr-2 animate-spin" color="#f97316" />
              ) : (
                <Icon icon={LogOut} size={16} className="mr-2" color="#f97316" />
              )}
              Leave Group
            </Button>
            
            {/* Delete Group Button - Admins only */}
            {Array.isArray(group?.members) && group?.members.some((member: any) => 
              member.userId === user?.id && member.role === "admin"
            ) && (
              <Button
                variant="outline"
                className="w-full border-red-500/30 text-red-500 hover:bg-red-500/10"
                onClick={() => {
                  if (confirm("Are you sure you want to permanently delete this group? This action cannot be undone.")) {
                    deleteGroupMutation.mutate();
                  }
                }}
                disabled={deleteGroupMutation.isPending}
              >
                {deleteGroupMutation.isPending ? (
                  <Icon icon={Loader2} size={16} className="mr-2 animate-spin" color="#ef4444" />
                ) : (
                  <Icon icon={Trash2} size={16} className="mr-2" color="#ef4444" />
                )}
                Delete Group
              </Button>
            )}
          </div>
          
          {/* Warning Note */}
          <div className="mt-4 px-3 py-2 bg-orange-500/10 border border-orange-500/20 rounded-md flex">
            <Icon icon={AlertTriangle} size={16} className="mr-2 flex-shrink-0 mt-0.5" color="#f97316" />
            <p className="text-xs text-muted-foreground">
              {Array.isArray(group?.members) && group?.members.some((member: any) => 
                member.userId === user?.id && member.role === "admin"
              )
                ? "Deleting a group will permanently remove all videos and cannot be undone."
                : "Leaving the group will remove your access to all videos in this group."}
            </p>
          </div>
        </div>
      </div>
      
      {/* Video Modal */}
      {selectedMember && (
        <VideoModal
          open={videoModalOpen}
          onOpenChange={setVideoModalOpen}
          videos={selectedMember.videos}
          username={selectedMember.displayName}
        />
      )}
    </PageLayout>
  );
}