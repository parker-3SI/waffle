import { useAuth } from "@/hooks/use-auth";
import { useSettings } from "@/hooks/use-settings";
import { Button } from "@/components/ui/button";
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
  UserPlus, 
  Users, 
  LogOut, 
  Plus, 
  Loader2, 
  Settings, 
  Calendar, 
  MessageSquare, 
  UserCheck, 
  Video,
  Lock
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
        return <span className="text-primary">⬤</span>;
      case "random":
        return <span className="text-primary">↻</span>;
      case "firstWaffler":
        return <span className="text-primary">👑</span>;
      default:
        return <span className="text-primary">⬤</span>;
    }
  };

  return (
    <div className="bg-black min-h-screen text-primary">
      <div className="max-w-md mx-auto p-6 space-y-6">
        {/* Header with Waffle Logo and Name */}
        <div className="flex flex-col items-center mb-10">
          {/* Waffle Logo Grid */}
          <div className="grid grid-cols-3 gap-1 w-24 h-24 mb-6 drop-shadow-[0_0_5px_rgba(255,234,0,0.3)]">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="bg-primary rounded-md shadow-[0_0_3px_rgba(255,234,0,0.3)]"></div>
            ))}
          </div>
          
          {/* Waffle Text */}
          <h1 className="text-primary text-6xl font-bold mb-10 drop-shadow-[0_0_4px_rgba(255,234,0,0.4)]">
            Waffle
          </h1>
          
          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-6 w-full">
            <Button 
              variant="outline"
              className="py-6 border-2 border-primary rounded-full text-primary hover:bg-primary/5 
                text-lg font-medium shadow-[0_0_4px_rgba(255,234,0,0.2)] hover:shadow-[0_0_8px_rgba(255,234,0,0.4)] 
                transition-all duration-500"
              onClick={() => setLocation("/join")}
            >
              <Plus className="h-5 w-5 mr-2" />
              Join Group
            </Button>
            <Button 
              variant="outline"
              className="py-6 border-2 border-primary rounded-full text-primary hover:bg-primary/5 
                text-lg font-medium shadow-[0_0_4px_rgba(255,234,0,0.2)] hover:shadow-[0_0_8px_rgba(255,234,0,0.4)]
                transition-all duration-500"
              onClick={() => setLocation("/create-group")}
            >
              <Plus className="h-5 w-5 mr-2" />
              Create Group
            </Button>
          </div>
        </div>
        
        {/* Groups List */}
        <div className="space-y-6">
          {sortedGroups.map((group) => {
            const isToday = isWaffleDay(group.waffleDay);
            const unwatchedCount = getUnwatchedCount(group);
            const needsAction = isToday && (!group.hasPosted || unwatchedCount > 0);
            const canPost = isToday && !group.hasPosted;
            const canWatch = unwatchedCount > 0;
            
            return (
              <div 
                key={group.id} 
                className={`border-2 ${needsAction ? 'border-primary' : 'border-primary/30'} 
                  rounded-3xl p-4 hover:border-primary cursor-pointer transition-all duration-500
                  ${needsAction ? 'shadow-[0_0_6px_rgba(255,234,0,0.25)]' : 'hover:shadow-[0_0_4px_rgba(255,234,0,0.15)]'}`}
                onClick={() => setLocation(`/group/${group.id}${canWatch ? '/videos' : ''}`)}
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    {/* Group Icon (Waffle Logo) - Clickable to record */}
                    <button
                      className={`w-14 h-14 mr-4 relative 
                        ${!canPost && 'opacity-80'}
                        ${canPost ? 'animate-[pulse_3s_ease-in-out_infinite] shadow-[0_0_6px_rgba(255,234,0,0.4)] rounded-lg' : ''}
                        transition-all duration-500`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (canPost) {
                          toast({ 
                            title: `Recording for ${group.name}`,
                            description: `Using prompt: ${group.promptName}`
                          });
                          setLocation(`/group/${group.id}/record`);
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
                      <div className="grid grid-cols-3 gap-0.5 w-full h-full">
                        {[...Array(9)].map((_, i) => (
                          <div key={i} className={`
                            ${canPost ? 'bg-primary shadow-[0_0_2px_rgba(255,234,0,0.3)]' : 'bg-primary/70'} 
                            rounded-sm`}
                          ></div>
                        ))}
                      </div>
                      
                      {/* If it's waffle day and user hasn't posted, show a recording indicator */}
                      {canPost && (
                        <div className="absolute -right-1 -top-1 bg-red-500 w-4 h-4 rounded-full 
                          flex items-center justify-center animate-[pulse_3s_ease-in-out_infinite] shadow-[0_0_3px_rgba(255,0,0,0.4)]">
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        </div>
                      )}
                    </button>
                    
                    {/* Group Info */}
                    <div className="flex-1">
                      <h3 className={`text-xl font-bold transition-all duration-500
                        ${needsAction ? 'text-primary drop-shadow-[0_0_2px_rgba(255,234,0,0.3)]' : 'text-primary/80'}`}>
                        {group.name}
                      </h3>
                      <div className="flex items-center text-primary/70 text-sm">
                        {getPromptModeIcon(group.promptMode)}
                        <span className="ml-1">{group.promptName}</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Right side with day indicator and status */}
                  <div className="flex flex-col items-end">
                    {/* User/Day badge */}
                    <div className={`rounded-full 
                      ${isToday ? 'bg-primary shadow-[0_0_4px_rgba(255,234,0,0.3)]' : 'bg-primary/30'} 
                      text-black px-3 py-1 flex items-center justify-center mb-2 font-bold transition-all duration-500`}>
                      <span>{getDayName(group.waffleDay)}</span>
                    </div>
                    
                    {/* Bookmark/Tag indicator for waffle day */}
                    <div className="relative w-10 h-12 flex items-center justify-center">
                      {/* Bookmark shape */}
                      <div className={`absolute w-8 h-12 
                        ${isToday ? 'bg-primary shadow-[0_0_4px_rgba(255,234,0,0.3)]' : 'bg-primary/25'} 
                        rounded-t-md transition-all duration-500`}
                      ></div>
                      <div className={`absolute w-8 h-4 ${isToday ? 'bg-black' : 'bg-black/80'} 
                        bottom-0 rounded-t-full transition-all duration-500`}
                      ></div>
                      
                      {/* Notification indicator for unwatched videos */}
                      {unwatchedCount > 0 && (
                        <div className="absolute -right-1 -top-1 bg-red-600 text-white w-5 h-5 rounded-full 
                          flex items-center justify-center text-xs font-bold z-10 shadow-[0_0_4px_rgba(255,0,0,0.4)]
                          animate-[pulse_3s_ease-in-out_infinite]">
                          {unwatchedCount}
                        </div>
                      )}
                    </div>
                    
                    {/* Day text below bookmark */}
                    <div className={`text-sm font-bold mt-1 transition-all duration-500
                      ${isToday ? 'text-primary' : 'text-primary/50'}`}>
                      {isToday ? 'Today!' : `in ${getDaysUntilWaffle(group.waffleDay)} days`}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}



// Join page now handles this functionality