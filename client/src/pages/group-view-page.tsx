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
import { getInitials } from "@/components/video/utils";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient, getQueryFn } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import AddMembersModal from "@/components/groups/add-members-modal";
import type { Group, GroupMember, Prompt, Video as VideoType } from "@shared/schema";

// Type for the group data returned from the API
interface GroupResponse extends Group {
  currentPrompt?: Prompt;
  members?: GroupMember[];
  isAdmin?: boolean;
}
import { 
  ArrowLeft, 
  Users, 
  Settings, 
  Video as VideoIcon, 
  Share2, 
  Lock, 
  Globe, 
  Copy, 
  Check,
  CheckCircle,
  UserPlus,
  User,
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
  const [isAddMembersModalOpen, setIsAddMembersModalOpen] = useState(false);
  const [isWaffleDay, setIsWaffleDay] = useState(false);
  
  // Video modal state
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  
  // Get the tab from URL query parameter (if any)
  const [location] = useLocation();
  const [tabFromURL, setTabFromURL] = useState<string | null>(null);
  
  // Fetch group details - added retry and staleTime for better reliability
  const { data: group, isLoading } = useQuery<GroupResponse>({
    queryKey: [`/api/groups/${id}`],
    queryFn: getQueryFn({ on401: "throw" }),
    enabled: !!id && !!user, // Only run the query if we have an ID and user
    retry: 3,              // Retry 3 times if the request fails
    staleTime: 10000,      // Consider data fresh for 10 seconds
    refetchOnMount: true   // Always refetch when component mounts
  });
  
  // Parse all the URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const hasJustRecorded = urlParams.has('ts') || urlParams.has('refresh');
  const recordedGroupId = urlParams.get('groupId');
  const isCorrectGroup = recordedGroupId ? parseInt(recordedGroupId) === parseInt(id || '0') : false;
  const tabParam = urlParams.get('tab');
  
  // Fetch group videos with adjusted parameters based on recording status - improved with retry
  const { data: fetchedVideos, error: videoError, refetch: refetchVideos } = useQuery<any[] | null>({
    queryKey: [`/api/groups/${id}/videos`, hasJustRecorded && isCorrectGroup ? 'recorded' : 'normal'],
    queryFn: getQueryFn({ on401: "returnNull" }),
    enabled: !!id && !!user, // Only run when we have both ID and user
    staleTime: 0, // Always consider data stale, force refetch
    refetchOnWindowFocus: true, // Refetch when window regains focus
    retry: 3, // Retry up to 3 times if the request fails
    retryDelay: 1000, // Wait 1 second between retries
    refetchOnMount: true // Always refetch data when component mounts
  });
  
  // Check if user has recorded video today using localStorage first
  const checkRecordingInLocalStorage = (groupId: number): boolean => {
    try {
      const recordedGroups = JSON.parse(localStorage.getItem('recordedGroups') || '{}');
      const todayDate = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
      
      // If we have a record for this group and it's from today, user has recorded
      if (recordedGroups[groupId] && recordedGroups[groupId].date === todayDate) {
        console.log(`Found local storage record that user recorded for group ${groupId} today`);
        return true;
      }
    } catch (e) {
      console.error("Error checking localStorage for recording status:", e);
    }
    return false;
  };

  // First check localStorage for recording status
  const hasVideoInLocalStorage = checkRecordingInLocalStorage(parseInt(id as string, 10));
  
  // Then check API data as fallback
  // No longer limiting to today's date - show all videos regardless of date
  const userHasRealVideoToday = hasVideoInLocalStorage || 
                             (Array.isArray(fetchedVideos) && 
                             fetchedVideos.length > 0 && 
                             fetchedVideos.some((video: any) => 
                               video.userId === user?.id && 
                               video.groupId === parseInt(id as string, 10)
                               // Removed date check to match home page logic
                             ));
  
  // Create a synthetic processing video entry if:
  // 1. URL indicates we just recorded AND it's for this group
  // 2. AND we don't already have a real video entry for today
  // This simulates the "processing" state while waiting for backend to catch up
  const simulatedVideos = (hasJustRecorded && isCorrectGroup && !userHasRealVideoToday) ? [
    {
      id: 0,
      userId: user?.id,
      groupId: parseInt(id as string, 10),
      promptId: group?.currentPromptId || 1,
      videoUrl: '',
      thumbnailUrl: '', 
      processing: true, // Mark as processing to show special state in UI
      postedAt: new Date().toISOString(),
      sections: []
    }
  ] : [];
  
  console.log("Has real video today:", userHasRealVideoToday);
  console.log("Has just recorded:", hasJustRecorded && isCorrectGroup);
  console.log("Using simulated video:", !userHasRealVideoToday && hasJustRecorded && isCorrectGroup);
  
  // Use both real and simulated videos, but don't duplicate
  // Priority order: 
  // 1. Real API videos if they exist
  // 2. Simulated videos if we just recorded and don't have real ones yet
  // 3. Empty array if neither applies
  const videos = (fetchedVideos && Array.isArray(fetchedVideos) && fetchedVideos.length > 0) ? fetchedVideos : 
                 (hasJustRecorded && isCorrectGroup && !userHasRealVideoToday) ? simulatedVideos : [];
    
  // Log API errors for videos
  useEffect(() => {
    if (videoError) {
      console.log("Error fetching videos:", videoError);
    }
  }, [videoError]);
  
  // Debug logging for group data
  useEffect(() => {
    if (group) {
      console.log("Group data loaded:", {
        id: group.id,
        name: group.name,
        members: group.members?.length || 0,
        isAdmin: group.isAdmin,
        waffleDay: group.waffleDay
      });
      
      if (group.members) {
        console.log("Group members:", group.members);
      }
    }
  }, [group]);
  
  // Update the tab parameter when location changes
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    setTabFromURL(urlParams.get('tab'));
  }, [location]);
  
  // Track both if today is waffle day and if user has already recorded
  const [hasUserRecordedToday, setHasUserRecordedToday] = useState(false);
  
  // Determine if today is waffle day for this group and if user has recorded
  useEffect(() => {
    if (group && user) {
      // For demo purposes, we always want to show the waffle day interface
      // In a real production environment, we would use the actual day
      // 0 = Sunday, 1 = Monday, etc.
      const today = 4; // Force today to be Thursday (4) for demo purposes
      
      // Get the actual waffle day from the group
      const groupWaffleDay = group.waffleDay;
      console.log("Today (forced to Thursday):", today, "Group Waffle Day:", groupWaffleDay);
      
      // For demo purposes, always allow recording/viewing
      // In production this would be: today === groupWaffleDay
      setIsWaffleDay(true);
      
      // First check localStorage for recording status
      const hasRecordedInLocalStorage = checkRecordingInLocalStorage(group.id);
      if (hasRecordedInLocalStorage) {
        console.log(`Group ${group.id}: localStorage indicates user has recorded today`);
        setHasUserRecordedToday(true);
        return;
      }
      
      // Then check URL parameters as fallback
      const urlParams = new URLSearchParams(window.location.search);
      const hasUrlParamForRecording = urlParams.has('ts') || urlParams.has('refresh');
      const recordedGroupIdParam = urlParams.get('groupId');
      
      // If URL indicates we just recorded for this specific group, mark as recorded
      if (hasUrlParamForRecording && recordedGroupIdParam && parseInt(recordedGroupIdParam) === group.id) {
        console.log(`Group ${group.id}: URL params indicate user just recorded a video`);
        
        // Save this state to localStorage for persistence
        try {
          const recordedGroups = JSON.parse(localStorage.getItem('recordedGroups') || '{}');
          recordedGroups[group.id] = {
            timestamp: Date.now(),
            date: new Date().toISOString().split('T')[0] // YYYY-MM-DD format
          };
          localStorage.setItem('recordedGroups', JSON.stringify(recordedGroups));
          console.log(`Saved recording status for group ${group.id} to localStorage`);
        } catch (e) {
          console.error("Error saving recording status to localStorage:", e);
        }
        
        setHasUserRecordedToday(true);
        return;
      }
      
      // Lastly, check if user has ANY videos for this group (not just from today)
      // For consistency with home page, we show all videos regardless of date
      const userHasVideoToday = Array.isArray(videos) && videos.length > 0 && videos.some((video: any) => 
        video.userId === user.id && 
        video.groupId === group.id
        // Removed date check to match home page logic
      );
      
      console.log(`Group ${group.id}: User has recorded video today according to API? ${userHasVideoToday}`);
      
      // Update recording status separately from waffle day status
      setHasUserRecordedToday(userHasVideoToday);
    }
  }, [group, videos, user]);

  // Prepare invite link
  useEffect(() => {
    if (group?.inviteCode) {
      const baseUrl = window.location.origin;
      setInviteUrl(`${baseUrl}/join/${group.inviteCode}`);
    }
  }, [group]);

  // Copy invite link to clipboard - no toast/popup confirmation per user requirement
  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteUrl)
      .then(() => {
        setCopied(true);
        // Visual feedback with state change only, no popup
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {
        console.error("Failed to copy link to clipboard");
      });
  };

  // Toggle privacy setting mutation
  const togglePrivacyMutation = useMutation({
    mutationFn: async (isPrivate: boolean) => {
      const res = await apiRequest("PATCH", `/api/groups/${id}/privacy`, { isPrivate });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/groups/${id}`] });
      // No toast notification per user request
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
        const res = await apiRequest("DELETE", `/api/groups/${id}/leave`);
        return await res.json();
      } catch (error) {
        console.error("Leave group error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      console.log("Successfully left group");
      
      // Force invalidate groups query to update the UI
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      
      // Redirect immediately without toast
      window.location.replace('/');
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
        const res = await apiRequest("DELETE", `/api/groups/${id}`);
        return await res.json();
      } catch (error) {
        console.error("Delete group error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      console.log("Successfully deleted group");
      
      // Force invalidate groups query to update the UI
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      
      // Redirect immediately without toast
      window.location.replace('/');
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
        {/* Group name and details */}
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-primary mb-3" style={{ color: '#FFEA00' }}>
            {group?.name || "Wednesday Waffle"} <span className="text-sm opacity-70">(ID: {group?.id})</span>
          </h1>
          
          <div className="flex flex-wrap gap-2 mb-3 justify-center">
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
              <span>{group?.waffleDay === 0 ? 'Sunday' : 
                     group?.waffleDay === 1 ? 'Monday' : 
                     group?.waffleDay === 2 ? 'Tuesday' : 
                     group?.waffleDay === 3 ? 'Wednesday' : 
                     group?.waffleDay === 4 ? 'Thursday' : 
                     group?.waffleDay === 5 ? 'Friday' : 
                     group?.waffleDay === 6 ? 'Saturday' : 'Wednesday'}</span>
            </Badge>
            
            <Badge variant="outline" className="flex gap-1 items-center border-primary/70 bg-primary/10" style={{ color: '#FFEA00', borderColor: '#FFEA00' }}>
              <Icon icon={Users} size={12} />
              <span>{group?.members?.length || 0} {group?.members?.length === 1 ? 'Member' : 'Members'}</span>
            </Badge>
          </div>
          
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {group?.description || "Share and view weekly Waffles with your group members every Wednesday."}
          </p>
        </div>

        {/* Invitation Link - always show regardless of whether it's waffle day */}
        <Card className="mb-6 border-primary/20 bg-primary/5 waffle-card">
          <CardContent className="p-4">
            <div className="mb-3">
              <h3 className="text-lg font-medium mb-1" style={{ color: '#FFEA00' }}>Invite Friends</h3>
              <p className="text-xs text-muted-foreground">
                Share this link to invite others to join your Waffle group
              </p>
            </div>
            
            <div className="flex gap-2">
              <Input 
                value={inviteUrl}
                readOnly
                className="bg-primary/10 border-primary/30 text-primary flex-1 text-sm"
              />
              <Button 
                variant="ghost" 
                className={`px-3 ${copied ? 'bg-primary/10 text-primary' : 'bg-transparent'}`}
                style={{ color: copied ? '#FFEA00' : undefined }}
                onClick={copyInviteLink}
              >
                {copied ? <Check size={18} /> : <Copy size={18} />}
              </Button>
            </div>
          </CardContent>
        </Card>
        
        {/* Different UI states based on waffle day and recording status */}
        <div className="mb-6">
          {(() => {
            // Determine if today is actually waffle day (in demo, it always is)
            const isRealWaffleDay = isWaffleDay;
            
            // Show different UI based on whether user has recorded today and if it's waffle day
            if (isRealWaffleDay) {
              if (!hasUserRecordedToday) {
                // If it's waffle day and user hasn't recorded yet, show record button
                return (
                  <Button 
                    className="w-full py-5 mb-2 bg-primary text-black hover:bg-primary/90 border-2 border-primary
                      font-semibold text-lg transition-all duration-300"
                    style={{ backgroundColor: '#FFEA00', borderColor: '#FFEA00' }}
                    onClick={(e) => {
                      e.preventDefault(); // Prevent default behavior
                      
                      // Use a timeout to ensure the navigation happens after event handling
                      setTimeout(() => {
                        setLocation(`/group/${id}/record`);
                      }, 50);
                    }}
                  >
                    <VideoIcon size={20} className="mr-2" style={{ color: '#000000' }} />
                    Record Your Waffle
                  </Button>
                );
              } else {
                // If it's waffle day but user already recorded, show completed message with checkmark
                // and add story view button
                return (
                  <div className="w-full mb-2 p-4 border-2 border-primary/30 rounded-xl text-center bg-primary/5">
                    <div className="flex justify-center mb-1">
                      <Check size={20} className="text-primary" style={{ color: '#FFEA00' }} />
                    </div>
                    <p className="text-primary text-sm font-medium">You've recorded your waffle for today!</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-2">Your waffle is available to view until the end of today</p>
                    
                    <div className="mt-3 flex justify-center gap-2">
                      <Button 
                        className="py-2 px-4 bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30
                          font-medium text-sm rounded-full transition-all duration-300"
                        style={{ color: '#FFEA00' }}
                        onClick={() => {
                          // Open the video modal (old way)
                          setSelectedMember({ username: user?.username || 'You' });
                          setVideoModalOpen(true);
                        }}
                      >
                        <VideoIcon size={16} className="mr-2" />
                        View in Modal
                      </Button>
                      
                      <Button 
                        className="py-2 px-4 bg-primary text-black hover:bg-primary/90 border border-primary
                          font-medium text-sm rounded-full transition-all duration-300"
                        style={{ backgroundColor: '#FFEA00', borderColor: '#FFEA00', color: 'black' }}
                        onClick={() => {
                          // Navigate to story view (new way)
                          setLocation(`/groups/${id}/waffles`);
                        }}
                      >
                        <VideoIcon size={16} className="mr-2" />
                        View in Story Mode
                      </Button>
                    </div>
                  </div>
                );
              }
            } else {
              // If it's not waffle day, show that information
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
              // Check if this member has uploaded any videos for this specific group
              // Include ALL videos including those that are processing
              const memberVideos = Array.isArray(videos) 
                ? videos.filter((video: any) => 
                    video.userId === member.userId && 
                    video.groupId === parseInt(id as string, 10))
                : [];
              
              // Debug videos for this member
              console.log(`Member ${member.userId} videos:`, memberVideos.length > 0 ? 
                memberVideos.map(v => ({ id: v.id, userId: v.userId, hasUrl: !!v.videoUrl })) :
                'No videos');
              
              // Member details
              const hasVideo = memberVideos.length > 0;
              const isCurrentUser = user?.id === member.userId;
              
              // Get the member username from the enhanced member data
              const username = member.username || `User ${member.userId}`;
                 
              const displayName = isCurrentUser ? 'You' : username;
              
              // Use our getInitials utility function to get proper initials
              const initials = getInitials(username);
              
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
                      <div className="h-14 w-14 flex-shrink-0 rounded-full bg-primary waffle-glow flex items-center justify-center text-black mr-3 text-xl font-bold">
                        {getInitials(displayName)}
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
                      <img 
                        src="/waffle-logo.png" 
                        alt="Waffle Logo" 
                        className="h-6 w-6 mr-2 animate-[spin_5s_linear_infinite]" 
                        style={{ filter: "invert(1) brightness(1.7)" }}
                      />
                      <span className="text-sm text-primary/70 font-medium">Making Waffle</span>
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
                        <div className="h-14 w-14 flex-shrink-0 rounded-full bg-primary waffle-glow flex items-center justify-center text-black mr-3 text-xl font-bold">
                          {getInitials(displayName)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center">
                            <p className="font-medium text-primary text-lg mr-2 truncate">{displayName}</p>
                            <Icon icon={VideoIcon} size={16} className="flex-shrink-0 waffle-icon-glow" />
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
                      
                      <div className="flex gap-2 mt-3">
                        <Button 
                          className="flex-1 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 text-sm flex items-center justify-center"
                          style={{ color: '#FFEA00' }}
                          size="sm"
                          disabled={memberVideos.some(v => v.processing === true)}
                          onClick={(e) => {
                            // Stop event propagation to prevent the parent card's onClick from firing
                            e.stopPropagation();
                            
                            // Navigate to story view with this member's index
                            const memberIndex = uniqueMembers.findIndex((m: any) => m.userId === member.userId);
                            setLocation(`/groups/${id}/waffles/${memberIndex}`);
                          }}
                        >
                          Story Mode
                        </Button>
                        
                        <Button 
                          className="flex-1 bg-primary hover:bg-primary/90 text-black font-semibold flex items-center justify-center"
                          style={{ backgroundColor: '#FFEA00' }}
                          size="sm"
                          disabled={memberVideos.some(v => v.processing === true)}
                          onClick={(e) => {
                            // Stop event propagation to prevent the parent card's onClick from firing
                            e.stopPropagation();
                            
                            // Pre-fetch the videos for this member before opening the modal
                            const preloadVideos = async () => {
                              try {
                                // Log videos being preloaded
                                console.log("Preloading videos before opening modal:", memberVideos);
                                
                                // Create hidden video elements to preload videos more effectively
                                const preloadContainer = document.createElement('div');
                                preloadContainer.style.position = 'absolute';
                                preloadContainer.style.width = '1px';
                                preloadContainer.style.height = '1px';
                                preloadContainer.style.overflow = 'hidden';
                                preloadContainer.style.opacity = '0';
                                preloadContainer.style.pointerEvents = 'none';
                                preloadContainer.className = 'waffle-video-preloader';
                                document.body.appendChild(preloadContainer);
                                
                                // No visual indication of preloading, will show in modal instead
                                
                                // Create array to track load status
                                const videoLoadPromises: Promise<any>[] = [];
                                
                                // Add a promise for each video
                                memberVideos.forEach((video, index) => {
                                  if (video.videoUrl && !video.processing) {
                                    console.log(`Prefetching video ${index+1}/${memberVideos.length}: ${video.videoUrl}`);
                                    
                                    // Create multiple promises for different load methods
                                    // Method 1: Fetch API
                                    const fetchPromise = fetch(video.videoUrl, { method: 'GET' })
                                      .then(response => response.blob())
                                      .then(blob => {
                                        console.log(`Fetch-loaded video ${video.videoUrl}, size: ${blob.size} bytes`);
                                        return { success: true, method: 'fetch', url: video.videoUrl };
                                      })
                                      .catch(err => {
                                        console.warn(`Error fetch-loading video: ${video.videoUrl}`, err);
                                        return { success: false, method: 'fetch', url: video.videoUrl };
                                      });
                                    
                                    // Method 2: Hidden video element
                                    const videoPromise = new Promise((resolve) => {
                                      const videoEl = document.createElement('video');
                                      videoEl.muted = true;
                                      videoEl.preload = 'auto';
                                      videoEl.playsInline = true;
                                      videoEl.style.width = '1px';
                                      videoEl.style.height = '1px';
                                      videoEl.src = video.videoUrl;
                                      
                                      // Listen for when video has loaded enough data
                                      videoEl.oncanplay = () => {
                                        console.log(`Video element preloaded: ${video.videoUrl}`);
                                        setTimeout(() => {
                                          try {
                                            videoEl.remove();
                                          } catch (e) {
                                            // Ignore errors
                                          }
                                          resolve({ success: true, method: 'video', url: video.videoUrl });
                                        }, 100);
                                      };
                                      
                                      // Handle errors
                                      videoEl.onerror = () => {
                                        console.warn(`Error preloading video element: ${video.videoUrl}`);
                                        try {
                                          videoEl.remove();
                                        } catch (e) {
                                          // Ignore errors
                                        }
                                        resolve({ success: false, method: 'video', url: video.videoUrl });
                                      };
                                      
                                      // Add timeout
                                      setTimeout(() => {
                                        if (videoEl.parentNode) {
                                          try {
                                            videoEl.remove();
                                          } catch (e) {
                                            // Ignore errors
                                          }
                                          resolve({ success: false, method: 'video-timeout', url: video.videoUrl });
                                        }
                                      }, 5000);
                                      
                                      // Add to container and attempt to play
                                      preloadContainer.appendChild(videoEl);
                                      videoEl.play().catch(() => {}); // Ignore play errors
                                    });
                                    
                                    // Add both load methods to our promise array
                                    videoLoadPromises.push(fetchPromise);
                                    videoLoadPromises.push(videoPromise);
                                  }
                                });
                                
                                // Wait for at least some videos to be ready, but don't block too long
                                const timeoutPromise = new Promise(resolve => {
                                  setTimeout(() => resolve({ timedOut: true }), 1500);
                                });
                                
                                // Race between loading videos and timeout
                                await Promise.race([
                                  Promise.allSettled(videoLoadPromises),
                                  timeoutPromise
                                ]);
                                
                                // Clean up preloader container
                                try {
                                  if (preloadContainer && preloadContainer.parentNode) {
                                    preloadContainer.parentNode.removeChild(preloadContainer);
                                  }
                                } catch (e) {
                                  console.warn("Error cleaning up preloader:", e);
                                }
                                
                              } catch (err) {
                                console.error("Error during video prefetching:", err);
                              }
                              
                              // Now open the modal after prefetching
                              console.log("Selected member videos:", memberVideos);
                              setSelectedMember({
                                ...member,
                                displayName,
                                videos: memberVideos
                              });
                              setVideoModalOpen(true);
                            };
                            
                            // Execute the preloading
                            preloadVideos();
                          }}
                        >
                          <Icon icon={VideoIcon} size={16} className="mr-2" color="#000" />
                          {memberVideos.some(v => v.processing === true) 
                            ? "Processing..." 
                            : "Watch Waffle"}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              } 
              
              // Default case: No videos yet
              return (
                <div key={member.id} className="p-4 rounded-xl border-2 border-primary/30 transition-all duration-300">
                  <div className="flex items-start">
                    <div className="h-14 w-14 flex-shrink-0 rounded-full bg-primary/20 flex items-center justify-center text-primary mr-3 text-xl font-bold">
                      {getInitials(displayName)}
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
        
        {/* Add Member Button - Opens add members modal */}
        <div className="max-w-md mx-auto">
          <Button 
            variant="outline" 
            className="w-full py-4 border-2 rounded-xl 
              font-medium transition-all duration-300 mb-6"
            style={{ borderColor: '#FFEA00', color: '#FFEA00' }}
            onClick={() => setIsAddMembersModalOpen(true)}
          >
            <Icon icon={UserPlus} size={20} className="mr-2" />
            Add Members
          </Button>
        </div>
        
        {/* Add Members Modal */}
        {group && (
          <AddMembersModal
            groupId={group.id}
            isOpen={isAddMembersModalOpen}
            onOpenChange={setIsAddMembersModalOpen}
          />
        )}
        
        {/* Settings section */}
        <Card className="border-primary/20 bg-primary/5 mb-6 waffle-card">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-lg" style={{ color: '#FFEA00' }}>Group Settings</CardTitle>
            <CardDescription>Manage privacy, members, and more</CardDescription>
          </CardHeader>
          <CardContent className="p-4 pt-0 space-y-4">
            {/* Privacy setting - Only for admins */}
            {group?.isAdmin && (
              <div className="flex items-center justify-between">
                <div>
                  <Label 
                    htmlFor="privacy-toggle" 
                    className="font-medium text-primary"
                    style={{ color: '#FFEA00' }}
                  >
                    Private Group
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    {group?.isPrivate 
                      ? "Only people with the invite link can join" 
                      : "Anyone with the invite link can join"}
                  </p>
                </div>
                <Switch 
                  id="privacy-toggle" 
                  checked={group?.isPrivate}
                  onCheckedChange={(checked) => {
                    togglePrivacyMutation.mutate(checked);
                  }}
                  className="data-[state=checked]:bg-primary"
                  style={{ '--switch-checked-bg': '#FFEA00' } as any}
                />
              </div>
            )}
            
            {/* Prompt settings - Only for admins */}
            {group?.isAdmin && (
              <div className="flex items-center justify-between">
                <div>
                  <Label 
                    className="font-medium text-primary" 
                    style={{ color: '#FFEA00' }}
                  >
                    Weekly Prompt
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    {group?.currentPrompt?.name || "Default (Rose & Thorn)"}
                  </p>
                </div>
                <Button variant="outline" size="sm" className="border-primary/30 text-primary" disabled>
                  Change
                </Button>
              </div>
            )}
            
            {/* Leave/Delete Group */}
            <div className="pt-2">
              {group?.isAdmin ? (
                <Button 
                  variant="outline" 
                  className="w-full text-destructive border-destructive/20 hover:bg-destructive/10 transition-all"
                  onClick={() => {
                    if (window.confirm("Are you sure you want to delete this group? This cannot be undone.")) {
                      deleteGroupMutation.mutate();
                    }
                  }}
                >
                  <Icon icon={Trash2} size={16} className="mr-2" />
                  Delete Group
                </Button>
              ) : (
                <Button 
                  variant="outline" 
                  className="w-full text-destructive border-destructive/20 hover:bg-destructive/10 transition-all"
                  onClick={() => {
                    if (window.confirm("Are you sure you want to leave this group?")) {
                      leaveGroupMutation.mutate();
                    }
                  }}
                >
                  <Icon icon={LogOut} size={16} className="mr-2" />
                  Leave Group
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
        
        {/* Video Modal for watching videos */}
        <VideoModal
          isOpen={videoModalOpen}
          onOpenChange={setVideoModalOpen}
          selectedMember={selectedMember}
          currentPrompt={group?.currentPrompt}
        />
      </div>
    </PageLayout>
  );
}