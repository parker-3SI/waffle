import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Check, Users, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

interface User {
  id: number;
  username: string;
}

interface AddMembersModalProps {
  groupId: number;
  isOpen: boolean;
  onClose: () => void;
}

export default function AddMembersModal({ groupId, isOpen, onClose }: AddMembersModalProps) {
  const { toast } = useToast();
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);

  // Force refetch when modal opens
  useEffect(() => {
    if (isOpen) {
      console.log("Modal opened, forcing refetch for groupId:", groupId);
      queryClient.invalidateQueries({ queryKey: [`/api/groups/${groupId}/available-users`] });
    }
  }, [isOpen, groupId]);

  // Fetch available users who aren't already in the group
  const { data: availableUsers = [], isLoading } = useQuery<User[]>({
    queryKey: [`/api/groups/${groupId}/available-users`],
    enabled: isOpen,
  });
  
  // Log data for debugging
  useEffect(() => {
    console.log("Available users in modal:", availableUsers);
  }, [availableUsers]);

  // Add selected users to the group
  const addMembersMutation = useMutation({
    mutationFn: async (userIds: number[]) => {
      const response = await apiRequest(
        "POST", 
        `/api/groups/${groupId}/add-members`, 
        { userIds }
      );
      return response.json();
    },
    onSuccess: () => {
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: [`/api/groups/${groupId}`] });
      toast({
        title: "Members added successfully",
        description: `${selectedUsers.length} member${selectedUsers.length === 1 ? '' : 's'} added to the group.`,
      });
      setSelectedUsers([]);
      onClose();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add members",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Toggle user selection
  const toggleUserSelection = (userId: number) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  // Handle add members button click
  const handleAddMembers = () => {
    if (selectedUsers.length === 0) {
      toast({
        title: "No users selected",
        description: "Please select at least one user to add to the group.",
        variant: "destructive",
      });
      return;
    }

    addMembersMutation.mutate(selectedUsers);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader className="text-center">
          <DialogTitle className="flex items-center justify-center gap-2 text-lg">
            <Users size={18} /> Add Members
          </DialogTitle>
          <DialogDescription className="text-center">
            Select users you want to add to this group
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2 text-sm text-muted-foreground">
              Loading available users...
            </span>
          </div>
        ) : availableUsers.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-muted-foreground text-center font-medium">No available users to add</p>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 pr-4 max-h-[50vh]">
              <div className="space-y-2 pb-2">
                {availableUsers.map((user) => (
                  <Card
                    key={user.id}
                    className={`flex items-center justify-center p-3 cursor-pointer transition-colors ${
                      selectedUsers.includes(user.id)
                        ? "bg-primary/10 border-primary"
                        : ""
                    }`}
                    onClick={() => toggleUserSelection(user.id)}
                  >
                    <Checkbox
                      checked={selectedUsers.includes(user.id)}
                      onCheckedChange={() => toggleUserSelection(user.id)}
                      className="mr-3"
                    />
                    <Avatar className="h-8 w-8 mr-3 bg-primary text-black">
                      <AvatarFallback>
                        {user.username[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium text-center">
                      {user.username}
                    </span>
                    {selectedUsers.includes(user.id) && (
                      <Check size={16} className="ml-3 text-primary" />
                    )}
                  </Card>
                ))}
              </div>
            </ScrollArea>

            <div className="flex flex-col justify-center items-center mt-4 pt-4 border-t space-y-3">
              <div className="text-center">
                <span className="text-sm text-muted-foreground">
                  {selectedUsers.length} users selected
                </span>
              </div>
              <div className="flex justify-center gap-4 w-full">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  className="gap-1"
                >
                  <X size={14} /> Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddMembers}
                  disabled={selectedUsers.length === 0 || addMembersMutation.isPending}
                  className="gap-1"
                >
                  {addMembersMutation.isPending ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Check size={14} />
                  )}
                  Add {selectedUsers.length > 0 ? selectedUsers.length : ""} Members
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}