import { useAuth } from "@/hooks/use-auth";
import { useSettings } from "@/hooks/use-settings";
import { Button } from "@/components/ui/button";
import { PageLayout } from "@/components/layout/page-layout";
import { useState } from "react";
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
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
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
      prompt: "Rose / Thorn", 
      postsCount: 3,
      totalMembers: 5
    },
    { 
      id: 2, 
      name: "Roommates", 
      waffleDay: 4, // Thursday
      prompt: "This Week I Learned", 
      postsCount: 0,
      totalMembers: 4
    },
    { 
      id: 3, 
      name: "Family", 
      waffleDay: 5, // Friday
      prompt: "High / Low", 
      postsCount: 1,
      totalMembers: 6
    },
    { 
      id: 4, 
      name: "College Friends", 
      waffleDay: 1, // Monday
      prompt: "Weekend Recap", 
      postsCount: 2,
      totalMembers: 8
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
  
  // Sort groups by closest waffle day
  const sortedGroups = [...sampleGroupsData].sort((a, b) => {
    return getNextWaffleDay(a.waffleDay) - getNextWaffleDay(b.waffleDay);
  });

  // Get day name from day number
  const getDayName = (day: number) => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[day];
  };
  
  // Function to determine button text based on post status
  const getButtonText = (postsCount: number, totalMembers: number) => {
    return postsCount < totalMembers ? "Post Yours" : "Watch Updates";
  };

  return (
    <PageLayout>
      <div className="p-4 space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="h-16 w-16 bg-transparent mb-2">
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <rect x="10" y="10" width="80" height="80" rx="15" fill="black" />
              <rect x="20" y="20" width="60" height="60" rx="5" fill="black" stroke="black" strokeWidth="2" />
              <rect x="30" y="30" width="40" height="40" fill="#FFD700" />
              <line x1="10" y1="30" x2="90" y2="30" stroke="black" strokeWidth="4" />
              <line x1="10" y1="50" x2="90" y2="50" stroke="black" strokeWidth="4" />
              <line x1="10" y1="70" x2="90" y2="70" stroke="black" strokeWidth="4" />
              <line x1="30" y1="10" x2="30" y2="90" stroke="black" strokeWidth="4" />
              <line x1="50" y1="10" x2="50" y2="90" stroke="black" strokeWidth="4" />
              <line x1="70" y1="10" x2="70" y2="90" stroke="black" strokeWidth="4" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold mb-2">Weekly Waffle</h1>
        </div>
        
        {/* Groups List */}
        <div className="space-y-2 max-w-md mx-auto">
          {sortedGroups.map((group) => (
            <div key={group.id} className="border border-gray-200 rounded-lg p-3 shadow-sm">
              <div className={`flex ${handPreference === 'right' ? 'flex-row' : 'flex-row-reverse'} justify-between items-center gap-3`}>
                <div className={`${handPreference === 'right' ? '' : 'text-right'} flex-1 min-w-0`}>
                  <div className="flex items-center mb-1">
                    <h2 className="text-base font-bold truncate mr-2">{group.name}</h2>
                    <span className="text-xs bg-gray-100 rounded-full px-2 py-0.5 flex items-center flex-shrink-0">
                      <Calendar className="h-3 w-3 mr-1" />
                      {getDayName(group.waffleDay).substring(0, 3)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center text-xs text-gray-700 truncate mr-2 max-w-[60%]">
                      <MessageSquare className="h-3 w-3 mr-1 flex-shrink-0" />
                      <span className="truncate">{group.prompt}</span>
                    </div>
                    <div className="flex items-center text-xs text-muted-foreground flex-shrink-0">
                      <UserCheck className="h-3 w-3 mr-1" />
                      <span>{group.postsCount}/{group.totalMembers}</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1 ml-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="relative">
                        <button
                          className={`relative w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                            isWaffleDay(group.waffleDay) && group.postsCount < group.totalMembers
                              ? "bg-gradient-to-r from-amber-400 to-amber-500 shadow-md cursor-pointer"
                              : "bg-gray-200 cursor-not-allowed opacity-60"
                          }`}
                          disabled={!isWaffleDay(group.waffleDay) || group.postsCount >= group.totalMembers}
                          onClick={() => {
                            if (isWaffleDay(group.waffleDay) && group.postsCount < group.totalMembers) {
                              toast({ title: `Recording for ${group.name}` });
                            }
                          }}
                        >
                          {/* Waffle Icon with Camera */}
                          <div className="w-8 h-8 relative">
                            <svg viewBox="0 0 24 24" fill="none" className="absolute inset-0">
                              <rect x="2" y="2" width="20" height="20" rx="2" fill="#F9C851" />
                              <path d="M5 5H19V19H5V5Z" fill="#FFDB7D" />
                              <path d="M5 9H19M5 14H19M9 5V19M14 5V19" stroke="#333" strokeWidth="1.5" />
                            </svg>
                            <div className="absolute -right-1 -top-1 bg-primary text-white rounded-full w-5 h-5 flex items-center justify-center">
                              <Video className="h-2.5 w-2.5" />
                            </div>
                          </div>
                        </button>
                        {!isWaffleDay(group.waffleDay) && (
                          <div className="absolute -top-1 -right-1 w-5 h-5 bg-gray-500 rounded-full flex items-center justify-center">
                            <Lock size={12} className="text-white" />
                          </div>
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs">
                        {isWaffleDay(group.waffleDay)
                          ? group.postsCount < group.totalMembers
                            ? "Tap to record your update"
                            : "Everyone has posted"
                          : `Locked until ${getDayName(group.waffleDay)}`}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                  <span className="text-xs text-center font-medium">
                    {isWaffleDay(group.waffleDay) ? "Waffle Day!" : getDayName(group.waffleDay).substring(0, 3)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {/* Bottom Action Buttons - Position based on hand preference */}
        <div className={`fixed bottom-20 ${handPreference === 'right' ? 'right-5' : 'left-5'} flex flex-col space-y-2`}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="outline"
                className="h-12 w-12 rounded-full shadow-lg bg-gradient-to-r from-amber-400 to-amber-500 hover:to-amber-600 text-black border-none"
                onClick={() => setJoinDialogOpen(true)}
              >
                <UserPlus className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side={handPreference === 'right' ? 'left' : 'right'}>
              <p className="text-xs">Join a group</p>
            </TooltipContent>
          </Tooltip>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                className="h-12 w-12 rounded-full shadow-lg bg-gradient-to-r from-primary/90 to-primary hover:opacity-90"
                onClick={() => setCreateDialogOpen(true)}
              >
                <Plus className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side={handPreference === 'right' ? 'left' : 'right'}>
              <p className="text-xs">Create new group</p>
            </TooltipContent>
          </Tooltip>
        </div>
        
        {/* Create Group Dialog */}
        <CreateGroupDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} />
        
        {/* Join Group Dialog */}
        <JoinGroupDialog open={joinDialogOpen} onOpenChange={setJoinDialogOpen} />
      </div>
    </PageLayout>
  );
}

function CreateGroupDialog({ 
  open, 
  onOpenChange 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void 
}) {
  const { toast } = useToast();

  const formSchema = z.object({
    name: z.string().min(3, "Group name must be at least 3 characters"),
    description: z.string().optional(),
    waffleDay: z.string().transform(val => parseInt(val)),
    isPrivate: z.boolean().default(false),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      description: "",
      waffleDay: "0", // Sunday by default
      isPrivate: false,
    },
  });

  async function onSubmit(data: z.infer<typeof formSchema>) {
    try {
      await apiRequest("POST", "/api/groups", data);
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ title: "Group created successfully" });
      onOpenChange(false);
      form.reset();
    } catch (error) {
      toast({ 
        title: "Failed to create group", 
        variant: "destructive" 
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] md:w-full max-w-md mx-auto">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-xl font-semibold">Create a new group</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Start a new group to share weekly videos with friends
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3 pt-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-sm">Group Name</FormLabel>
                  <FormControl>
                    <Input placeholder="My weekly updates" {...field} className="h-9" />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-sm">Description (optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="What's this group about?" 
                      {...field} 
                      className="resize-none min-h-[60px]" 
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="waffleDay"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-sm">Waffle Day</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value.toString()}
                  >
                    <FormControl>
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Select a day of the week" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="0">Sunday</SelectItem>
                      <SelectItem value="1">Monday</SelectItem>
                      <SelectItem value="2">Tuesday</SelectItem>
                      <SelectItem value="3">Wednesday</SelectItem>
                      <SelectItem value="4">Thursday</SelectItem>
                      <SelectItem value="5">Friday</SelectItem>
                      <SelectItem value="6">Saturday</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription className="text-xs">
                    Day of the week for members to share their updates
                  </FormDescription>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="isPrivate"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-3 mt-2">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel className="text-sm">Make this group private</FormLabel>
                    <FormDescription className="text-xs">
                      Private groups won't appear in Explore and can only be joined with an invite code
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
            <DialogFooter className="gap-2 pt-2">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                size="sm"
                className="h-9"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={form.formState.isSubmitting}
                size="sm"
                className="h-9"
              >
                {form.formState.isSubmitting ? "Creating..." : "Create Group"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function JoinGroupDialog({ 
  open, 
  onOpenChange 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void 
}) {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  
  // Fetch all available groups the user is not already a member of
  const { data: availableGroups, isLoading: isLoadingGroups } = useQuery<GroupWithMembership[]>({
    queryKey: ['/api/groups'],
    select: (data) => data.filter(group => !group.isMember)
  });

  // Filtered groups based on search term
  const filteredGroups = availableGroups?.filter(group => {
    // Filter by search term
    if (!searchTerm) return true;
    return group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           (group.description && group.description.toLowerCase().includes(searchTerm.toLowerCase()));
  }) || [];

  // Join group mutation
  const joinMutation = useMutation({
    mutationFn: async (groupId: number) => {
      return await apiRequest("POST", `/api/groups/${groupId}/join`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ title: "Successfully joined group" });
      onOpenChange(false);
    },
    onError: () => {
      toast({ 
        title: "Failed to join group", 
        variant: "destructive" 
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] md:w-full max-w-xl mx-auto">
        <DialogHeader>
          <DialogTitle>Join a group</DialogTitle>
          <DialogDescription>
            Browse available groups and join ones that interest you
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="relative">
            <Input
              placeholder="Search groups..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pr-10"
            />
            {searchTerm && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="absolute right-0 top-0 h-full" 
                onClick={() => setSearchTerm("")}
              >
                ✕
              </Button>
            )}
          </div>
          
          <div className="max-h-[400px] overflow-y-auto space-y-4 pr-2">
            {isLoadingGroups ? (
              <div className="flex justify-center items-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredGroups.length > 0 ? (
              filteredGroups.map(group => (
                <div key={group.id} className="border rounded-lg p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium">{group.name}</h3>
                      <p className="text-sm text-muted-foreground">{group.description || 'No description'}</p>
                    </div>
                    <Button 
                      size="sm" 
                      onClick={() => joinMutation.mutate(group.id)}
                      disabled={joinMutation.isPending}
                    >
                      <UserPlus className="h-4 w-4 mr-1" />
                      Join
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                {searchTerm ? 'No groups match your search' : 'No groups available'}
              </div>
            )}
          </div>
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}