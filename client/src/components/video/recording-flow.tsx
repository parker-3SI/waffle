import { useState, useRef, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, RefreshCw, Check, Camera, Mic, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

// Types
type PromptSection = {
  id: string;
  name: string;
  emoji: string;
  description?: string;
};

type RecordingStage = 'overview' | 'recording' | 'preview';

type VideoSectionData = {
  sectionId: string;
  blob?: Blob;
  recordingUrl?: string;
  thumbnailUrl?: string;
};

interface RecordingFlowProps {
  groupId: number;
  groupName: string;
  promptId: number;
  promptName: string;
  promptSections: PromptSection[];
  onClose: () => void;
  onSubmit: (sectionData: VideoSectionData[]) => Promise<void>;
}

export default function RecordingFlow({
  groupId,
  groupName,
  promptId,
  promptName,
  promptSections,
  onClose,
  onSubmit
}: RecordingFlowProps) {
  const [stage, setStage] = useState<RecordingStage>('overview');
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [hasRecordingPermission, setHasRecordingPermission] = useState<boolean | null>(null);
  const [sectionData, setSectionData] = useState<VideoSectionData[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  // Initialize section data
  useEffect(() => {
    setSectionData(promptSections.map(section => ({
      sectionId: section.id,
      blob: undefined,
      recordingUrl: undefined,
      thumbnailUrl: undefined
    })));
  }, [promptSections]);

  // Request camera permissions
  const requestCameraPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        }, 
        audio: true 
      });
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasRecordingPermission(true);
    } catch (err) {
      console.error('Error accessing camera:', err);
      setHasRecordingPermission(false);
      toast({
        title: 'Camera access denied',
        description: 'Please enable camera access to record your waffle',
        variant: 'destructive'
      });
    }
  };

  // Start recording
  const startRecording = () => {
    if (!streamRef.current) return;
    
    chunksRef.current = [];
    const mediaRecorder = new MediaRecorder(streamRef.current);
    
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        chunksRef.current.push(e.data);
      }
    };
    
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      
      // Update the section data
      const currentSection = promptSections[currentSectionIndex];
      const updatedSectionData = [...sectionData];
      updatedSectionData[currentSectionIndex] = {
        sectionId: currentSection.id,
        blob,
        recordingUrl: url,
        // In a real app, we would generate an actual thumbnail here
        thumbnailUrl: url
      };
      
      setSectionData(updatedSectionData);
      chunksRef.current = [];
    };
    
    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();
    setIsRecording(true);
    
    // Auto-stop after 30 seconds (for demo purposes)
    setTimeout(() => {
      if (mediaRecorder.state === 'recording') {
        stopRecording();
      }
    }, 30000);
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Retake current section
  const retakeSection = () => {
    // Reset the current section data
    const updatedSectionData = [...sectionData];
    updatedSectionData[currentSectionIndex] = {
      sectionId: promptSections[currentSectionIndex].id,
      blob: undefined,
      recordingUrl: undefined,
      thumbnailUrl: undefined
    };
    
    setSectionData(updatedSectionData);
    
    // Release the previous URL to free memory
    if (sectionData[currentSectionIndex].recordingUrl) {
      URL.revokeObjectURL(sectionData[currentSectionIndex].recordingUrl);
    }
  };

  // Move to next section
  const moveToNextSection = () => {
    if (currentSectionIndex < promptSections.length - 1) {
      setCurrentSectionIndex(currentSectionIndex + 1);
    } else {
      // All sections recorded, go to preview
      setStage('preview');
    }
  };

  // Handle submit
  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    try {
      // Close media stream before submitting
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      await onSubmit(sectionData);
      
      toast({
        title: 'Waffle submitted!',
        description: 'Your video has been posted to the group'
      });
      
      // Redirect to the group page
      setLocation(`/group/${groupId}`);
    } catch (error) {
      console.error('Error submitting video:', error);
      toast({
        title: 'Error submitting video',
        description: 'Please try again',
        variant: 'destructive'
      });
      setIsSubmitting(false);
    }
  };

  // Clean up on unmount
  useEffect(() => {
    return () => {
      // Clean up stream tracks
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      // Clean up object URLs
      sectionData.forEach(section => {
        if (section.recordingUrl) {
          URL.revokeObjectURL(section.recordingUrl);
        }
      });
    };
  }, [sectionData]);

  // Render the current stage
  const renderStage = () => {
    switch (stage) {
      case 'overview':
        return renderOverviewStage();
      case 'recording':
        return renderRecordingStage();
      case 'preview':
        return renderPreviewStage();
      default:
        return null;
    }
  };

  // Render Prompt Overview Stage
  const renderOverviewStage = () => {
    return (
      <div className="flex flex-col h-full">
        <div className="flex-1 flex flex-col items-center justify-center px-4 space-y-8">
          <div className="text-center space-y-4">
            <h2 className="text-2xl font-bold" style={{ color: '#FFEA00' }}>
              Today's Waffle Prompt
            </h2>
            <h3 className="text-xl" style={{ color: '#FFEA00' }}>
              {promptName}
            </h3>
          </div>
          
          <div className="w-full max-w-md space-y-4">
            {promptSections.map((section, idx) => (
              <div 
                key={section.id} 
                className="bg-black rounded-lg border-2 p-4"
                style={{ borderColor: 'rgba(255, 234, 0, 0.5)' }}
              >
                <div className="flex items-center space-x-3">
                  <div className="text-2xl">{section.emoji}</div>
                  <div>
                    <h4 className="font-semibold" style={{ color: '#FFEA00' }}>{section.name}</h4>
                    {section.description && (
                      <p className="text-sm text-gray-400">{section.description}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-center text-sm text-gray-400 max-w-md">
            <p>You'll record each section separately. Take your time and have fun!</p>
          </div>
        </div>
        
        <div className="p-4 space-y-4">
          <Button 
            className="w-full bg-primary text-black hover:bg-primary/90 border-2 py-6 text-lg font-semibold"
            style={{ backgroundColor: '#FFEA00', borderColor: '#FFEA00' }}
            onClick={() => {
              requestCameraPermission().then(() => {
                setStage('recording');
              });
            }}
          >
            Get Started
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full border-primary/50 text-primary hover:bg-primary/10"
            style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
            onClick={onClose}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  };

  // Render Recording Stage
  const renderRecordingStage = () => {
    const currentSection = promptSections[currentSectionIndex];
    const currentRecording = sectionData[currentSectionIndex];
    const hasRecordedCurrentSection = !!currentRecording.recordingUrl;
    
    return (
      <div className="flex flex-col h-full">
        <div className="bg-black p-4 flex items-center justify-between">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => {
              if (currentSectionIndex > 0) {
                setCurrentSectionIndex(currentSectionIndex - 1);
              } else {
                setStage('overview');
              }
            }}
          >
            <ArrowLeft className="h-5 w-5" style={{ color: '#FFEA00' }} />
          </Button>
          
          <div className="flex items-center space-x-2">
            <span className="text-lg" style={{ color: '#FFEA00' }}>
              {currentSection.emoji} {currentSection.name}
            </span>
            <Badge className="bg-gray-800 text-xs">
              {currentSectionIndex + 1}/{promptSections.length}
            </Badge>
          </div>
          
          <div className="w-8"></div> {/* Spacer to balance the header */}
        </div>
        
        <div className="flex-1 flex flex-col items-center justify-center bg-black">
          {hasRecordingPermission === false ? (
            <div className="text-center p-4">
              <div className="flex flex-col items-center justify-center space-y-4">
                <div className="rounded-full bg-yellow-900/30 p-4">
                  <Camera className="h-8 w-8" style={{ color: '#FFEA00' }} />
                </div>
                <h3 className="text-lg font-semibold" style={{ color: '#FFEA00' }}>Camera Access Required</h3>
                <p className="text-sm text-gray-400 max-w-xs">
                  Please enable camera access in your browser settings to record your waffle.
                </p>
                <Button 
                  className="mt-4"
                  variant="outline"
                  style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
                  onClick={requestCameraPermission}
                >
                  Try Again
                </Button>
              </div>
            </div>
          ) : hasRecordedCurrentSection ? (
            // Show the recorded video
            <div className="w-full h-full bg-black flex items-center justify-center">
              <video 
                ref={videoRef}
                src={currentRecording.recordingUrl} 
                className="max-h-full max-w-full"
                controls
                autoPlay
                playsInline
                muted
              />
            </div>
          ) : (
            // Show the camera preview
            <div className="w-full h-full bg-black flex items-center justify-center relative">
              <video 
                ref={videoRef}
                className="max-h-full max-w-full"
                autoPlay 
                playsInline 
                muted
              />
              
              {isRecording && (
                <div className="absolute top-4 right-4 flex items-center space-x-2 bg-black/70 rounded-full px-3 py-1">
                  <div className="h-3 w-3 rounded-full bg-red-500 animate-pulse"></div>
                  <span className="text-sm text-white">Recording</span>
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className="p-4 bg-black space-y-4">
          {hasRecordedCurrentSection ? (
            <div className="flex space-x-4">
              <Button 
                variant="outline" 
                className="flex-1 border-2 border-primary/70 text-primary"
                style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
                onClick={retakeSection}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Retake
              </Button>
              
              <Button 
                className="flex-1 bg-primary text-black hover:bg-primary/90 border-2"
                style={{ backgroundColor: '#FFEA00', borderColor: '#FFEA00' }}
                onClick={moveToNextSection}
              >
                <Check className="h-4 w-4 mr-2" />
                {currentSectionIndex < promptSections.length - 1 ? 'Next Section' : 'Preview All'}
              </Button>
            </div>
          ) : (
            <div className="flex justify-center">
              {!isRecording ? (
                <Button 
                  className="h-16 w-16 rounded-full bg-red-500 hover:bg-red-600 p-0 flex items-center justify-center"
                  onClick={startRecording}
                >
                  <div className="h-6 w-6 rounded-sm bg-white"></div>
                </Button>
              ) : (
                <Button 
                  className="h-16 w-16 rounded-full bg-red-500 hover:bg-red-600 p-0 flex items-center justify-center"
                  onClick={stopRecording}
                >
                  <X className="h-8 w-8 text-white" />
                </Button>
              )}
            </div>
          )}
          
          <div className="text-center text-xs text-gray-500">
            {hasRecordedCurrentSection ? 
              "Review your recording and continue when you're ready" : 
              isRecording ? 
                "Tap to stop recording" : 
                "Tap the button to start recording"
            }
          </div>
        </div>
      </div>
    );
  };

  // Render Preview Stage
  const renderPreviewStage = () => {
    const allSectionsRecorded = sectionData.every(section => !!section.recordingUrl);
    
    return (
      <div className="flex flex-col h-full">
        <div className="bg-black p-4 flex items-center justify-between">
          <Button 
            variant="ghost" 
            size="icon"
            onClick={() => {
              setCurrentSectionIndex(promptSections.length - 1);
              setStage('recording');
            }}
          >
            <ArrowLeft className="h-5 w-5" style={{ color: '#FFEA00' }} />
          </Button>
          
          <h2 className="text-lg font-semibold" style={{ color: '#FFEA00' }}>Preview Waffle</h2>
          
          <div className="w-8"></div> {/* Spacer to balance the header */}
        </div>
        
        <div className="flex-1 bg-black p-4 overflow-auto">
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <h3 style={{ color: '#FFEA00' }}>{groupName}</h3>
              <p className="text-sm text-gray-400">{promptName}</p>
            </div>
            
            <div className="space-y-4">
              {promptSections.map((section, idx) => (
                <div 
                  key={section.id} 
                  className="border-2 rounded-lg overflow-hidden"
                  style={{ borderColor: 'rgba(255, 234, 0, 0.5)' }}
                >
                  <div className="flex items-center justify-between bg-black p-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">{section.emoji}</span>
                      <span style={{ color: '#FFEA00' }}>{section.name}</span>
                    </div>
                    
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="text-xs"
                      style={{ color: '#FFEA00' }}
                      onClick={() => {
                        setCurrentSectionIndex(idx);
                        setStage('recording');
                      }}
                    >
                      Re-record
                    </Button>
                  </div>
                  
                  <div className="aspect-video bg-black">
                    {sectionData[idx].recordingUrl ? (
                      <video 
                        src={sectionData[idx].recordingUrl}
                        className="w-full h-full object-cover"
                        controls
                        playsInline
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <p className="text-gray-500">Section not recorded</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="p-4 bg-black space-y-4">
          <Button 
            className="w-full bg-primary text-black hover:bg-primary/90 border-2 py-6 text-lg font-semibold"
            style={{ backgroundColor: '#FFEA00', borderColor: '#FFEA00' }}
            disabled={!allSectionsRecorded || isSubmitting}
            onClick={handleSubmit}
          >
            {isSubmitting ? 'Submitting...' : '✅ Submit My Waffle'}
          </Button>
          
          <Button 
            variant="outline" 
            className="w-full border-primary/50 text-primary hover:bg-primary/10"
            style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)' }}
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black flex flex-col z-50">
      {renderStage()}
    </div>
  );
}