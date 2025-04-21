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
    <div className="bg-black min-h-screen text-primary">
      <div className="max-w-md mx-auto p-6 space-y-6">
        {/* Header with Waffle Logo and Name */}
        <div className="flex flex-col items-center mb-10">
          {/* Waffle Logo Grid - More rounded corners */}
          <div className="grid grid-cols-3 gap-2 w-28 h-28 mb-6">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="bg-primary rounded-lg"></div>
            ))}
          </div>
          
          {/* Waffle Text */}
          <h1 className="text-primary text-6xl font-bold mb-10">
            Waffle
          </h1>
          
          {/* Action Buttons - Both Join and Create per mockup */}
          <div className="grid grid-cols-2 gap-4 w-full">
            <Button 
              variant="outline"
              className="py-5 border-2 border-primary rounded-full text-primary hover:bg-primary/5 
                text-lg font-medium transition-all duration-300"
              onClick={() => toast({ title: "Join via invite", description: "Use an invite link to join a group" })}
            >
              <Plus className="h-5 w-5 mr-2 text-primary" />
              Join Group
            </Button>
            <Button 
              variant="outline"
              className="py-5 border-2 border-primary rounded-full text-primary hover:bg-primary/5 
                text-lg font-medium transition-all duration-300"
              onClick={() => setLocation("/create-group")}
            >
              <Plus className="h-5 w-5 mr-2 text-primary" />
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
                  rounded-full p-5 cursor-pointer transition-all duration-300
                  ${isToday ? 'bg-primary/5' : ''}`}
                onClick={() => setLocation(`/group/${group.id}${canWatch ? '?tab=videos' : ''}`)}
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    {/* Camera Icon for recording - per mockup */}
                    <button
                      className={`w-14 h-14 mr-4 relative rounded-full z-10 border-2 
                        ${canPost ? 'border-primary' : 'border-primary/30'} 
                        ${!canPost ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-primary/10'}
                        transition-all duration-300 flex items-center justify-center bg-black`}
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
                      {canPost ? (
                        <Camera size={28} className="text-primary" />
                      ) : (
                        <Camera size={28} className="text-primary/30" />
                      )}
                    </button>
                    
                    {/* Group Info */}
                    <div className="flex-1">
                      <h3 className={`text-xl font-bold
                        ${needsAction ? 'text-primary' : 'text-white'}`}>
                        {group.name}
                      </h3>
                      <div className="text-primary/70 text-sm">
                        {group.promptName}
                      </div>
                    </div>
                  </div>
                  
                  {/* Right side with day indicator and notification */}
                  <div className="flex flex-col items-end">
                    {/* Day badge */}
                    <div className={`rounded-full 
                      ${isToday ? 'bg-primary' : 'bg-primary/30'} 
                      text-black px-3 py-1 mb-2 font-bold`}>
                      <span>{getDayName(group.waffleDay)}</span>
                    </div>
                    
                    {/* Notification badge for unwatched videos */}
                    {unwatchedCount > 0 && (
                      <div className="bg-red-600 text-white w-8 h-8 rounded-full 
                        flex items-center justify-center text-sm font-bold">
                        {unwatchedCount}
                      </div>
                    )}
                    
                    {/* Today text if it's waffle day */}
                    {isToday && (
                      <div className="text-lg font-bold text-primary mt-1">
                        Today!
                      </div>
                    )}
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