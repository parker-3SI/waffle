import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
// import RecordingFlow, { PromptSection, VideoSectionData } from '@/components/video/recording-flow';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';
import { Group, Prompt } from '@shared/schema';
import { ArrowLeft, Loader2, Video, Camera, RefreshCw, StopCircle, Play, Check } from 'lucide-react';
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
          // Use the correct 'sections' field name that matches the server configuration
          formData.append('sections', section.blob, `section-${index}.webm`);
          
          // Log for debugging
          console.log(`Adding section ${index}, blob size:`, section.blob.size);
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
  
  // Recording state
  const [recordings, setRecordings] = useState<Record<string, string>>({});
  const [recordedBlobs, setRecordedBlobs] = useState<Record<string, Blob>>({});
  const [isRecording, setIsRecording] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  
  // Setup camera when entering recording stage
  useEffect(() => {
    async function setupCamera() {
      if (stage === 'recording' && !stream) {
        try {
          const mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user' },
            audio: true
          });
          
          setStream(mediaStream);
          
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
        }
      }
    }
    
    setupCamera();
    
    // Cleanup function
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stage, stream, toast]);
  
  // Check supported MIME types for MediaRecorder
  const getSupportedMimeType = () => {
    const types = [
      'video/webm',
      'video/webm;codecs=vp8',
      'video/webm;codecs=vp9',
      'video/webm;codecs=h264',
      'video/mp4',
      'video/mp4;codecs=h264'
    ];
    
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return '';
  };
  
  // Handle starting/stopping recording
  const toggleRecording = () => {
    if (isRecording) {
      // Stop recording
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
      }
    } else {
      // Start recording
      if (stream) {
        try {
          const mimeType = getSupportedMimeType();
          const options = mimeType ? { mimeType } : undefined;
          const recorder = new MediaRecorder(stream, options);
          const chunks: BlobPart[] = [];
          
          recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
              chunks.push(e.data);
            }
          };
          
          recorder.onstop = () => {
            // Default to webm, but the browser will figure out the correct format
            const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
            const url = URL.createObjectURL(blob);
            
            // Save recording for current section
            const sectionId = promptSections[currentSectionIndex].id;
            setRecordings(prev => ({ ...prev, [sectionId]: url }));
            setRecordedBlobs(prev => ({ ...prev, [sectionId]: blob }));
            
            // Clean up
            chunks.length = 0;
            setIsRecording(false);
          };
          
          // Request data every second to ensure we get data even if stop fails
          recorder.start(1000);
          mediaRecorderRef.current = recorder;
          setIsRecording(true);
        } catch (error) {
          console.error('Error starting recorder:', error);
        }
      }
    }
  };
  
  // Handle moving to next section or preview
  const handleNext = () => {
    // If we're recording, stop first
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
    }
    
    // Move to next section or preview
    if (currentSectionIndex < promptSections.length - 1) {
      setCurrentSectionIndex(currentSectionIndex + 1);
    } else {
      // Cleanup camera before going to preview
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
        setStream(null);
      }
      setStage('preview');
    }
  };
  
  // Handle submission
  const handleSubmit = () => {
    const sectionData: VideoSectionData[] = promptSections.map(section => ({
      sectionId: section.id,
      blob: recordedBlobs[section.id],
      recordingUrl: recordings[section.id]
    }));
    
    submitVideo(sectionData);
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
  
  // Generate prompt sections data after we have the prompt data
  const promptSections = getPromptSections(prompt);
  const currentSection = promptSections[currentSectionIndex];
    
  return (
    <PageLayout>
      <div className="fixed inset-0 bg-black flex flex-col">
        {/* Header - Always visible at top */}
        <div className="p-4 border-b border-white/10 z-10 bg-black">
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
        
        {/* Content - Scrollable area below fixed header */}
        <div className="overflow-auto p-4 flex-1 flex flex-col">
          {stage === 'overview' && (
            <div className="flex flex-col h-full">
              {/* Top content */}
              <div className="text-center w-full">
                <h2 className="text-xl font-bold mb-2" style={{ color: '#FFEA00' }}>
                  {prompt.name}
                </h2>
                
                <div className="space-y-3 mb-4 w-full">
                  {promptSections.map((section, index) => (
                    <div key={index} className="border border-white/20 p-3 rounded-lg text-left">
                      <div className="flex items-center mb-1">
                        <span className="text-xl mr-2">{section.emoji}</span>
                        <h3 className="text-base font-semibold" style={{ color: '#FFEA00' }}>
                          {section.name}
                        </h3>
                      </div>
                      <p className="text-gray-400 text-xs">{section.description}</p>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Fixed bottom button */}
              <div className="w-full mt-auto mb-4 flex justify-center sticky bottom-0">
                <Button
                  onClick={() => setStage('recording')}
                  className="px-8 py-4 text-base font-bold w-full max-w-xs"
                  style={{ backgroundColor: '#FFEA00', color: 'black' }}
                >
                  <Camera className="h-5 w-5 mr-2" />
                  Start Recording
                </Button>
              </div>
            </div>
          )}
          
          {stage === 'recording' && (
            <div className="flex flex-col h-full">
              {/* Section info */}
              <div className="text-center mb-2">
                <span className="text-2xl block mb-1">{currentSection.emoji}</span>
                <h3 className="text-lg font-bold mb-1" style={{ color: '#FFEA00' }}>
                  {currentSection.name}
                </h3>
                <p className="text-gray-400 text-xs">{currentSection.description}</p>
              </div>
              
              {/* Camera preview - reduced height to ensure controls fit on screen */}
              <div className="bg-black/30 border border-white/10 w-full rounded-lg overflow-hidden relative" 
                   style={{ aspectRatio: '9/16', maxHeight: '40vh' }}>
                {!stream ? (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin" style={{ color: '#FFEA00' }} />
                    <p className="text-gray-400 absolute mt-14 text-sm">Accessing camera...</p>
                  </div>
                ) : (
                  <>
                    <video 
                      ref={videoRef} 
                      autoPlay 
                      playsInline
                      muted={!isRecording} 
                      className="w-full h-full object-cover"
                    />
                    {isRecording && (
                      <div className="absolute top-2 right-2 flex items-center bg-red-500 rounded-full px-2 py-1">
                        <div className="h-2 w-2 rounded-full bg-white animate-pulse mr-1" />
                        <span className="text-white text-xs">REC</span>
                      </div>
                    )}
                  </>
                )}
              </div>
              
              {/* Control buttons - sticky at bottom */}
              <div className="flex justify-center gap-4 w-full mt-auto mb-4 sticky bottom-0 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (currentSectionIndex > 0) {
                      setCurrentSectionIndex(currentSectionIndex - 1);
                    }
                  }}
                  disabled={currentSectionIndex === 0 || isRecording}
                  className="h-16 w-16 rounded-full"
                >
                  <ArrowLeft className="h-7 w-7" />
                </Button>
                
                <Button
                  onClick={toggleRecording}
                  className="h-20 w-20 rounded-full"
                  style={{ 
                    backgroundColor: isRecording ? 'white' : '#FFEA00', 
                    color: isRecording ? 'red' : 'black' 
                  }}
                  disabled={!stream}
                >
                  {isRecording ? (
                    <StopCircle className="h-10 w-10" />
                  ) : (
                    <Camera className="h-10 w-10" />
                  )}
                </Button>
                
                <Button
                  variant="outline"
                  onClick={handleNext}
                  disabled={isRecording || !recordings[currentSection.id]}
                  className="h-16 w-16 rounded-full"
                >
                  {currentSectionIndex < promptSections.length - 1 ? (
                    <Play className="h-7 w-7 ml-1" />
                  ) : (
                    <Check className="h-7 w-7" />
                  )}
                </Button>
              </div>
            </div>
          )}
          
          {stage === 'preview' && (
            <div className="h-full flex flex-col">
              <div className="text-center mb-4">
                <h2 className="text-xl font-bold" style={{ color: '#FFEA00' }}>
                  Ready to Submit?
                </h2>
                <p className="text-xs text-gray-400">Review your recordings</p>
              </div>
              
              <div className="mb-6 w-full">
                {promptSections.map((section, index) => (
                  <div key={index} className="mb-3 border border-white/20 rounded-lg overflow-hidden">
                    <div className="p-2 border-b border-white/20 flex items-center">
                      <span className="text-lg mr-1">{section.emoji}</span>
                      <h3 className="text-sm font-semibold" style={{ color: '#FFEA00' }}>
                        {section.name}
                      </h3>
                    </div>
                    <div className="bg-black/20">
                      {recordings[section.id] ? (
                        <video 
                          src={recordings[section.id]} 
                          className="w-full h-full aspect-video object-cover" 
                          controls
                          playsInline
                        />
                      ) : (
                        <div className="flex items-center justify-center aspect-video p-3 text-center text-gray-400">
                          <p className="text-xs">No recording</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex gap-3 w-full sticky bottom-0 mb-2 mt-auto">
                <Button
                  variant="outline"
                  onClick={() => setStage('recording')}
                  className="flex-1 py-3"
                >
                  <RefreshCw className="h-4 w-4 mr-1" />
                  Retake
                </Button>
                
                <Button
                  onClick={handleSubmit}
                  className="flex-1 py-3"
                  style={{ backgroundColor: '#FFEA00', color: 'black' }}
                  disabled={Object.keys(recordedBlobs).length < promptSections.length}
                >
                  <Check className="h-4 w-4 mr-1" />
                  Post Waffle
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
}