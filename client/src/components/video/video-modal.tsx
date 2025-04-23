import { useState, useEffect } from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SimpleVideoPlayer } from "@/components/video/video-player";
import { X, ChevronLeft, ChevronRight, MessageSquare } from "lucide-react";
import { Icon, APP_ICON_COLOR } from "@/components/ui/icon";
import { formatDistanceToNow } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import CommentForm from "./comment-form";
import SectionComments from "./section-comments";

interface VideoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  videos: Array<any>;
  initialVideoIndex?: number;
  username?: string;
}

export function VideoModal({ 
  open, 
  onOpenChange,
  videos,
  initialVideoIndex = 0,
  username = "User"
}: VideoModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialVideoIndex);
  
  // Reset to initial index whenever the modal opens or videos change
  useEffect(() => {
    if (open) {
      setCurrentIndex(initialVideoIndex);
    }
  }, [open, initialVideoIndex, videos]);

  // Handle empty videos array or processing videos
  // We'll still show the modal but with appropriate messages
  
  // Check for URL parameters indicating a recent submission
  const urlParams = new URLSearchParams(window.location.search);
  const hasJustRecorded = urlParams.has('ts') || urlParams.has('refresh');
  
  // Debug logging
  console.log("Video Modal - Videos array:", videos?.length, "items");
  if (videos && videos.length > 0) {
    console.log("First video URL:", videos[0]?.videoUrl);
  }
  
  // Process videos array to ensure URLs are properly formatted
  const processedVideos = (videos || []).map(video => {
    if (!video) return null;
    
    // Don't modify the URLs - use them as-is
    let videoUrl = video.videoUrl;
    
    return {
      ...video,
      videoUrl
    };
  }).filter(Boolean);
  
  const hasVideos = processedVideos.length > 0 && !!processedVideos[0].videoUrl;
  
  // Consider a video as empty/processing if:
  // 1. There's a video entry but it has no videoUrl OR
  // 2. Server flagged it as processing OR
  // 3. We just redirected from recording page with timestamp parameters
  const isEmptyVideo = (processedVideos.length > 0 && (!processedVideos[0].videoUrl || processedVideos[0].processing)) || hasJustRecorded;
  
  // Get the current video based on the index - ensure we don't go out of bounds
  const safeIndex = Math.min(currentIndex, Math.max(0, processedVideos.length - 1));
  const currentVideo = processedVideos.length > 0 ? processedVideos[safeIndex] : null;
  
  // Format the posted date
  const postedDate = currentVideo?.postedAt ? new Date(currentVideo.postedAt) : new Date();
  const timeAgo = formatDistanceToNow(postedDate, { addSuffix: true });
  
  // Navigation functions
  const goToPrevious = () => {
    if (processedVideos.length > 1) {
      setCurrentIndex((prev) => (prev - 1 + processedVideos.length) % processedVideos.length);
    }
  };
  
  const goToNext = () => {
    if (processedVideos.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % processedVideos.length);
    }
  };

  // Fetch prompt data for the current video
  const { data: promptData } = useQuery({
    queryKey: ['/api/prompts', currentVideo?.promptId],
    queryFn: async () => {
      if (!currentVideo?.promptId) return null;
      const res = await fetch(`/api/prompts/${currentVideo.promptId}`);
      if (!res.ok) throw new Error('Failed to fetch prompt');
      return res.json();
    },
    enabled: !!currentVideo?.promptId && !!currentVideo?.id && hasVideos
  });
  
  // Get the prompt sections for comments
  const promptSections = promptData?.sections || ['Comment'];
  
  // For section-specific comments
  const [activeSection, setActiveSection] = useState<string | null>(null);
  
  // Set the first section as active when prompt data loads
  useEffect(() => {
    if (promptData?.sections?.length > 0 && !activeSection) {
      setActiveSection(promptData.sections[0]);
    }
  }, [promptData, activeSection]);
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden rounded-lg bg-black border-primary/20 max-h-[90vh]" style={{ border: '1px solid rgba(255, 234, 0, 0.2)' }}>
        <DialogHeader className="sr-only">
          <DialogTitle>Video Playback</DialogTitle>
          <DialogDescription>Watch videos shared in your group</DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col h-full overflow-hidden">
          {/* Video Section */}
          <div className="relative">
            {/* Close Button */}
            <DialogClose className="absolute right-2 top-2 z-10 rounded-full bg-black/50 p-1.5 text-white hover:bg-black/70">
              <Icon icon={X} size={18} />
            </DialogClose>
            
            {/* Video Content */}
            <div className="w-full">
              {hasVideos && currentVideo?.videoUrl ? (
                <SimpleVideoPlayer url={currentVideo.videoUrl} />
              ) : (
                <div className="aspect-video w-full flex flex-col items-center justify-center bg-black">
                  <p className="text-muted-foreground text-center mb-2" style={{ color: '#FFEA00' }}>
                    {isEmptyVideo ? "Video Processing" : "No videos available yet"}
                  </p>
                  {isEmptyVideo ? (
                    <p className="text-xs text-muted-foreground text-center max-w-md px-4">
                      Your video was uploaded but is still processing. 
                      Check back in a few minutes to see your video.
                    </p>
                  ) : !hasVideos && (
                    <p className="text-xs text-muted-foreground text-center max-w-md px-4">
                      This member hasn't uploaded any videos yet or there was an issue loading them.
                      Check back later or ask them to record a video on Waffle Day.
                    </p>
                  )}
                </div>
              )}
            </div>
            
            {/* Navigation Controls - Only show if there are multiple videos */}
            {processedVideos.length > 1 && (
              <>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="absolute left-2 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100 rounded-full bg-black/30"
                  onClick={goToPrevious}
                >
                  <Icon icon={ChevronLeft} size={24} />
                </Button>
                
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="absolute right-2 top-1/2 -translate-y-1/2 opacity-70 hover:opacity-100 rounded-full bg-black/30"
                  onClick={goToNext}
                >
                  <Icon icon={ChevronRight} size={24} />
                </Button>
                
                <div className="absolute bottom-3 left-0 right-0 flex justify-center">
                  <div className="bg-black/50 px-3 py-1 rounded-full text-xs flex gap-1.5">
                    {processedVideos.map((_, idx) => (
                      <div 
                        key={idx} 
                        className={`w-2 h-2 rounded-full ${idx === safeIndex ? 'bg-primary' : 'bg-white/30'}`}
                        style={{ backgroundColor: idx === safeIndex ? '#FFEA00' : 'rgba(255, 255, 255, 0.3)' }}
                        onClick={() => setCurrentIndex(idx)}
                      ></div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
          
          {/* Video Info */}
          <div className="p-3 bg-background border-t border-primary/20" style={{ borderColor: 'rgba(255, 234, 0, 0.2)' }}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium" style={{ color: '#FFEA00' }}>
                  {username}'s Video
                </h3>
                <p className="text-xs text-muted-foreground">{timeAgo}</p>
              </div>
              
              {processedVideos.length > 1 && (
                <div className="text-xs text-muted-foreground">
                  Video {safeIndex + 1} of {processedVideos.length}
                </div>
              )}
            </div>
            
            {currentVideo?.description && (
              <p className="mt-2 text-sm">{currentVideo.description}</p>
            )}
            
            {/* Show section tabs if we have prompt sections */}
            {promptData && promptData.sections.length > 0 && (
              <div className="mt-3 pt-2 border-t border-border">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-xs font-medium text-muted-foreground">Prompt: {promptData.name}</h4>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <MessageSquare size={12} />
                    Comments
                  </div>
                </div>
                <div className="flex overflow-x-auto gap-1 pb-1">
                  {promptData.sections.map((section: string) => (
                    <Button
                      key={section}
                      variant={activeSection === section ? "default" : "outline"}
                      size="sm"
                      className="text-xs rounded-full"
                      onClick={() => setActiveSection(section)}
                    >
                      {section}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Comments Section */}
          {currentVideo?.id && hasVideos && activeSection && (
            <div className="overflow-y-auto bg-card/50">
              {/* Only show comments for the active section */}
              <div className="p-3 max-h-[300px] overflow-y-auto">
                <div className="space-y-3">
                  {/* Comment form at the top */}
                  <CommentForm
                    videoId={currentVideo.id}
                    section={activeSection}
                    username={username}
                  />
                  
                  {/* Only show comments for the current section */}
                  <div className="mt-4">
                    {/* Using the useQuery hook directly here to get section-specific comments */}
                    <SectionComments 
                      videoId={currentVideo.id} 
                      section={activeSection}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}