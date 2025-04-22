/**
 * Single-Page Group Creation Component
 * 
 * A simplified form for creating Waffle Groups
 * with all options visible at once for easier interaction.
 */

import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Check, ChevronLeft, Target, RotateCw, Dice1, Trophy, X, 
  AlertCircle, Flower2, TrendingUp, TrendingDown, Candy, Heart, 
  Lightbulb, MessageSquare } from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Prompt } from "@shared/schema";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Type definitions
type PromptMode = "single" | "rotate" | "random" | "firstWaffler";

type GroupData = {
  name: string;
  waffleDay: number;
  promptMode: PromptMode;
  promptIds: number[];
  isPrivate: boolean;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CreateGroupFlow({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const [_, navigate] = useLocation();
  const [groupData, setGroupData] = useState<GroupData>({
    name: "",
    waffleDay: -1,
    promptMode: "single",
    promptIds: [],
    isPrivate: true,
  });
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Fetch all available prompts
  const { data: prompts = [], isLoading: isLoadingPrompts } = useQuery<Prompt[]>({
    queryKey: ['/api/prompts']
  });
  
  // Log prompts when they change
  React.useEffect(() => {
    console.log("Prompts state:", prompts);
    console.log("Should show prompt selection:", shouldShowPromptSelection());
  }, [prompts]);

  // Create group mutation
  const createMutation = useMutation({
    mutationFn: async (data: GroupData) => {
      const response = await apiRequest("POST", "/api/groups", data);
      return await response.json();
    },
    onSuccess: (newGroup) => {
      console.log("Group created successfully:", newGroup);
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ 
        title: "Group created",
        description: "Your new waffle group is ready"
      });
      
      // Make sure we have a valid group ID before navigating
      if (newGroup && newGroup.id) {
        // Add the current user as a member first
        apiRequest("POST", `/api/groups/${newGroup.id}/join`, {
          role: "admin"
        }).then(() => {
          console.log("Added user as member to group");
          
          // Then add test videos for this group (for demo purposes)
          return apiRequest("POST", "/api/videos", {
            groupId: newGroup.id,
            userId: 1, // Assume user ID 1 for the demo
            promptId: newGroup.currentPromptId || 1,
            videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
          });
        }).then(() => {
          console.log("Added test video to group");
          
          // Navigate to the home page first, then to the group - this prevents the black screen issue
          navigate('/');
          
          // Use a short timeout to allow the navigation to complete
          setTimeout(() => {
            navigate(`/group/${newGroup.id}`);
          }, 100);
        }).catch(err => {
          console.error("Error with group setup:", err);
          navigate(`/group/${newGroup.id}`);
        });
      } else {
        console.error("Error: Created group does not have an ID", newGroup);
        // Fallback to home page if we don't have a group ID
        navigate('/');
      }
    },
    onError: (error) => {
      console.error("Failed to create group:", error);
      toast({ 
        title: "Failed to create group",
        description: "Please try again",
        variant: "destructive"
      });
    }
  });

  // Toggle prompt selection
  const togglePrompt = (e: React.MouseEvent, promptId: number) => {
    e.preventDefault();
    e.stopPropagation();
    
    console.log("Toggling prompt", promptId, "Current selection:", groupData.promptIds);
    
    if (groupData.promptMode === "single") {
      // Single mode - replace the selection
      console.log("Single mode - setting selection to:", [promptId]);
      setGroupData({
        ...groupData,
        promptIds: [promptId]
      });
    } else {
      // Rotate mode - toggle the selection
      const newPromptIds = groupData.promptIds.includes(promptId)
        ? groupData.promptIds.filter(id => id !== promptId)
        : [...groupData.promptIds, promptId];
      
      console.log("Rotate mode - new selection:", newPromptIds);
      setGroupData({
        ...groupData,
        promptIds: newPromptIds
      });
    }
  };

  // Validate form before submission
  const validateForm = (): boolean => {
    const errors: string[] = [];
    
    if (!groupData.name.trim()) {
      errors.push("Group name is required");
    }
    
    if (groupData.waffleDay < 0) {
      errors.push("Please select a waffle day");
    }
    
    if ((groupData.promptMode === "single" || groupData.promptMode === "rotate")) {
      const minPrompts = groupData.promptMode === "single" ? 1 : 2;
      if (groupData.promptIds.length < minPrompts) {
        errors.push(`Please select at least ${minPrompts} ${minPrompts === 1 ? "prompt" : "prompts"}`);
      }
    }
    
    setValidationErrors(errors);
    return errors.length === 0;
  };

  // Create the group
  const createGroup = () => {
    if (validateForm()) {
      console.log("Creating group with data:", groupData);
      createMutation.mutate(groupData);
    } else {
      // Show error toast for validation
      toast({
        title: "Please fix the following errors",
        description: validationErrors.join(", "),
        variant: "destructive"
      });
    }
  };

  // Show prompts section based on prompt mode
  function shouldShowPromptSelection() {
    return groupData.promptMode === "single" || groupData.promptMode === "rotate";
  }

  // Get the text to display for prompt mode
  const getPromptModeText = () => {
    switch (groupData.promptMode) {
      case "single": return "Using one prompt weekly";
      case "rotate": return "Rotating through selected prompts";
      case "random": return "Using random prompts each week";
      case "firstWaffler": return "First person to post chooses the prompt";
      default: return "";
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Removed header since it's now in the parent page */}

      <div className="flex-1 overflow-y-auto touch-pan-y px-4 pt-4 pb-28 h-full">
        {validationErrors.length > 0 && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {validationErrors.map((error, i) => (
                <div key={i}>{error}</div>
              ))}
            </AlertDescription>
          </Alert>
        )}

        {/* Group Basic Info */}
        <div className="space-y-4 mb-6">
          <div>
            <Label htmlFor="name" className="text-base font-medium">
              Group Name
            </Label>
            <Input 
              id="name"
              value={groupData.name} 
              onChange={(e) => setGroupData({...groupData, name: e.target.value})}
              placeholder="Enter group name"
              className="h-10 mt-1"
            />
          </div>

          <div>
            <Label className="text-base font-medium">
              Waffle Day
            </Label>
            <p className="text-sm text-muted-foreground mb-2">
              When members should share their videos
            </p>
            <div className="grid grid-cols-7 gap-1 pt-1">
              {WEEKDAYS.map((day, index) => (
                <button
                  key={day}
                  type="button"
                  className={`
                    border rounded-md py-1.5 px-0 transition-all duration-200 text-xs
                    ${groupData.waffleDay === index 
                      ? 'bg-primary text-primary-foreground border-primary shadow-md scale-110 transform font-semibold'
                      : 'hover:border-primary/70 hover:bg-primary/10 hover:shadow'
                    }
                  `}
                  onClick={() => setGroupData({...groupData, waffleDay: index})}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Prompt Mode Selection */}
        <div className="space-y-4 mb-6">
          <div>
            <Label className="text-base font-medium">
              Prompt Mode
            </Label>
            <p className="text-sm text-muted-foreground mb-2">
              How prompts will be used in your group
            </p>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            {/* Single Prompt Mode */}
            <div 
              className={`cursor-pointer border-2 transition-all duration-300 rounded-lg ${
                groupData.promptMode === 'single' 
                  ? 'border-primary bg-background waffle-neon-border shadow-lg transform z-10' 
                  : 'border-border hover:border-primary/70 hover:shadow hover:bg-primary/5'
              }`}
              onClick={() => setGroupData({...groupData, promptMode: 'single', promptIds: []})}
            >
              <div className="p-4 flex flex-col items-center text-center">
                <div className={`h-10 w-10 rounded-full ${
                  groupData.promptMode === 'single'
                    ? 'bg-primary text-black shadow-[0_0_10px_rgba(255,215,0,0.5)]'
                    : 'bg-primary/10 text-primary'
                } flex items-center justify-center mb-2 transition-all duration-300`}>
                  <Target className={`h-5 w-5 ${
                    groupData.promptMode === 'single' ? 'scale-110' : ''
                  }`} />
                </div>
                <h3 className={`font-medium ${groupData.promptMode === 'single' ? 'text-primary font-semibold' : ''}`}>Use one</h3>
                <p className={`text-xs ${groupData.promptMode === 'single' ? 'text-primary/70' : 'text-muted-foreground'}`}>prompt weekly</p>
              </div>
            </div>

            {/* Rotate Prompts Mode */}
            <div 
              className={`cursor-pointer border-2 transition-all duration-300 rounded-lg ${
                groupData.promptMode === 'rotate' 
                  ? 'border-primary bg-background waffle-neon-border shadow-lg transform z-10' 
                  : 'border-border hover:border-primary/70 hover:shadow hover:bg-primary/5'
              }`}
              onClick={() => setGroupData({...groupData, promptMode: 'rotate', promptIds: []})}
            >
              <div className="p-4 flex flex-col items-center text-center">
                <div className={`h-10 w-10 rounded-full ${
                  groupData.promptMode === 'rotate'
                    ? 'bg-primary text-black shadow-[0_0_10px_rgba(255,215,0,0.5)]'
                    : 'bg-primary/10 text-primary'
                } flex items-center justify-center mb-2 transition-all duration-300`}>
                  <RotateCw className={`h-5 w-5 ${
                    groupData.promptMode === 'rotate' ? 'scale-110' : ''
                  }`} />
                </div>
                <h3 className={`font-medium ${groupData.promptMode === 'rotate' ? 'text-primary font-semibold' : ''}`}>Rotate</h3>
                <p className={`text-xs ${groupData.promptMode === 'rotate' ? 'text-primary/70' : 'text-muted-foreground'}`}>from selected prompts</p>
              </div>
            </div>

            {/* Random Prompt Mode */}
            <div 
              className={`cursor-pointer border-2 transition-all duration-300 rounded-lg ${
                groupData.promptMode === 'random' 
                  ? 'border-primary bg-background waffle-neon-border shadow-lg transform z-10' 
                  : 'border-border hover:border-primary/70 hover:shadow hover:bg-primary/5'
              }`}
              onClick={() => setGroupData({...groupData, promptMode: 'random', promptIds: []})}
            >
              <div className="p-4 flex flex-col items-center text-center">
                <div className={`h-10 w-10 rounded-full ${
                  groupData.promptMode === 'random'
                    ? 'bg-primary text-black shadow-[0_0_10px_rgba(255,215,0,0.5)]'
                    : 'bg-primary/10 text-primary'
                } flex items-center justify-center mb-2 transition-all duration-300`}>
                  <Dice1 className={`h-5 w-5 ${
                    groupData.promptMode === 'random' ? 'scale-110' : ''
                  }`} />
                </div>
                <h3 className={`font-medium ${groupData.promptMode === 'random' ? 'text-primary font-semibold' : ''}`}>Random</h3>
                <p className={`text-xs ${groupData.promptMode === 'random' ? 'text-primary/70' : 'text-muted-foreground'}`}>each week</p>
              </div>
            </div>

            {/* First Waffler Mode */}
            <div 
              className={`cursor-pointer border-2 transition-all duration-300 rounded-lg ${
                groupData.promptMode === 'firstWaffler' 
                  ? 'border-primary bg-background waffle-neon-border shadow-lg transform z-10' 
                  : 'border-border hover:border-primary/70 hover:shadow hover:bg-primary/5'
              }`}
              onClick={() => setGroupData({...groupData, promptMode: 'firstWaffler', promptIds: []})}
            >
              <div className="p-4 flex flex-col items-center text-center">
                <div className={`h-10 w-10 rounded-full ${
                  groupData.promptMode === 'firstWaffler'
                    ? 'bg-primary text-black shadow-[0_0_10px_rgba(255,215,0,0.5)]'
                    : 'bg-primary/10 text-primary'
                } flex items-center justify-center mb-2 transition-all duration-300`}>
                  <Trophy className={`h-5 w-5 ${
                    groupData.promptMode === 'firstWaffler' ? 'scale-110' : ''
                  }`} />
                </div>
                <h3 className={`font-medium ${groupData.promptMode === 'firstWaffler' ? 'text-primary font-semibold' : ''}`}>First waffler</h3>
                <p className={`text-xs ${groupData.promptMode === 'firstWaffler' ? 'text-primary/70' : 'text-muted-foreground'}`}>picks</p>
              </div>
            </div>
          </div>
        </div>

        {/* Prompt Selection (if applicable) */}
        {(groupData.promptMode === 'single' || groupData.promptMode === 'rotate') && (
          <div className="space-y-4 mb-6">
            <div>
              <Label className="text-base font-medium">
                {groupData.promptMode === 'single' ? 'Select a Prompt' : 'Select Prompts to Rotate'}
              </Label>
              <p className="text-sm text-muted-foreground mb-2">
                {groupData.promptMode === 'single' 
                  ? 'This prompt will be used every week'
                  : 'Your group will rotate through these prompts'}
              </p>
            </div>

            {isLoadingPrompts ? (
              <div className="text-center py-4">
                <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Loading prompts...</p>
              </div>
            ) : prompts.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-sm text-muted-foreground">No prompts available</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 pb-2">
                {prompts.map((prompt) => (
                  <div 
                    key={prompt.id}
                    className={`cursor-pointer border-2 transition-all duration-300 rounded-lg ${
                      groupData.promptIds.includes(prompt.id) 
                        ? 'border-primary bg-background waffle-neon-border shadow-lg transform z-10' 
                        : 'border-border hover:border-primary/70 hover:shadow hover:bg-primary/5'
                    }`}
                    onClick={(e) => togglePrompt(e, prompt.id)}
                  >
                    <div className="p-4 flex flex-col items-center text-center">
                      <div className={`h-10 w-10 rounded-full ${
                        groupData.promptIds.includes(prompt.id)
                          ? 'bg-primary text-black shadow-[0_0_10px_rgba(255,215,0,0.5)]'
                          : 'bg-primary/10 text-primary'
                      } flex items-center justify-center mb-2 transition-all duration-300`}>
                        {prompt.name.includes("Rose") && (
                          <Flower2 className={`h-5 w-5 ${
                            groupData.promptIds.includes(prompt.id) ? 'scale-110' : ''
                          }`} />
                        )}
                        {(prompt.name.includes("High") || prompt.name.includes("Highlight")) && (
                          <TrendingUp className={`h-5 w-5 ${
                            groupData.promptIds.includes(prompt.id) ? 'scale-110' : ''
                          }`} />
                        )}
                        {prompt.name.includes("Low") && (
                          <TrendingDown className={`h-5 w-5 ${
                            groupData.promptIds.includes(prompt.id) ? 'scale-110' : ''
                          }`} />
                        )}
                        {prompt.name.includes("Sweet") && (
                          <Candy className={`h-5 w-5 ${
                            groupData.promptIds.includes(prompt.id) ? 'scale-110' : ''
                          }`} />
                        )}
                        {prompt.name.includes("Win") && (
                          <Trophy className={`h-5 w-5 ${
                            groupData.promptIds.includes(prompt.id) ? 'scale-110' : ''
                          }`} />
                        )}
                        {prompt.name.includes("Grateful") && (
                          <Heart className={`h-5 w-5 ${
                            groupData.promptIds.includes(prompt.id) ? 'scale-110' : ''
                          }`} />
                        )}
                        {prompt.name.includes("Learned") && (
                          <Lightbulb className={`h-5 w-5 ${
                            groupData.promptIds.includes(prompt.id) ? 'scale-110' : ''
                          }`} />
                        )}
                        {!prompt.name.includes("Rose") && 
                         !prompt.name.includes("High") && 
                         !prompt.name.includes("Highlight") && 
                         !prompt.name.includes("Low") && 
                         !prompt.name.includes("Sweet") && 
                         !prompt.name.includes("Win") && 
                         !prompt.name.includes("Grateful") && 
                         !prompt.name.includes("Learned") && (
                          <MessageSquare className={`h-5 w-5 ${
                            groupData.promptIds.includes(prompt.id) ? 'scale-110' : ''
                          }`} />
                        )}
                      </div>
                      
                      <h3 className={`font-medium ${groupData.promptIds.includes(prompt.id) ? 'text-primary font-semibold' : ''}`}>
                        {Array.isArray(prompt.name.split('/')) && prompt.name.split('/').length > 1 
                          ? prompt.name.split('/')[0] 
                          : prompt.name}
                      </h3>
                      
                      <p className={`text-xs ${groupData.promptIds.includes(prompt.id) ? 'text-primary/70' : 'text-muted-foreground'}`}>
                        {Array.isArray(prompt.sections) && prompt.sections.length > 0 
                          ? prompt.sections[0].split(' ')[0]
                          : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Privacy Setting */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <Label className="text-base font-medium">
              Private Group
            </Label>
            <p className="text-xs text-muted-foreground">
              Only people with invite link can join
            </p>
          </div>
          <Switch 
            checked={groupData.isPrivate} 
            onCheckedChange={(checked) => setGroupData({...groupData, isPrivate: checked})}
          />
        </div>
      </div>

      {/* Footer with action button */}
      <div className="sticky bottom-0 left-0 right-0 bg-background border-t pt-4 pb-4 px-4 mt-4 flex justify-end z-10">
        <Button 
          onClick={createGroup}
          disabled={createMutation.isPending}
          className="px-6"
        >
          {createMutation.isPending ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              Creating...
            </>
          ) : "Create Group"}
        </Button>
      </div>
    </div>
  );
}