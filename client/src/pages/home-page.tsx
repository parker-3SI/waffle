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
  // Removed dialog state for direct navigation
  // Get settings from global context
  const { handPreference } = useSettings();
  const { toast } = useToast();
  
  // Fetch all groups
  const { data: allGroups, isLoading: isLoadingGroups, error } = useQuery<GroupWithMembership[]>({
    queryKey: ['/api/groups'],
  });
  
  // Filter and sort groups
  const myGroups = allGroups?.filter(group => group.isMember) || [];
  
  // Sample group data for mock view
  const sampleGroupsData = [
    { 
      id: 1, 
      name: "Book Club", 
      waffleDay: 3, // Wednesday
      promptMode: "fixed",
      promptName: "Rose / Thorn", 
      postsCount: 3,
      totalMembers: 5,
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
      isPrivate: true
    },
    { 
      id: 3, 
      name: "College Friends", 
      waffleDay: 3, // Wednesday
      promptMode: "random",
      promptName: "Random prompts", 
      postsCount: 1,
      totalMembers: 6,
      isPrivate: false
    }
  ];
  
  // Function to get the next waffle day date
  const getNextWaffleDay = (waffleDay: number) => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const daysUntilWaffle = (waffleDay + 7 - dayOfWeek) % 7;
    return daysUntilWaffle === 0 ? 7 : daysUntilWaffle; // If today is waffle day, show next week
  };
  
  // Helper function to check if today is the waffle day
  const isWaffleDay = (waffleDay: number) => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    return dayOfWeek === waffleDay;
  };
  
  // Sort groups by closest waffle day - prioritize waffle day groups
  const sortedGroups = [...sampleGroupsData].sort((a, b) => {
    if (isWaffleDay(a.waffleDay) && !isWaffleDay(b.waffleDay)) return -1;
    if (!isWaffleDay(a.waffleDay) && isWaffleDay(b.waffleDay)) return 1;
    return getNextWaffleDay(a.waffleDay) - getNextWaffleDay(b.waffleDay);
  });
  
  // Function to get the correct prompt text based on promptMode and promptName
  const getPromptText = (group: typeof sampleGroupsData[0]) => {
    return group.promptName;
  };

  // Get day name from day number
  const getDayName = (day: number) => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return days[day];
  };
  
  // Get prompt mode icon
  const getPromptModeIcon = (mode: string) => {
    switch (mode) {
      case "fixed":
        return <span className="text-primary">○</span>;
      case "random":
        return <span className="text-primary">↻</span>;
      case "firstWaffler":
        return <span className="text-primary">G</span>;
      default:
        return <span className="text-primary">○</span>;
    }
  };

  return (
    <div className="bg-black min-h-screen text-primary">
      <div className="max-w-md mx-auto p-6 space-y-8">
        {/* Header with Waffle Logo and Name */}
        <div className="flex flex-col items-center mb-8">
          {/* Waffle Logo Grid */}
          <div className="grid grid-cols-3 gap-1 w-20 h-20 mb-4">
            {[...Array(9)].map((_, i) => (
              <div key={i} className="bg-primary rounded-md"></div>
            ))}
          </div>
          
          {/* Waffle Text */}
          <h1 className="text-primary text-5xl font-bold mb-8">Waffle</h1>
          
          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-4 w-full mb-8">
            <Button 
              variant="outline"
              className="py-6 border-2 border-primary rounded-full text-primary hover:bg-primary/10 text-lg font-medium"
              onClick={() => setLocation("/join")}
            >
              <Plus className="h-5 w-5 mr-2" />
              Join Group
            </Button>
            <Button 
              variant="outline"
              className="py-6 border-2 border-primary rounded-full text-primary hover:bg-primary/10 text-lg font-medium"
              onClick={() => setLocation("/create-group")}
            >
              <Plus className="h-5 w-5 mr-2" />
              Create Group
            </Button>
          </div>
        </div>
        
        {/* Groups List */}
        <div className="space-y-4">
          {sortedGroups.map((group) => (
            <div 
              key={group.id} 
              className="border border-primary rounded-3xl p-4 hover:border-primary/80 cursor-pointer"
              onClick={() => setLocation(`/group/${group.id}`)}
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center">
                  {/* Group Icon (Waffle Logo) - Clickable to record */}
                  <button
                    className="w-12 h-12 mr-4 relative"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isWaffleDay(group.waffleDay)) {
                        toast({ title: `Recording for ${group.name}` });
                        setLocation(`/group/${group.id}/record`);
                      }
                    }}
                  >
                    <div className="grid grid-cols-2 gap-0.5">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="bg-primary w-5 h-5 rounded-sm"></div>
                      ))}
                    </div>
                  </button>
                  
                  {/* Group Info */}
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-primary">{group.name}</h3>
                    <div className="flex items-center text-primary/70 text-sm">
                      {getPromptModeIcon(group.promptMode)}
                      <span className="ml-1">{group.promptName}</span>
                    </div>
                  </div>
                </div>
                
                {/* Right side with day indicator */}
                <div className="flex flex-col items-end">
                  <div className="rounded-full bg-primary text-black px-3 py-1 flex items-center justify-center mb-2">
                    <span className="font-bold">{getDayName(group.waffleDay)}</span>
                  </div>
                  
                  {/* Bookmark indicator for waffle day */}
                  <div className="w-8 h-10 flex items-center justify-center">
                    <div className="w-8 h-10 bg-primary flex items-center justify-center relative">
                      <div className="absolute bottom-0 w-8 h-2 bg-primary"></div>
                      <div className="w-8 h-5 bg-primary absolute bottom-2 rounded-b-md"></div>
                    </div>
                  </div>
                  <div className="text-primary text-sm font-bold mt-1">{getDayName(group.waffleDay)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}



// Join page now handles this functionality