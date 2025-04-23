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
import { X } from "lucide-react";
import { Icon, APP_ICON_COLOR } from "@/components/ui/icon";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import SimpleVideoLayout from "./simple-video-layout";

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
    
    // Add debug info
    console.log(`Processing video ID ${video.id} with URL: ${video.videoUrl}`);
    
    return {
      ...video,
      videoUrl
    };
  }).filter(Boolean);
  
  // Log all available videos for debugging
  if (processedVideos.length > 0) {
    console.log("All available videos:", processedVideos.map(v => ({ id: v.id, url: v.videoUrl })));
  }
  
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
  
  // Map videos to sections based on their index and timestamp
  // This works for any prompt that has multiple sections
  const prepareSectionVideos = () => {
    // First, ensure we have videos and sections to map
    if (!processedVideos.length || !promptSections.length) {
      console.log("Video section mapping - No videos or sections available");
      return [];
    }
    
    // If we have exactly the same number of videos as sections
    if (processedVideos.length === promptSections.length) {
      console.log("Video section mapping - Using exact section-to-video mapping");
      
      // Sort videos by postedAt timestamp to ensure proper order
      const sortedVideos = [...processedVideos].sort((a, b) => {
        const dateA = new Date(a.postedAt).getTime();
        const dateB = new Date(b.postedAt).getTime();
        return dateA - dateB;
      });
      
      console.log("Sorted videos by timestamp:", 
        sortedVideos.map(v => ({ id: v.id, time: new Date(v.postedAt).toISOString() })));
      
      return sortedVideos.map(video => video.videoUrl);
    } 
    // If we have multiple videos but not exactly matching sections
    else if (processedVideos.length > 1) {
      console.log("Video section mapping - Multiple videos available");
      
      // Sort videos by postedAt timestamp (oldest first)
      const sortedVideos = [...processedVideos].sort((a, b) => {
        const dateA = new Date(a.postedAt).getTime();
        const dateB = new Date(b.postedAt).getTime();
        return dateA - dateB;
      });
      
      // Map videos to sections (up to available videos)
      const mappedUrls = promptSections.map((_: string, index: number) => {
        if (index < sortedVideos.length) {
          return sortedVideos[index].videoUrl;
        }
        // If we run out of videos, use the last available one
        return sortedVideos[sortedVideos.length - 1].videoUrl;
      });
      
      console.log("Mapped section videos:", mappedUrls);
      return mappedUrls;
    }
    
    // Fallback: just use the current video for all sections
    console.log("Video section mapping - Fallback to single video for all sections");
    return promptSections.map(() => currentVideo?.videoUrl);
  };
  
  // Set the first section as active when prompt data loads
  useEffect(() => {
    if (promptData?.sections?.length > 0 && !activeSection) {
      setActiveSection(promptData.sections[0]);
    }
    
    // Debug the video sections
    if (promptData?.sections && processedVideos.length > 0) {
      console.log("Available videos for sections:", processedVideos.length);
      console.log("Number of prompt sections:", promptData.sections.length);
    }
  }, [promptData, activeSection, processedVideos]);
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl w-[95vw] p-0 overflow-hidden rounded-lg bg-black border-primary/20 max-h-[90vh]" style={{ border: '1px solid rgba(255, 234, 0, 0.2)' }}>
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
            
            {/* Video Content with Sections and Comments All in One View */}
            <div className="w-full h-[80vh] overflow-y-auto p-4">
              {hasVideos && currentVideo?.videoUrl ? (
                <div>
                  {/* Combine prompt data with the video */}
                  <SimpleVideoLayout 
                    video={{
                      ...currentVideo,
                      prompt: promptData,
                      sectionVideos: prepareSectionVideos()
                    }}
                    username={username}
                  />
                </div>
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
          </div>
          
          {/* Video navigation removed for cleaner mobile-first design */}
        </div>
      </DialogContent>
    </Dialog>
  );
}