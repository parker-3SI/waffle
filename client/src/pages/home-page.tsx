import { useAuth } from "@/hooks/use-auth";
import { useSettings } from "@/hooks/use-settings";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageLayout } from "@/components/layout/page-layout";
import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Group } from "@shared/schema";
import { GroupCard, GroupCardSkeleton } from "@/components/groups/group-card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { 
  Form, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormControl, 
  FormMessage,
  FormDescription
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  PlusCircle,
  Users, 
  LogOut, 
  Plus, 
  Loader2, 
  Settings, 
  Calendar, 
  MessageSquare, 
  UserCheck, 
  Video,
  Lock,
  Camera,
  RefreshCcw,
  Crown,
  Check
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";


type GroupWithMembership = Group & { 
  isMember: boolean;
  // Add fields for our sample data compatibility
  hasPosted?: boolean;
  hasWatched?: boolean;
  postsCount?: number;
  totalMembers?: number;
  promptName?: string;
  currentPrompt?: {
    id: number;
    name: string;
    sections: string[];
    createdAt: string;
  };
  members?: Array<{
    id: number;
    groupId: number;
    userId: number;
    role: string;
    joinedAt: string;
  }>;
};

// User preference type for hand dominance
type HandPreference = 'right' | 'left';

export default function HomePage() {
  const { user } = useAuth();
  const [_, setLocation] = useLocation();
  const { handPreference } = useSettings();
  const { toast } = useToast();
  
  // Fetch all groups
  const { data: allGroups, isLoading: isLoadingGroups, error } = useQuery<GroupWithMembership[]>({
    queryKey: ['/api/groups'],
  });
  
  // Filter and sort groups
  const myGroups = allGroups?.filter(group => group.isMember) || [];
  
  // Check for URL parameters that indicate a recent recording
  const [location] = useLocation();
  const urlParams = new URLSearchParams(window.location.search);
  const hasJustRecorded = urlParams.has('ts') || urlParams.has('refresh');
  const justRecordedGroupId = urlParams.get('groupId');

  // Fetch all videos for all groups in a single query to avoid dynamic hooks
  const { data: allVideos } = useQuery<any[]>({
    queryKey: ['/api/videos'],
    staleTime: 0, // Consider data stale immediately, forcing a refetch
    refetchOnWindowFocus: true, // Refetch when window regains focus
    enabled: !!user && myGroups.length > 0,
  });
  
  // Fetch all prompts to have prompt names available
  const { data: allPrompts } = useQuery<any[]>({
    queryKey: ['/api/prompts'],
    staleTime: 5 * 60 * 1000, // 5 minutes - prompts don't change often
  });
  
  // Determine if the user has already recorded a video today for each group
  const getHasPostedForGroup = (groupId: number) => {
    if (!allVideos || !Array.isArray(allVideos)) {
      console.log(`No videos available for group ${groupId} check`);
      return false;
    }
    
    // Check if any video is from today, belongs to this group, and belongs to the current user
    const today = new Date().toDateString();
    
    // Check URL parameters to see if there's a timestamp or refresh indicator
    // This helps track videos that are still processing but have been recorded
    const urlParams = new URLSearchParams(window.location.search);
    const hasJustRecorded = urlParams.has('ts') || urlParams.has('refresh');
    const recordedGroupId = urlParams.get('groupId');
    
    // If URL indicates we just recorded for this specific group, show it as recorded
    if (hasJustRecorded && recordedGroupId && parseInt(recordedGroupId) === groupId) {
      console.log(`Just recorded for group ${groupId} according to URL params`);
      return true;
    }
    
    // Otherwise check for actual videos in the API response
    // For app consistency, just check if any video exists for this user/group
    // instead of enforcing today's date (so we match the cards with available videos)
    const hasRecorded = allVideos.some((video: any) => 
      video.userId === user?.id && 
      video.groupId === groupId
      // Removed date check to be consistent with group-view-page
    );
    
    console.log(`Has user recorded for group ${groupId}? ${hasRecorded}`);
    if (hasRecorded) {
      // Get most recent video for this group
      const groupVideos = allVideos
        .filter((v: any) => v.userId === user?.id && v.groupId === groupId)
        .sort((a: any, b: any) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());
      
      const latestVideo = groupVideos[0];
      console.log(`Found video for group ${groupId}:`, latestVideo);
      
      // Log processing status if available
      if (latestVideo && latestVideo.processing !== undefined) {
        console.log(`Video processing status: ${latestVideo.processing ? 'Processing' : 'Ready'}`);
      }
      
      // Check if from today - for debugging
      const videoDate = new Date(latestVideo.postedAt).toDateString();
      console.log(`Video date: ${videoDate}, Today: ${today}, Is today's video: ${videoDate === today}`);
    }
    
    return hasRecorded;
  };
  
  // Return the specific video object if it exists for today
  const getTodaysVideoForGroup = (groupId: number) => {
    if (!allVideos || !Array.isArray(allVideos)) return null;
    
    // Find video from today for this group by this user
    const today = new Date().toDateString();
    const todayVideo = allVideos.find((video: any) => 
      video.userId === user?.id && 
      video.groupId === groupId &&
      new Date(video.postedAt).toDateString() === today
    ) || null;
    
    // Log video processing status if this video exists
    if (todayVideo) {
      console.log(`Found today's video for group ${groupId}:`, todayVideo);
      console.log(`Processing status: ${todayVideo.processing ? 'Processing' : 'Ready to play'}`);
    }
    
    return todayVideo;
  };
  
  // Add hasPosted flag to each group
  const groupsWithPostStatus = myGroups.map(group => ({
    ...group,
    hasPosted: getHasPostedForGroup(group.id)
  }));
  
  // Use actual groups from API or fallback to sample data if no groups exist yet
  const apiGroups = groupsWithPostStatus.length > 0 ? groupsWithPostStatus : [];
  
  // Define a type for our sample data that includes all necessary properties
  type SampleGroupData = GroupWithMembership & {
    members: Array<{
      id: number;
      groupId: number;
      userId: number;
      role: string;
      joinedAt: string;
    }>;
  };

  // For development or when no groups exist, provide a sample group
  // This ensures users always see something on the home screen
  const groups = apiGroups.length > 0 ? apiGroups : [
    { 
      id: 3, // Use real group ID from our API
      name: "Wednesday Waffle", 
      waffleDay: 3, // Wednesday
      promptMode: "fixed",
      promptName: "Rose / Thorn", 
      postsCount: 0,
      totalMembers: 1,
      hasWatched: false,
      hasPosted: false,
      isPrivate: false,
      isMember: true,
      currentPrompt: {
        id: 1,
        name: "Rose/Thorn",
        sections: ["Rose (something good)", "Thorn (something challenging)"],
        createdAt: new Date().toISOString()
      },
      members: [
        {
          id: 1,
          groupId: 3,
          userId: 1,
          role: "admin",
          joinedAt: new Date().toISOString()
        }
      ]
    } as SampleGroupData
  ];
  
  // Days until next waffle day (0 if today)
  const getDaysUntilWaffle = (waffleDay: number) => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const daysUntil = (waffleDay - dayOfWeek + 7) % 7;
    return daysUntil;
  };
  
  // Check if today is the waffle day for a group
  const isWaffleDay = (waffleDay: number) => {
    return getDaysUntilWaffle(waffleDay) === 0;
  };
  
  // Sort groups: Today's waffle day first, then by closest upcoming waffle day
  const sortedGroups = [...groups].sort((a, b) => {
    // If either is waffle day, prioritize it
    if (isWaffleDay(a.waffleDay) && !isWaffleDay(b.waffleDay)) return -1;
    if (!isWaffleDay(a.waffleDay) && isWaffleDay(b.waffleDay)) return 1;
    
    // Otherwise sort by days until waffle
    return getDaysUntilWaffle(a.waffleDay) - getDaysUntilWaffle(b.waffleDay);
  });
  
  // Get day name from day number
  const getDayName = (day: number) => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return days[day];
  };
  
  // Get number of new (unwatched) videos in a group  
  const getUnwatchedCount = (group: any) => {
    // In a real implementation, this would check which videos the user hasn't watched
    return group.hasWatched ? 0 : (group.postsCount || 0);
  };
  
  // Get prompt mode icon
  const getPromptModeIcon = (mode: string) => {
    switch (mode) {
      case "fixed":
      case "single":
        return <span className="text-primary mr-1"><MessageSquare size={14} className="text-primary fill-primary/10" /></span>;
      case "random":
      case "rotate":
        return <span className="text-primary mr-1"><RefreshCcw size={14} className="text-primary" /></span>;
      case "firstWaffler":
        return <span className="text-primary mr-1"><Crown size={14} className="text-primary" /></span>;
      default:
        return <span className="text-primary mr-1"><MessageSquare size={14} className="text-primary" /></span>;
    }
  };
  
  // Helper to get prompt name from prompt ID
  const getPromptName = (promptId: number | null): string => {
    if (!promptId || !allPrompts || !Array.isArray(allPrompts)) {
      return "First Waffler Chooses";
    }
    
    const prompt = allPrompts.find(p => p.id === promptId);
    return prompt ? prompt.name : "First Waffler Chooses";
  };

  return (
    <PageLayout>
      <div className="p-4 space-y-6 pb-16">
        {/* Header with Waffle Definition */}
        <div className="flex flex-col items-center mb-5">
          {/* Waffle Definition */}
          <div className="text-center mb-5">
            <p className="text-lg mb-1">
              <span style={{ color: '#FFEA00', fontWeight: 'bold' }}>waffle</span> <span style={{ color: '#FFEA00' }}>(verb):</span>
            </p>
            <p className="text-lg mb-1" style={{ color: '#FFEA00' }}>to talk at length, especially</p>
            <p className="text-lg" style={{ color: '#FFEA00' }}>in a friendly or informal way</p>
          </div>
          
          {/* Action Button - Only Create Group */}
          <div className="w-full max-w-sm mx-auto">
            <Button 
              className="w-full py-3 border-2 bg-primary text-black hover:bg-primary/90
                font-semibold text-base transition-all duration-300"
              style={{ backgroundColor: '#FFEA00', borderColor: '#FFEA00' }}
              onClick={() => setLocation("/create-group")}
            >
              <Plus className="h-4 w-4 mr-2 text-black" />
              Create Group
            </Button>
          </div>
        </div>
        
        {/* Groups List */}
        <div className="space-y-3">
          {sortedGroups.map((group) => {
            const isToday = isWaffleDay(group.waffleDay);
            const unwatchedCount = getUnwatchedCount(group);
            const needsAction = isToday && (!group.hasPosted || unwatchedCount > 0);
            const canPost = isToday && !group.hasPosted;
            const canWatch = unwatchedCount > 0;
            
            return (
              <div 
                key={group.id} 
                className={`border-2 ${needsAction ? 'border-primary waffle-selection' : 'border-primary/30'} 
                  rounded-xl p-3 hover:border-primary cursor-pointer transition-all duration-300
                  ${!needsAction && 'hover:shadow-[0_0_15px_rgba(255,215,0,0.15)]'}`}
                style={{ 
                  borderColor: needsAction ? '#FFEA00' : 'rgba(255, 234, 0, 0.3)',
                  minHeight: '90px', // Reduced height for more compact design
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
                onClick={() => setLocation(`/group/${group.id}${canWatch ? '?tab=videos' : ''}`)}
              >
                {/* First row: Camera, Group Name, Waffle Day - all vertically centered */}
                <div className="flex items-center mb-2">
                  {/* Left: Camera/Status Button */}
                  <button
                    className={`w-10 h-10 mr-3 relative rounded-lg z-10 border-2 flex-shrink-0
                      ${!canPost ? 'cursor-not-allowed' : 'cursor-pointer waffle-glow'}
                      transition-all duration-300`}
                    style={{ 
                      borderColor: canPost ? '#FFEA00' : 
                                  (isToday && group.hasPosted) ? '#FFEA00' : 
                                  'rgba(255, 234, 0, 0.4)'
                    }}
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent triggering parent div's onClick
                      e.preventDefault(); // Prevent any default behavior
                      
                      if (canPost) {
                        const promptText = group.promptName || 
                          (group.currentPrompt?.name || getPromptName(group.currentPromptId) || "Default prompt");
                        toast({ 
                          title: `Recording for ${group.name}`,
                          description: `Using prompt: ${promptText}`
                        });
                        
                        // Use a timeout to ensure the navigation happens after the event handling
                        setTimeout(() => {
                          setLocation(`/group/${group.id}/record`);
                        }, 50);
                      } else if (isToday && group.hasPosted) {
                        // If already posted and is Waffle Day, show a toast and allow viewing
                        toast({ 
                          title: "Waffle completed!",
                          description: "You've already posted your waffle for today. Visit the group to view it."
                        });
                        
                        // Navigate to the group's video tab
                        setTimeout(() => {
                          setLocation(`/group/${group.id}?tab=videos`);
                        }, 50);
                      } else if (!isToday) {
                        toast({ 
                          title: "Not waffle day",
                          description: `Waffle day is on ${getDayName(group.waffleDay)}`
                        });
                      }
                    }}
                  >
                    <div className="flex items-center justify-center w-full h-full bg-black rounded-lg">
                      {isToday && group.hasPosted ? (
                        <div className="relative">
                          {/* Checkmark when waffle is posted */}
                          <Check 
                            size={20} 
                            className="text-primary" 
                            style={{ color: '#FFEA00' }} 
                          />
                        </div>
                      ) : (
                        <Camera 
                          size={20} 
                          style={{ color: canPost ? '#FFEA00' : 'rgba(255, 234, 0, 0.4)' }} 
                        />
                      )}
                    </div>
                    
                    {/* Recording indicator - only show on actionable days */}
                    {canPost && (
                      <div className="absolute -right-1 -top-1 bg-red-500 w-4 h-4 rounded-full 
                        flex items-center justify-center animate-pulse">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                    )}
                  </button>
                  
                  {/* Middle: Group Name (flex-1 to take available space but not force truncation) */}
                  <div className="flex-1">
                    <h3 className="text-xl font-bold" style={{ color: '#FFEA00' }}>
                      {group.name}
                    </h3>
                  </div>
                  
                  {/* Right: Waffle Day */}
                  <div className="ml-2 flex-shrink-0">
                    {isToday ? (
                      <Badge 
                        className="bg-primary text-black font-bold"
                        style={{ backgroundColor: '#FFEA00' }}
                      >
                        Today!
                      </Badge>
                    ) : (
                      <Badge 
                        variant="outline" 
                        className="border-primary/70 bg-primary/10"
                        style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
                      >
                        {getDayName(group.waffleDay)}
                      </Badge>
                    )}
                  </div>
                </div>
                
                {/* Second row: Group Details/Settings */}
                <div className="flex flex-wrap gap-2">
                  {/* Prompt Setting Badge */}
                  <Badge 
                    variant="outline" 
                    className="flex gap-1 items-center border-primary/70 bg-primary/10 text-xs h-5 px-1.5"
                    style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
                  >
                    {getPromptModeIcon(group.promptMode)}
                    <span>
                      {group.promptMode === "single" || group.promptMode === "fixed" 
                       ? getPromptName(group.currentPromptId)
                       : group.promptMode === "rotate" || group.promptMode === "random" 
                         ? "Random Prompts"
                         : "First Waffler Chooses"}
                    </span>
                  </Badge>
                  
                  {/* Members Count Badge */}
                  <Badge 
                    variant="outline" 
                    className="flex gap-1 items-center border-primary/70 bg-primary/10 text-xs h-5 px-1.5"
                    style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
                  >
                    <Users className="h-3 w-3" style={{ color: '#FFEA00' }} />
                    <span>{group.totalMembers || (group.members?.length || 1)} members</span>
                  </Badge>
                  
                  {/* New Videos Indicator */}
                  {unwatchedCount > 0 && (
                    <Badge 
                      className="flex gap-1 items-center text-xs h-5 px-1.5"
                      style={{ color: '#FFEA00', backgroundColor: 'rgba(255, 234, 0, 0.1)', borderColor: 'rgba(255, 234, 0, 0.3)' }}
                    >
                      <Video className="h-3 w-3" style={{ color: '#FFEA00' }} />
                      <span>{unwatchedCount} new</span>
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </PageLayout>
  );
}



// Join page now handles this functionality