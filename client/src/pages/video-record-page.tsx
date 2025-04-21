import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
// import RecordingFlow, { PromptSection, VideoSectionData } from '@/components/video/recording-flow';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import { Group, Prompt } from '@shared/schema';
import { ArrowLeft, Loader2, Video, Camera } from 'lucide-react';
import { PageLayout } from '@/components/layout/page-layout';
import { Button } from '@/components/ui/button';

// Temporary local type definitions until we resolve the import issue
type PromptSection = {
  id: string;
  name: string;
  emoji: string;
  description?: string;
};

type VideoSectionData = {
  sectionId: string;
  blob?: Blob;
  recordingUrl?: string;
  thumbnailUrl?: string;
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
  
  // Fetch the specific group by ID
  const { 
    data: group, 
    isLoading: isLoadingGroup,
    error: groupError
  } = useQuery<Group>({
    queryKey: [`/api/groups/${parsedId}`],
    enabled: !!parsedId
  });
  
  console.log("Got group data:", group, "Loading:", isLoadingGroup, "Error:", groupError);
  
  // Fetch the prompt data once we have the group
  const { 
    data: prompt, 
    isLoading: isLoadingPrompt,
    error: promptError
  } = useQuery<Prompt>({
    queryKey: [`/api/prompts/${group?.currentPromptId}`],
    enabled: !!group?.currentPromptId
  });
  
  console.log("Got prompt data:", prompt, "Loading:", isLoadingPrompt, "Error:", promptError);
  
  // Video upload mutation
  const { mutate: submitVideo } = useMutation({
    mutationFn: async (sectionData: VideoSectionData[]) => {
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
      queryClient.invalidateQueries({ queryKey: [`/api/groups/${parsedId}/videos`] });
      queryClient.invalidateQueries({ queryKey: [`/api/groups/${parsedId}`] });
      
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
  
  // Create simple staged record flow - declare hooks at the top level
  const [stage, setStage] = useState<'overview' | 'recording' | 'preview'>('overview');
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  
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
  
  // Generate prompt sections data after we have the prompt data
  const promptSections = getPromptSections(prompt);
  const currentSection = promptSections[currentSectionIndex];
    
  return (
    <PageLayout>
      <div className="fixed inset-0 bg-black flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-white/10">
          <div className="flex justify-between items-center">
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-white"
              onClick={handleClose}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="text-center">
              <h1 className="font-semibold text-lg" style={{ color: '#FFEA00' }}>
                {stage === 'overview' ? 'Prompt Overview' : 
                 stage === 'recording' ? currentSection?.name : 
                 'Preview Your Waffle'}
              </h1>
              <p className="text-xs text-gray-400">
                {group.name} • {prompt.name}
              </p>
            </div>
            <div className="w-8" />
          </div>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {stage === 'overview' && (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <h2 className="text-2xl font-bold mb-6" style={{ color: '#FFEA00' }}>
                {prompt.name}
              </h2>
              
              <div className="space-y-4 mb-8 w-full max-w-md">
                {promptSections.map((section, index) => (
                  <div key={index} className="border border-white/20 p-4 rounded-lg text-left">
                    <div className="flex items-center mb-2">
                      <span className="text-2xl mr-2">{section.emoji}</span>
                      <h3 className="text-lg font-semibold" style={{ color: '#FFEA00' }}>
                        {section.name}
                      </h3>
                    </div>
                    <p className="text-gray-400 text-sm">{section.description}</p>
                  </div>
                ))}
              </div>
              
              <Button
                onClick={() => setStage('recording')}
                className="px-6 py-3 text-lg font-bold"
                style={{ backgroundColor: '#FFEA00', color: 'black' }}
              >
                <Camera className="h-5 w-5 mr-2" />
                Start Recording
              </Button>
            </div>
          )}
          
          {stage === 'recording' && (
            <div className="h-full flex flex-col items-center justify-center">
              <div className="mb-8 text-center">
                <span className="text-4xl block mb-4">{currentSection.emoji}</span>
                <h3 className="text-2xl font-bold mb-2" style={{ color: '#FFEA00' }}>
                  {currentSection.name}
                </h3>
                <p className="text-gray-400">{currentSection.description}</p>
              </div>
              
              <div className="aspect-video bg-black/30 border border-white/10 w-full max-w-md rounded-lg mb-8 flex items-center justify-center">
                <Video className="h-12 w-12 opacity-50" />
              </div>
              
              <div className="flex gap-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (currentSectionIndex > 0) {
                      setCurrentSectionIndex(currentSectionIndex - 1);
                    }
                  }}
                  disabled={currentSectionIndex === 0}
                  className="h-12 w-12 rounded-full"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                
                <Button
                  onClick={() => {
                    if (currentSectionIndex < promptSections.length - 1) {
                      setCurrentSectionIndex(currentSectionIndex + 1);
                    } else {
                      setStage('preview');
                    }
                  }}
                  className="h-14 w-14 rounded-full"
                  style={{ backgroundColor: '#FFEA00', color: 'black' }}
                >
                  <Camera className="h-6 w-6" />
                </Button>
              </div>
            </div>
          )}
          
          {stage === 'preview' && (
            <div className="h-full flex flex-col items-center">
              <h2 className="text-2xl font-bold mb-6" style={{ color: '#FFEA00' }}>
                Ready to Submit?
              </h2>
              
              <div className="mb-8 w-full max-w-md">
                {promptSections.map((section, index) => (
                  <div key={index} className="mb-4 border border-white/20 rounded-lg overflow-hidden">
                    <div className="p-3 border-b border-white/20">
                      <h3 className="font-semibold" style={{ color: '#FFEA00' }}>
                        {section.emoji} {section.name}
                      </h3>
                    </div>
                    <div className="p-4 bg-black/20 text-center text-gray-400">
                      Recording preview
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex gap-4 w-full max-w-md">
                <Button
                  variant="outline"
                  onClick={() => setStage('recording')}
                  className="flex-1"
                >
                  Record Again
                </Button>
                
                <Button
                  onClick={handleClose}
                  className="flex-1"
                  style={{ backgroundColor: '#FFEA00', color: 'black' }}
                >
                  Submit Waffle
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
}