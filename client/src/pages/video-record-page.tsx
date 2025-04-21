import { useState, useEffect } from 'react';
import { useLocation, useParams, useRoute } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import RecordingFlow from '@/components/video/recording-flow';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Group, Prompt } from '@shared/schema';
import { Loader2 } from 'lucide-react';
import { PageLayout } from '@/components/layout/page-layout';

/**
 * VideoRecordPage - Handles the video recording flow
 * 
 * This page will:
 * 1. Load the group and prompt data
 * 2. Check if today is the group's waffle day
 * 3. Check if the user has already posted today
 * 4. Open the recording flow if all conditions are met
 */
export default function VideoRecordPage() {
  const { id: groupIdParam } = useParams();
  const groupId = parseInt(groupIdParam || '0');
  const [isRecordingOpen, setIsRecordingOpen] = useState(true);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Check if we need to parse the query parameters
  const [match, params] = useRoute('/group/:id/record');
  const parsedId = params?.id ? parseInt(params.id) : groupId;

  // Log for debugging
  console.log('VideoRecordPage: Route match:', match, 'params:', params, 'groupId:', groupId, 'parsedId:', parsedId);

  // Guard against invalid group ID
  if (!parsedId || isNaN(parsedId)) {
    console.log('VideoRecordPage: Invalid group ID, redirecting to home');
    setLocation('/');
    return null;
  }

  // Fetch the group
  const { data: group, isLoading: isLoadingGroup, error: groupError } = useQuery<Group>({
    queryKey: ['/api/groups', parsedId],
    enabled: !!parsedId,
  });

  // Fetch the prompt
  const { data: prompt, isLoading: isLoadingPrompt, error: promptError } = useQuery<Prompt>({
    queryKey: ['/api/prompts', group?.currentPromptId],
    enabled: !!group?.currentPromptId,
  });

  // Create sections from the prompt data
  const promptSections = prompt ? parsePromptSections(prompt) : [];

  // Submit video mutation
  const { mutate: submitVideo, isPending: isSubmitting } = useMutation({
    mutationFn: async (sectionData: any[]) => {
      // Create a form data object to upload files
      const formData = new FormData();
      
      // Add the metadata
      formData.append('data', JSON.stringify({
        groupId: parsedId,
        promptId: group?.currentPromptId,
        sections: sectionData.map(section => ({
          sectionId: section.sectionId
        }))
      }));
      
      // Add each section video file
      sectionData.forEach((section, index) => {
        if (section.blob) {
          formData.append(`sections`, section.blob, `section-${index}.webm`);
        }
      });
      
      // Submit the video to the API
      const res = await fetch('/api/videos', {
        method: 'POST',
        body: formData,
      });
      
      if (!res.ok) {
        throw new Error('Failed to upload video');
      }
      
      return await res.json();
    },
    onSuccess: () => {
      // Invalidate the group videos query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/groups', parsedId, 'videos'] });
      queryClient.invalidateQueries({ queryKey: ['/api/groups', parsedId] });
      
      toast({
        title: 'Video uploaded successfully',
        description: 'Your waffle has been posted to the group',
      });
      
      // Redirect to the group page
      setLocation(`/group/${parsedId}?tab=videos`);
    },
    onError: (error) => {
      console.error('Error submitting video:', error);
      toast({
        title: 'Failed to upload video',
        description: 'Please try again later',
        variant: 'destructive',
      });
    },
  });

  // Check if today is the waffle day for this group
  const isTodayWaffleDay = () => {
    if (!group) return false;
    const today = new Date().getDay();
    return today === group.waffleDay;
  };

  // Check if the user has already posted today
  const hasPostedToday = () => {
    // In a real app, this would check if the user has posted today using the API
    // For our demo, we'll just return false to allow posting
    return false;
  };

  // If not waffle day or user already posted, redirect back to group page
  useEffect(() => {
    if (group && !isLoadingGroup) {
      if (!isTodayWaffleDay()) {
        toast({
          title: 'Not waffle day',
          description: `Today is not ${getDayName(group.waffleDay)} (your group's waffle day)`,
          variant: 'destructive',
        });
        setLocation(`/group/${parsedId}`);
      } else if (hasPostedToday()) {
        toast({
          title: 'Already posted',
          description: 'You have already posted your waffle for today',
          variant: 'destructive',
        });
        setLocation(`/group/${parsedId}`);
      }
    }
  }, [group, isLoadingGroup, parsedId, setLocation, toast]);

  // Function to parse the prompt sections
  function parsePromptSections(prompt: Prompt): { id: string; name: string; emoji: string; description?: string }[] {
    // This is a simplified version. In a real app, we'd parse from the prompt data
    // or use a proper schema from the backend
    switch (prompt.name.toLowerCase()) {
      case 'rose/thorn':
        return [
          { id: 'rose', name: 'Rose', emoji: '🌹', description: 'Something good that happened' },
          { id: 'thorn', name: 'Thorn', emoji: '🕳️', description: 'A challenge you faced' }
        ];
      case 'high/low':
        return [
          { id: 'high', name: 'High', emoji: '⬆️', description: 'A high point of your week' },
          { id: 'low', name: 'Low', emoji: '⬇️', description: 'A low point of your week' }
        ];
      case 'grateful/looking forward':
        return [
          { id: 'grateful', name: 'Grateful', emoji: '🙏', description: 'Something you\'re grateful for' },
          { id: 'looking-forward', name: 'Looking Forward', emoji: '👀', description: 'Something you\'re looking forward to' }
        ];
      default:
        // Default to a generic prompt with one section
        return [
          { id: 'response', name: prompt.name, emoji: '📹', description: 'Share your thoughts' }
        ];
    }
  }

  // Helper to get day name
  function getDayName(dayIndex: number): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayIndex];
  }

  // Handle close
  const handleClose = () => {
    setIsRecordingOpen(false);
    setLocation(`/group/${parsedId}`);
  };

  // Show loading state
  if (isLoadingGroup || isLoadingPrompt) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin" style={{ color: '#FFEA00' }} />
        </div>
      </PageLayout>
    );
  }

  // Show error state
  if (groupError || promptError || !group || !prompt) {
    return (
      <PageLayout>
        <div className="flex flex-col items-center justify-center min-h-screen p-4">
          <h2 className="text-2xl font-bold mb-4" style={{ color: '#FFEA00' }}>
            Oops! Something went wrong
          </h2>
          <p className="text-gray-400 mb-6">
            We couldn't load the recording flow. Please try again later.
          </p>
          <button 
            className="px-4 py-2 rounded-md bg-primary text-black"
            style={{ backgroundColor: '#FFEA00' }}
            onClick={() => setLocation(`/group/${parsedId}`)}
          >
            Back to Group
          </button>
        </div>
      </PageLayout>
    );
  }

  return (
    <>
      {isRecordingOpen && (
        <RecordingFlow
          groupId={parsedId}
          groupName={group.name}
          promptId={group.currentPromptId || 0}
          promptName={prompt.name}
          promptSections={promptSections}
          onClose={handleClose}
          onSubmit={async (data) => submitVideo(data)}
        />
      )}
    </>
  );
}