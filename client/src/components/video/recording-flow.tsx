import { useState, useRef, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { PageLayout } from '@/components/layout/page-layout';
import { ArrowLeft, Camera, Check, X, RefreshCw, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

// Types
export type PromptSection = {
  id: string;
  name: string;
  emoji: string;
  description?: string;
};

export type VideoSectionData = {
  sectionId: string;
  blob?: Blob;
  recordingUrl?: string;
  thumbnailUrl?: string;
};

type RecordingStage = 'overview' | 'recording' | 'preview';

export interface RecordingFlowProps {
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // Example recording data (would be filled from actual camera recordings)
  const [sectionData, setSectionData] = useState<VideoSectionData[]>(
    promptSections.map(section => ({
      sectionId: section.id,
      recordingUrl: undefined
    }))
  );

  // Handles submitting the recordings
  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await onSubmit(sectionData);
      toast({
        title: "Waffle submitted!",
        description: "Your waffle has been posted to the group."
      });
    } catch (error) {
      console.error("Error submitting recordings:", error);
      toast({
        title: "Submission failed",
        description: "There was an error submitting your waffle. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Main layout container
  return (
    <PageLayout>
      <div className="fixed inset-0 z-50 bg-black flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-white/10">
          <div className="flex justify-between items-center">
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-white"
              onClick={onClose}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="text-center">
              <h1 className="font-semibold text-lg" style={{ color: '#FFEA00' }}>
                {stage === 'overview' ? 'Prompt Overview' : 
                 stage === 'recording' ? promptSections[currentSectionIndex]?.name : 
                 'Preview Your Waffle'}
              </h1>
              <p className="text-xs text-gray-400">
                {groupName} • {promptName}
              </p>
            </div>
            <div className="w-8" />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto">
          {stage === 'overview' && (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <div className="mb-8">
                <Badge 
                  variant="outline" 
                  className="mb-4 text-lg px-4 py-2 border-2"
                  style={{ borderColor: '#FFEA00', color: '#FFEA00' }}
                >
                  {promptName}
                </Badge>
                <p className="text-gray-400 mb-8">
                  Record short videos for each prompt section
                </p>
                <div className="space-y-4">
                  {promptSections.map((section, index) => (
                    <div 
                      key={section.id} 
                      className="border border-white/20 p-4 rounded-lg text-left"
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className="text-xl">{section.emoji}</div>
                        <h3 className="font-semibold" style={{ color: '#FFEA00' }}>
                          {section.name}
                        </h3>
                      </div>
                      <p className="text-gray-400 text-sm">
                        {section.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <Button 
                className="px-8 py-6 mt-4 text-lg font-semibold"
                style={{ backgroundColor: '#FFEA00', color: 'black' }}
                onClick={() => setStage('recording')}
              >
                <Camera className="h-5 w-5 mr-2" />
                Start Recording
              </Button>
            </div>
          )}

          {stage === 'recording' && promptSections[currentSectionIndex] && (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <div className="mb-8 w-full">
                <div className="aspect-[9/16] bg-black/40 border border-white/10 rounded-lg mb-6 w-full flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-4xl mb-2">{promptSections[currentSectionIndex].emoji}</div>
                    <h3 className="text-xl font-bold mb-1" style={{ color: '#FFEA00' }}>
                      {promptSections[currentSectionIndex].name}
                    </h3>
                    <p className="text-gray-400 text-sm">
                      {promptSections[currentSectionIndex].description}
                    </p>
                  </div>
                </div>
                
                <div className="flex justify-center gap-4">
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-14 w-14 rounded-full border-white/20"
                    onClick={() => {
                      // In a real app, this would switch to the previous section
                      if (currentSectionIndex > 0) {
                        setCurrentSectionIndex(currentSectionIndex - 1);
                      }
                    }}
                    disabled={currentSectionIndex === 0}
                  >
                    <ArrowLeft className="h-6 w-6" style={{ color: currentSectionIndex === 0 ? 'gray' : 'white' }} />
                  </Button>
                  
                  <Button 
                    className="h-16 w-16 rounded-full"
                    style={{ backgroundColor: '#FFEA00' }}
                    onClick={() => {
                      // In a real app, this would stop recording and save the video
                      // For now, we'll simulate by setting a fake URL
                      const updatedData = [...sectionData];
                      updatedData[currentSectionIndex] = {
                        ...updatedData[currentSectionIndex],
                        recordingUrl: 'video-recorded.mp4' // Fake URL for simulation
                      };
                      setSectionData(updatedData);
                      
                      // Move to the next section or to preview if we're done
                      if (currentSectionIndex < promptSections.length - 1) {
                        setCurrentSectionIndex(currentSectionIndex + 1);
                      } else {
                        setStage('preview');
                      }
                    }}
                  >
                    <Video className="h-6 w-6" style={{ color: 'black' }} />
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="h-14 w-14 rounded-full border-white/20"
                    onClick={() => {
                      // In a real app, this would retry the current recording
                      toast({
                        title: "Retrying recording",
                        description: "Camera restarted."
                      });
                    }}
                  >
                    <RefreshCw className="h-6 w-6" style={{ color: 'white' }} />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {stage === 'preview' && (
            <div className="flex flex-col items-center h-full p-6">
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold mb-1" style={{ color: '#FFEA00' }}>
                  Ready to Share Your Waffle?
                </h2>
                <p className="text-gray-400">
                  Review your recordings before posting
                </p>
              </div>
              
              <div className="space-y-6 w-full mb-8">
                {promptSections.map((section, index) => (
                  <div key={section.id} className="border border-white/20 rounded-lg overflow-hidden">
                    <div className="p-3 border-b border-white/20 flex items-center gap-2">
                      <div className="text-xl">{section.emoji}</div>
                      <h3 className="font-semibold" style={{ color: '#FFEA00' }}>
                        {section.name}
                      </h3>
                    </div>
                    <div className="aspect-video bg-black/40 flex items-center justify-center">
                      {sectionData[index]?.recordingUrl ? (
                        <div className="text-center p-4">
                          <Check className="h-8 w-8 mx-auto mb-2" style={{ color: '#FFEA00' }} />
                          <p className="text-sm text-gray-400">Recording complete</p>
                        </div>
                      ) : (
                        <div className="text-center p-4">
                          <X className="h-8 w-8 mx-auto mb-2 text-red-500" />
                          <p className="text-sm text-gray-400">No recording</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex gap-4 w-full">
                <Button 
                  variant="outline" 
                  className="flex-1 py-6"
                  onClick={() => setStage('recording')}
                >
                  <RefreshCw className="h-5 w-5 mr-2" />
                  Retake
                </Button>
                <Button 
                  className="flex-1 py-6"
                  style={{ backgroundColor: '#FFEA00', color: 'black' }}
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                >
                  <Check className="h-5 w-5 mr-2" />
                  {isSubmitting ? 'Posting...' : 'Post Waffle!'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
}