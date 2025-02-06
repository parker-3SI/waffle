import { useQuery } from "@tanstack/react-query";
import { PageLayout } from "@/components/layout/page-layout";
import { GroupCard } from "@/components/groups/group-card";
import { Button } from "@/components/ui/button";
import { Plus, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertGroupSchema, Group } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

type GroupWithMembership = Group & { isMember: boolean };

export default function HomePage() {
  const { data: groups, isLoading, error } = useQuery<GroupWithMembership[]>({
    queryKey: ['/api/groups'],
  });

  return (
    <PageLayout>
      <div className="p-4 md:p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <h1 className="text-2xl md:text-3xl font-bold">Your Waffle Groups</h1>
          <CreateGroupDialog />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <p className="text-center text-destructive py-8">Failed to load groups</p>
        ) : groups && groups.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:gap-6">
            {groups.map((group) => (
              <GroupCard key={group.id} group={group} />
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">
            No groups yet. Create or join a group to get started!
          </p>
        )}
      </div>
    </PageLayout>
  );
}

function CreateGroupDialog() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const form = useForm({
    resolver: zodResolver(insertGroupSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  async function onSubmit(data: any) {
    try {
      await apiRequest("POST", "/api/groups", data);
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ title: "Group created successfully" });
      setOpen(false);
      form.reset();
    } catch (error) {
      toast({ 
        title: "Failed to create group", 
        variant: "destructive"
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full md:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          New Group
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100%-2rem)] md:w-full max-w-md mx-auto">
        <DialogHeader>
          <DialogTitle>Create a new waffle group</DialogTitle>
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
                    <Input {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full">Create Group</Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}