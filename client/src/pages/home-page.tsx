import { useAuth } from "@/hooks/use-auth";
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
import { PlusCircle, UserPlus, Users, LogOut, Plus, Loader2 } from "lucide-react";

type GroupWithMembership = Group & { isMember: boolean };

export default function HomePage() {
  const { user, logoutMutation } = useAuth();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"my-groups" | "explore">("my-groups");
  
  // Fetch all groups
  const { data: allGroups, isLoading: isLoadingGroups, error } = useQuery<GroupWithMembership[]>({
    queryKey: ['/api/groups'],
  });
  
  // Filter groups based on active tab
  const myGroups = allGroups?.filter(group => group.isMember) || [];
  const exploreGroups = allGroups?.filter(group => !group.isMember) || [];

  return (
    <PageLayout>
      <div className="p-4 md:p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Weekly Waffle</h1>
            <p className="text-muted-foreground">Share your weekly video updates with friends</p>
          </div>
          <div className="flex space-x-2 w-full md:w-auto">
            <Button 
              className="flex-1 md:flex-auto"
              onClick={() => setCreateDialogOpen(true)}
            >
              <PlusCircle className="mr-2 h-4 w-4" /> 
              Create Group
            </Button>
            <Button 
              variant="outline" 
              className="flex-1 md:flex-auto"
              onClick={() => setJoinDialogOpen(true)}
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Join Group
            </Button>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => logoutMutation && logoutMutation.mutate()}
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "my-groups" | "explore")} className="mb-6">
          <TabsList className="w-full md:w-auto">
            <TabsTrigger value="my-groups" className="flex gap-2">
              <Users className="h-4 w-4" />
              <span>My Groups</span>
              {myGroups.length > 0 && (
                <span className="bg-primary/10 text-primary rounded-full px-2 text-xs">
                  {myGroups.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="explore" className="flex gap-2">
              <span>Explore</span>
              {exploreGroups.length > 0 && (
                <span className="bg-primary/10 text-primary rounded-full px-2 text-xs">
                  {exploreGroups.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        
        {activeTab === "my-groups" ? (
          isLoadingGroups ? (
            <div className="space-y-6">
              <GroupCardSkeleton />
              <GroupCardSkeleton />
            </div>
          ) : error ? (
            <p className="text-center text-destructive py-8">Failed to load groups</p>
          ) : myGroups.length === 0 ? (
            <div className="text-center py-10 border rounded-lg border-dashed">
              <h3 className="font-medium mb-2">You haven't joined any groups yet</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Create a new group to start sharing weekly videos with friends, or join an existing group with an invite code.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => setCreateDialogOpen(true)}>
                  <PlusCircle className="mr-2 h-4 w-4" /> 
                  Create Group
                </Button>
                <Button variant="outline" onClick={() => setJoinDialogOpen(true)}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Join Group
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:gap-6">
              {myGroups.map((group) => (
                <GroupCard key={group.id} group={group} />
              ))}
            </div>
          )
        ) : (
          // Explore tab content
          isLoadingGroups ? (
            <div className="space-y-6">
              <GroupCardSkeleton />
              <GroupCardSkeleton />
            </div>
          ) : error ? (
            <p className="text-center text-destructive py-8">Failed to load groups</p>
          ) : exploreGroups.length === 0 ? (
            <div className="text-center py-10 border rounded-lg border-dashed">
              <h3 className="font-medium mb-2">No available groups to explore</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Create your own group or join an existing one using an invite code.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => setCreateDialogOpen(true)}>
                  <PlusCircle className="mr-2 h-4 w-4" /> 
                  Create Group
                </Button>
                <Button variant="outline" onClick={() => setJoinDialogOpen(true)}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Join With Code
                </Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:gap-6">
              {exploreGroups.map((group) => (
                <GroupCard key={group.id} group={group} />
              ))}
            </div>
          )
        )}
        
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
        <DialogHeader>
          <DialogTitle>Create a new group</DialogTitle>
          <DialogDescription>
            Start a new group to share weekly videos with friends
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Group Name</FormLabel>
                  <FormControl>
                    <Input placeholder="My weekly updates" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="What's this group about?" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="waffleDay"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Waffle Day</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value.toString()}
                  >
                    <FormControl>
                      <SelectTrigger>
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
                  <FormDescription>
                    Day of the week for members to share their updates
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="isPrivate"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Make this group private</FormLabel>
                    <FormDescription>
                      Private groups won't appear in Explore and can only be joined with an invite code
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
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