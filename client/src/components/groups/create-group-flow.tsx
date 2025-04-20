/**
 * Multi-step Group Creation Flow
 * 
 * A mobile-optimized, step-by-step flow for creating new Waffle Groups
 * with intuitive panel-based selection interfaces.
 */

import React, { useState } from "react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Check, ChevronLeft, ChevronRight, Target, RotateCw, Dice1, Trophy, X } from "lucide-react";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Prompt } from "@shared/schema";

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
  const [step, setStep] = useState(1);
  const [groupData, setGroupData] = useState<GroupData>({
    name: "",
    waffleDay: -1,
    promptMode: "single",
    promptIds: [],
    isPrivate: true,
  });

  // Fetch available prompts
  const { data: prompts = [], isLoading: isLoadingPrompts } = useQuery<Prompt[]>({
    queryKey: ['/api/prompts'],
    // Only fetch prompts when needed in step 3
    enabled: step === 3 && (groupData.promptMode === "single" || groupData.promptMode === "rotate")
  });
  
  // Add debug log when prompts load
  React.useEffect(() => {
    if (prompts.length > 0) {
      console.log("Prompts loaded successfully:", prompts);
    }
  }, [prompts]);

  // Create group mutation
  const createMutation = useMutation({
    mutationFn: async (data: GroupData) => {
      const response = await apiRequest("POST", "/api/groups", data);
      return await response.json();
    },
    onSuccess: (newGroup) => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ 
        title: "Group created",
        description: "Your new waffle group is ready"
      });
      onClose();
      // Redirecting to the home page instead of group page (which doesn't exist yet)
      navigate('/');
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

  // Continue to next step
  const nextStep = () => {
    // Validation before proceeding
    if (step === 1) {
      if (!groupData.name.trim()) {
        toast({
          title: "Group name required",
          description: "Please enter a name for your group",
          variant: "destructive"
        });
        return;
      }
      if (groupData.waffleDay < 0) {
        toast({
          title: "Select a Waffle Day",
          description: "Please select a day of the week",
          variant: "destructive"
        });
        return;
      }
    }

    // For step 3, only validate if mode requires prompt selection
    if (step === 3 && (groupData.promptMode === "single" || groupData.promptMode === "rotate")) {
      const minPrompts = groupData.promptMode === "single" ? 1 : 2;
      if (groupData.promptIds.length < minPrompts) {
        toast({
          title: `Select ${minPrompts === 1 ? "a prompt" : "multiple prompts"}`,
          description: `Please select at least ${minPrompts} ${minPrompts === 1 ? "prompt" : "prompts"}`,
          variant: "destructive"
        });
        return;
      }
    }

    setStep(step + 1);
  };

  // Go back to previous step
  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      onClose();
    }
  };

  // Toggle prompt selection
  const togglePrompt = (promptId: number) => {
    if (groupData.promptMode === "single") {
      // Single mode - replace the selection
      setGroupData({
        ...groupData,
        promptIds: [promptId]
      });
    } else {
      // Rotate mode - toggle the selection
      const newPromptIds = groupData.promptIds.includes(promptId)
        ? groupData.promptIds.filter(id => id !== promptId)
        : [...groupData.promptIds, promptId];
      
      setGroupData({
        ...groupData,
        promptIds: newPromptIds
      });
    }
  };

  // Create the group
  const createGroup = () => {
    console.log("Creating group with data:", groupData);
    createMutation.mutate(groupData);
  };

  // Render step content
  const renderStepContent = () => {
    switch (step) {
      case 1: // Group Name & Waffle Day
        return (
          <div className="space-y-5 w-full">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-base font-medium">
                Group Name
              </Label>
              <Input 
                id="name"
                value={groupData.name} 
                onChange={(e) => setGroupData({...groupData, name: e.target.value})}
                placeholder="Enter group name"
                className="h-12 text-base"
              />
            </div>

            <div className="space-y-3">
              <Label className="text-base font-medium">
                Waffle Day
              </Label>
              <p className="text-sm text-muted-foreground">
                Which day of the week is for sharing videos?
              </p>
              <div className="grid grid-cols-7 gap-1 pt-1">
                {WEEKDAYS.map((day, index) => (
                  <button
                    key={day}
                    type="button"
                    className={`
                      border rounded-md py-2 transition-all duration-200
                      ${groupData.waffleDay === index 
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'hover:border-primary/50 hover:bg-primary/5'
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
        );

      case 2: // Prompt Mode Selection
        return (
          <div className="space-y-4 w-full">
            <h2 className="text-xl font-semibold">Choose Prompt Mode</h2>
            
            <div className="grid grid-cols-2 gap-3">
              {/* Single Prompt Mode */}
              <div 
                className={`cursor-pointer border-2 transition-all hover:border-primary/70 hover:shadow rounded-lg ${
                  groupData.promptMode === 'single' ? 'border-primary shadow-md' : 'border-border'
                }`}
                onClick={() => setGroupData({...groupData, promptMode: 'single', promptIds: []})}
              >
                <div className="p-4 flex flex-col items-center text-center">
                  <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <Target className="h-6 w-6" />
                  </div>
                  <h3 className="font-medium">Use one</h3>
                  <p className="text-sm text-muted-foreground">prompt weekly</p>
                </div>
              </div>

              {/* Rotate Prompts Mode */}
              <div 
                className={`cursor-pointer border-2 transition-all hover:border-primary/70 hover:shadow rounded-lg ${
                  groupData.promptMode === 'rotate' ? 'border-primary shadow-md' : 'border-border'
                }`}
                onClick={() => setGroupData({...groupData, promptMode: 'rotate', promptIds: []})}
              >
                <div className="p-4 flex flex-col items-center text-center">
                  <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <RotateCw className="h-6 w-6" />
                  </div>
                  <h3 className="font-medium">Rotate</h3>
                  <p className="text-sm text-muted-foreground">from selected prompts</p>
                </div>
              </div>

              {/* Random Prompt Mode */}
              <div 
                className={`cursor-pointer border-2 transition-all hover:border-primary/70 hover:shadow rounded-lg ${
                  groupData.promptMode === 'random' ? 'border-primary shadow-md' : 'border-border'
                }`}
                onClick={() => setGroupData({...groupData, promptMode: 'random', promptIds: []})}
              >
                <div className="p-4 flex flex-col items-center text-center">
                  <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <Dice1 className="h-6 w-6" />
                  </div>
                  <h3 className="font-medium">Random</h3>
                  <p className="text-sm text-muted-foreground">each week</p>
                </div>
              </div>

              {/* First Waffler Mode */}
              <div 
                className={`cursor-pointer border-2 transition-all hover:border-primary/70 hover:shadow rounded-lg ${
                  groupData.promptMode === 'firstWaffler' ? 'border-primary shadow-md' : 'border-border'
                }`}
                onClick={() => setGroupData({...groupData, promptMode: 'firstWaffler', promptIds: []})}
              >
                <div className="p-4 flex flex-col items-center text-center">
                  <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <h3 className="font-medium">First waffler</h3>
                  <p className="text-sm text-muted-foreground">picks</p>
                </div>
              </div>
            </div>
          </div>
        );

      case 3: // Prompt Selection (if applicable)
        return (
          <div className="space-y-4 w-full">
            <h2 className="text-xl font-semibold">
              {groupData.promptMode === 'single' 
                ? 'Choose a Prompt' 
                : 'Choose Prompts to Rotate'}
            </h2>
            
            <p className="text-sm text-muted-foreground">
              {groupData.promptMode === 'single'
                ? 'Select the prompt your group will use weekly'
                : 'Select multiple prompts to rotate through'}
            </p>

            {isLoadingPrompts ? (
              <div className="text-center py-8">
                <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Loading prompts...</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pb-2">
                {(prompts as Prompt[]).map((prompt: Prompt) => (
                  <div 
                    key={prompt.id}
                    className={`cursor-pointer relative border-2 transition-all hover:border-primary/70 hover:shadow rounded-lg ${
                      groupData.promptIds.includes(prompt.id) ? 'border-primary shadow-md' : 'border-border'
                    }`}
                    onClick={() => togglePrompt(prompt.id)}
                  >
                    <div className="p-4 flex flex-col items-center text-center">
                      {groupData.promptIds.includes(prompt.id) && (
                        <div className="absolute top-2 right-2 h-6 w-6 bg-primary rounded-full text-primary-foreground flex items-center justify-center">
                          <Check className="h-4 w-4" />
                        </div>
                      )}
                      
                      {/* Simple icons matching the prompt - would be better with actual icons */}
                      <div className="mb-2 flex justify-center">
                        {prompt.name === "Rose / Thorn" && (
                          <span className="text-2xl">🌹</span>
                        )}
                        {prompt.name === "Rose/Thorn" && (
                          <span className="text-2xl">🌹</span>
                        )}
                        {prompt.name === "Highlight/Lowlight" && (
                          <span className="text-2xl">🏔️</span>
                        )}
                        {prompt.name === "High / Low" && (
                          <span className="text-2xl">🏔️</span>
                        )}
                        {prompt.name === "Sweet / Sour" && (
                          <span className="text-2xl">🍬</span>
                        )}
                        {prompt.name === "Win / Loss" && (
                          <span className="text-2xl">🏆</span>
                        )}
                        {prompt.name === "Grateful / Anxious" && (
                          <span className="text-2xl">❤️</span>
                        )}
                        {prompt.name === "What I Learned" && (
                          <span className="text-2xl">🧠</span>
                        )}
                      </div>

                      <h3 className="font-medium">{prompt.name}</h3>
                      
                      {Array.isArray(prompt.sections) && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {prompt.sections.join(' / ')}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 4: // Summary
        return (
          <div className="space-y-4 w-full">
            <h2 className="text-xl font-semibold">Confirm Group Settings</h2>
            
            <div className="rounded-lg border bg-card p-4 space-y-3">
              <div>
                <h3 className="font-medium text-sm text-muted-foreground">Group Name</h3>
                <p className="font-semibold">{groupData.name}</p>
              </div>
              
              <div>
                <h3 className="font-medium text-sm text-muted-foreground">Waffle Day</h3>
                <p className="font-semibold">{WEEKDAYS[groupData.waffleDay]}</p>
              </div>
              
              <div>
                <h3 className="font-medium text-sm text-muted-foreground">Prompt Mode</h3>
                <p className="font-semibold flex items-center gap-1.5">
                  {groupData.promptMode === 'single' && (
                    <>
                      <Target className="h-4 w-4" />
                      Use one prompt weekly
                    </>
                  )}
                  {groupData.promptMode === 'rotate' && (
                    <>
                      <RotateCw className="h-4 w-4" />
                      Rotate from selected prompts
                    </>
                  )}
                  {groupData.promptMode === 'random' && (
                    <>
                      <Dice1 className="h-4 w-4" />
                      Random each week
                    </>
                  )}
                  {groupData.promptMode === 'firstWaffler' && (
                    <>
                      <Trophy className="h-4 w-4" />
                      First waffler picks
                    </>
                  )}
                </p>
              </div>
              
              {(groupData.promptMode === 'single' || groupData.promptMode === 'rotate') && 
                groupData.promptIds.length > 0 && (
                <div>
                  <h3 className="font-medium text-sm text-muted-foreground">
                    {groupData.promptMode === 'single' ? 'Selected Prompt' : 'Selected Prompts'}
                  </h3>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {(prompts as Prompt[])
                      .filter((p: Prompt) => groupData.promptIds.includes(p.id))
                      .map((prompt: Prompt) => (
                        <div key={prompt.id} className="bg-primary/10 text-primary text-sm px-2 py-0.5 rounded-full">
                          {prompt.name}
                        </div>
                      ))
                    }
                  </div>
                </div>
              )}
            </div>
            
            <p className="text-sm text-muted-foreground">
              Your group will be private initially. You can change privacy settings after creation.
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  // Progress indicator
  const renderProgressIndicator = () => {
    return (
      <div className="flex justify-center mb-4 gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-2 rounded-full transition-all ${
              i === step ? 'w-8 bg-primary' : i < step ? 'w-4 bg-primary/60' : 'w-4 bg-primary/20'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header with close button and steps */}
      <div className="flex items-center mb-4">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={prevStep}
        >
          {step === 1 ? <X className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </Button>
        
        <div className="flex-1 text-center font-medium">
          Step {step} of 4
        </div>
        
        <div className="w-9"></div> {/* Spacer for alignment */}
      </div>
      
      {/* Progress indicator */}
      {renderProgressIndicator()}
      
      {/* Step content */}
      <div className="flex-1 flex flex-col">
        <div className="flex-1">
          {renderStepContent()}
        </div>
        
        {/* Footer with navigation buttons */}
        <div className="mt-6 flex justify-between">
          {step < 4 ? (
            <Button 
              onClick={nextStep}
              className="ml-auto"
              disabled={createMutation.isPending}
            >
              Continue
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <Button 
              onClick={createGroup}
              className="ml-auto"
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  Creating...
                </>
              ) : (
                <>
                  <Check className="mr-1 h-4 w-4" />
                  Create Group
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}