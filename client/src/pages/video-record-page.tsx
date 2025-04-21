import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import RecordingFlow from '@/components/video/recording-flow';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import { Group, Prompt } from '@shared/schema';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { PageLayout } from '@/components/layout/page-layout';

// Promise return type for async wrapper
type AsyncReturnType<T extends (...args: any) => Promise<any>> = 
  T extends (...args: any) => Promise<infer R> ? R : any;

// Type definitions
type PromptSection = {
  id: string;
  name: string;
  emoji: string;
  description?: string;
};

/**
 * VideoRecordPage - Handles the video recording flow
 */
export default function VideoRecordPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const parsedId = parseInt(id || '0');
  
  console.log('VideoRecordPage: Using group ID:', parsedId);
  
  // Fetch the group data
  const { 
    data: group, 
    isLoading: isLoadingGroup 
  } = useQuery<Group>({
    queryKey: ['/api/groups', parsedId],
    enabled: !!parsedId
  });
  
  // Fetch the prompt data once we have the group
  const { 
    data: prompt, 
    isLoading: isLoadingPrompt 
  } = useQuery<Prompt>({
    queryKey: ['/api/prompts', group?.currentPromptId],
    enabled: !!group?.currentPromptId
  });
  
  // Video upload mutation
  const { mutate: submitVideo } = useMutation({
    mutationFn: async (sectionData: any[]) => {
      const formData = new FormData();
      
      // Add metadata
      formData.append('data', JSON.stringify({
        groupId: parsedId,
        promptId: group?.currentPromptId,
        sections: sectionData.map(section => ({
          sectionId: section.sectionId
        }))
      }));
      
      // Add section videos
      sectionData.forEach((section, index) => {
        if (section.blob) {
          formData.append('sections', section.blob, `section-${index}.webm`);
        }
      });
      
      // Submit to API
      const res = await fetch('/api/videos', {
        method: 'POST',
        body: formData
      });
      
      if (!res.ok) throw new Error('Failed to upload video');
      return await res.json();
    },
    onSuccess: () => {
      // Refresh data
      queryClient.invalidateQueries({ queryKey: ['/api/groups', parsedId, 'videos'] });
      queryClient.invalidateQueries({ queryKey: ['/api/groups', parsedId] });
      
      toast({
        title: 'Video uploaded successfully',
        description: 'Your waffle has been posted to the group'
      });
      
      // Go back to group
      setLocation(`/group/${parsedId}?tab=videos`);
    },
    onError: (error) => {
      console.error('Error submitting video:', error);
      toast({
        title: 'Failed to upload video',
        description: 'Please try again later',
        variant: 'destructive'
      });
    }
  });
  
  // Parse prompt sections
  const getPromptSections = (prompt: Prompt): PromptSection[] => {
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
      default:
        return [
          { id: 'response', name: prompt.name, emoji: '📹', description: 'Share your thoughts' }
        ];
    }
  };
  
  // Handle going back to group page
  const handleClose = () => {
    setLocation(`/group/${parsedId}`);
  };
  
  // Loading state
  if (isLoadingGroup || isLoadingPrompt) {
    return (
      <PageLayout>
        <div className="fixed inset-0 flex items-center justify-center bg-black">
          <Loader2 className="h-10 w-10 animate-spin" style={{ color: '#FFEA00' }} />
        </div>
      </PageLayout>
    );
  }
  
  // Error state or invalid data
  if (!group || !prompt) {
    return (
      <PageLayout>
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-black p-4 text-center">
          <h2 className="text-2xl font-bold mb-4" style={{ color: '#FFEA00' }}>
            Could not load recording
          </h2>
          <p className="text-gray-400 mb-8">
            We couldn't load the recording flow or find the group.
          </p>
          <button
            onClick={() => setLocation('/')}
            className="flex items-center gap-2 px-6 py-3 rounded-full"
            style={{ backgroundColor: '#FFEA00', color: 'black' }}
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Groups
          </button>
        </div>
      </PageLayout>
    );
  }
  
  // Render recording flow
  return (
    <RecordingFlow
      groupId={parsedId}
      groupName={group.name}
      promptId={group.currentPromptId || 0}
      promptName={prompt.name}
      promptSections={getPromptSections(prompt)}
      onClose={handleClose}
      onSubmit={async (data: any[]) => {
        return new Promise<void>((resolve, reject) => {
          try {
            submitVideo(data);
            resolve();
          } catch (error) {
            reject(error);
          }
        });
      }}
    />
  );
}