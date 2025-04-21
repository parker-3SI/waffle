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
  Crown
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


type GroupWithMembership = Group & { isMember: boolean };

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
  
  // Creating sample groups for UI design - in practice this would use myGroups
  const sampleGroupsData = [
    { 
      id: 1, 
      name: "Book Club", 
      waffleDay: 3, // Wednesday
      promptMode: "fixed",
      promptName: "Rose / Thorn", 
      postsCount: 2,
      totalMembers: 5,
      hasWatched: true,
      hasPosted: false,
      isPrivate: false
    },
    { 
      id: 2, 
      name: "Roommates", 
      waffleDay: 1, // Monday
      promptMode: "firstWaffler",
      promptName: "First waffler chooses", 
      postsCount: 0,
      totalMembers: 4,
      hasWatched: false,
      hasPosted: false,
      isPrivate: true
    },
    { 
      id: 3, 
      name: "College Friends", 
      waffleDay: new Date().getDay(), // Set to TODAY to demonstrate waffle day
      promptMode: "random",
      promptName: "Random prompts", 
      postsCount: 3,
      totalMembers: 6,
      hasWatched: false,
      hasPosted: false,
      isPrivate: false
    }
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
  const sortedGroups = [...sampleGroupsData].sort((a, b) => {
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
  const getUnwatchedCount = (group: typeof sampleGroupsData[0]) => {
    // In a real implementation, this would check which videos the user hasn't watched
    return group.hasWatched ? 0 : group.postsCount;
  };
  
  // Get prompt mode icon
  const getPromptModeIcon = (mode: string) => {
    switch (mode) {
      case "fixed":
        return <span className="text-primary mr-1"><MessageSquare size={14} className="text-primary fill-primary/10" /></span>;
      case "random":
        return <span className="text-primary mr-1"><RefreshCcw size={14} className="text-primary" /></span>;
      case "firstWaffler":
        return <span className="text-primary mr-1"><Crown size={14} className="text-primary" /></span>;
      default:
        return <span className="text-primary mr-1"><MessageSquare size={14} className="text-primary" /></span>;
    }
  };

  return (
    <PageLayout>
      <div className="p-4 space-y-6 pb-16">
        {/* Header with Waffle Logo and Definition */}
        <div className="flex flex-col items-center mb-8">
          {/* Waffle Text */}
          <h1 className="text-6xl font-bold mb-8" style={{ color: '#FFEA00' }}>
            Waffle
          </h1>
          
          {/* Waffle Definition */}
          <div className="text-center mb-8">
            <p className="text-xl mb-1" style={{ color: '#FFEA00' }}>waffle (verb):</p>
            <p className="text-xl mb-1" style={{ color: '#FFEA00' }}>to talk at length, especially</p>
            <p className="text-xl" style={{ color: '#FFEA00' }}>in a friendly or informal way</p>
          </div>
          
          {/* Action Button - Only Create Group */}
          <div className="w-full max-w-md mx-auto mt-4">
            <Button 
              className="w-full py-6 border-2 bg-primary text-black hover:bg-primary/90
                font-semibold text-lg transition-all duration-300"
              style={{ backgroundColor: '#FFEA00', borderColor: '#FFEA00' }}
              onClick={() => setLocation("/create-group")}
            >
              <Plus className="h-5 w-5 mr-2 text-black" />
              Create Group
            </Button>
          </div>
        </div>
        
        {/* Groups List */}
        <div className="space-y-4">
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
                  rounded-xl p-4 hover:border-primary cursor-pointer transition-all duration-300
                  ${!needsAction && 'hover:shadow-[0_0_15px_rgba(255,215,0,0.15)]'}`}
                style={{ 
                  borderColor: needsAction ? '#FFEA00' : 'rgba(255, 234, 0, 0.3)',
                  minHeight: '120px', // Fixed height for uniform sizing
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
                onClick={() => setLocation(`/group/${group.id}${canWatch ? '?tab=videos' : ''}`)}
              >
                {/* First row: Camera, Group Name, Waffle Day - all vertically centered */}
                <div className="flex items-center mb-3">
                  {/* Left: Camera Button */}
                  <button
                    className={`w-12 h-12 mr-3 relative rounded-xl z-10 border-2 flex-shrink-0
                      ${!canPost ? 'cursor-not-allowed' : 'cursor-pointer waffle-glow'}
                      transition-all duration-300`}
                    style={{ 
                      borderColor: canPost ? '#FFEA00' : 'rgba(255, 234, 0, 0.4)'
                    }}
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent triggering parent div's onClick
                      if (canPost) {
                        toast({ 
                          title: `Recording for ${group.name}`,
                          description: `Using prompt: ${group.promptName}`
                        });
                        setLocation(`/group/${group.id}?tab=record`);
                      } else if (isToday) {
                        toast({ 
                          title: "Already posted",
                          description: "You've already posted your waffle for today!"
                        });
                      } else {
                        toast({ 
                          title: "Not waffle day",
                          description: `Waffle day is on ${getDayName(group.waffleDay)}`
                        });
                      }
                    }}
                  >
                    <div className="flex items-center justify-center w-full h-full bg-black rounded-lg">
                      <Camera 
                        size={24} 
                        style={{ color: canPost ? '#FFEA00' : 'rgba(255, 234, 0, 0.4)' }} 
                      />
                    </div>
                    
                    {/* Recording indicator */}
                    {canPost && (
                      <div className="absolute -right-1 -top-1 bg-red-500 w-4 h-4 rounded-full 
                        flex items-center justify-center">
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
                      {group.promptMode === "fixed" ? "Fixed Prompt" : 
                       group.promptMode === "random" ? "Random Prompts" : 
                       "First Waffler Chooses"}
                    </span>
                  </Badge>
                  
                  {/* Members Count Badge */}
                  <Badge 
                    variant="outline" 
                    className="flex gap-1 items-center border-primary/70 bg-primary/10 text-xs h-5 px-1.5"
                    style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
                  >
                    <Users className="h-3 w-3" style={{ color: '#FFEA00' }} />
                    <span>{group.totalMembers} members</span>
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