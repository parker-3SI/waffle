import { useState, useEffect, useRef } from "react";
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, Loader2 } from "lucide-react";
import { Icon, APP_ICON_COLOR } from "@/components/ui/icon";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import VideoLayout from "./video-layout"; // Use the full VideoLayout component
import SimpleVideoLayout from "./simple-video-layout";
import { mapCaliseGroupVideos, mapVideosBySection } from "./utils";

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
  const queryClient = useQueryClient();
  const [currentIndex, setCurrentIndex] = useState(initialVideoIndex);
  const [isPolling, setIsPolling] = useState(false);
  const pollingTimerRef = useRef<number | null>(null);
  
  // Reset to initial index whenever the modal opens or videos change
  useEffect(() => {
    if (open) {
      setCurrentIndex(initialVideoIndex);
    }
  }, [open, initialVideoIndex, videos]);
  
  // Setup polling for video processing status when modal opens
  useEffect(() => {
    // Clear any existing timers when component unmounts or modal closes
    const clearPolling = () => {
      if (pollingTimerRef.current) {
        window.clearInterval(pollingTimerRef.current);
        pollingTimerRef.current = null;
        setIsPolling(false);
      }
    };
    
    // Start polling if the modal is open and we have processing videos
    if (open && videos && videos.some(v => v.processing === true)) {
      console.log("Starting polling for video processing status...");
      setIsPolling(true);
      
      // Poll every 5 seconds
      pollingTimerRef.current = window.setInterval(() => {
        console.log("Polling for video updates...");
        // Invalidate all video-related queries to get fresh data
        queryClient.invalidateQueries({ queryKey: ['/api/videos'] });
        queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
        
        // Check if we should stop polling (no more processing videos)
        const hasProcessingVideos = videos.some(v => v.processing === true);
        if (!hasProcessingVideos) {
          console.log("All videos processed, stopping polling");
          clearPolling();
        }
      }, 5000); // Poll every 5 seconds
    }
    
    // Cleanup when component unmounts or modal closes
    return clearPolling;
  }, [open, videos, queryClient]);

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
  
  // Enhanced section video preparation
  const prepareSectionVideos = () => {
    // Handle no videos
    if (!processedVideos.length) {
      console.log("Video mapping: No videos available");
      return [];
    }
    
    console.log("PREPARING SECTION VIDEOS");
    
    // CRITICAL: We must use ALL videos, including those with test-user prefix
    // The second videos we need are sometimes in different formats, need both
    const videosToUse = processedVideos;
    
    // If we have no prompt sections defined, just return all videos
    if (!promptData?.sections?.length) {
      return videosToUse.map(v => v.videoUrl);
    }
    
    // Get all video URLs
    const videoUrls = videosToUse.map(v => v.videoUrl);
    
    // Special handling for Calise group - if this is group 19 with issues
    if (currentVideo?.groupId === 19 || videoUrls.some(url => url.includes('group-19'))) {
      // Map the videos using our special calise mapper
      const caliseVideos = mapCaliseGroupVideos(videoUrls);
      if (caliseVideos && caliseVideos.length >= promptData.sections.length) {
        console.log("USING CALISE MAPPER: Different URLs for each section", caliseVideos);
        return caliseVideos;
      }
    }
    
    // Use our improved section mapping for regular videos
    return mapVideosBySection(videoUrls, promptData.sections);
  };
  
  // Set the first section as active when prompt data loads
  // Also preload all videos so they're immediately available when clicking through sections
  useEffect(() => {
    if (promptData?.sections?.length > 0 && !activeSection) {
      setActiveSection(promptData.sections[0]);
    }
    
    // Debug the video sections
    if (promptData?.sections && processedVideos.length > 0) {
      console.log("Available videos for sections:", processedVideos.length);
      console.log("Number of prompt sections:", promptData.sections.length);
      
      // Immediately prepare and preload all section videos when prompt data is available
      const preloadVideos = async () => {
        // Get the section videos
        const sectionVideos = prepareSectionVideos();
        console.log("Section video URLs to preload:", sectionVideos);
        
        // Clear any existing preload elements
        document.querySelectorAll('.waffle-preload-video').forEach(el => el.remove());
        document.querySelectorAll('link[rel="preload"][as="video"].waffle-preload').forEach(el => el.remove());
        
        // Preload all videos immediately
        sectionVideos.forEach((url, index) => {
          if (url && typeof url === 'string' && !url.includes('test-user')) {
            try {
              // 1. Add preload link to head
              const preloadLink = document.createElement('link');
              preloadLink.rel = 'preload';
              preloadLink.href = url;
              preloadLink.as = 'video';
              preloadLink.className = 'waffle-preload';
              document.head.appendChild(preloadLink);
              
              // 2. Create hidden video element to start loading the content
              const preloadVideo = document.createElement('video');
              preloadVideo.style.cssText = 'position: absolute; visibility: hidden; width: 1px; height: 1px;';
              preloadVideo.setAttribute('preload', 'auto');
              preloadVideo.className = 'waffle-preload-video';
              preloadVideo.src = url;
              
              // Optional: load some of the video data
              preloadVideo.load();
              
              // Add to DOM to start loading
              document.body.appendChild(preloadVideo);
              
              console.log(`Preloading section ${index} video: ${url}`);
            } catch (err) {
              console.error("Error preloading video:", err);
            }
          }
        });
      };
      
      // Execute preloading immediately
      preloadVideos();
    }
    
    // Cleanup function to remove preload elements when component unmounts
    return () => {
      document.querySelectorAll('.waffle-preload-video').forEach(el => el.remove());
      document.querySelectorAll('link[rel="preload"][as="video"].waffle-preload').forEach(el => el.remove());
    };
  }, [promptData, activeSection, processedVideos]);
  
  // Store the prepared section videos for stable reference
  const sectionVideos = promptData?.sections ? prepareSectionVideos() : [];
  
  // Force render after videos are loaded using a delay
  const [videosReady, setVideosReady] = useState(false);
  
  // Force videos to load when modal opens - WITH MULTIPLE FALLBACK METHODS
  useEffect(() => {
    if (open && hasVideos && promptData?.sections && sectionVideos.length > 0) {
      // First force videos to load via multiple methods
      const preloadAllVideos = async () => {
        try {
          console.log("STARTING AGGRESSIVE VIDEO PRELOADING with multiple methods");
          setVideosReady(false);  // Reset the ready state
          
          // METHOD 1: Use fetch API to load videos into browser cache
          const fetchPromises = sectionVideos.map(async (url) => {
            if (url && !url.includes('test-user')) {
              try {
                // Fetch the video to force browser to cache it
                const response = await fetch(url, { method: 'GET' });
                const blob = await response.blob();
                console.log(`METHOD 1: Preloaded video ${url} with fetch, size: ${blob.size} bytes`);
                return true;
              } catch (e) {
                console.warn(`Error preloading video with fetch: ${url}`, e);
                return false;
              }
            }
            return false;
          });
          
          // METHOD 2: Use XMLHttpRequest to load videos
          const xhrPromises = sectionVideos.map(async (url) => {
            if (url && !url.includes('test-user')) {
              return new Promise((resolve) => {
                try {
                  const xhr = new XMLHttpRequest();
                  xhr.open('GET', url, true);
                  xhr.responseType = 'blob';
                  
                  xhr.onload = () => {
                    if (xhr.status === 200) {
                      console.log(`METHOD 2: Preloaded video ${url} with XHR, size: ${xhr.response.size} bytes`);
                      resolve(true);
                    } else {
                      console.warn(`XHR failed for ${url} with status: ${xhr.status}`);
                      resolve(false);
                    }
                  };
                  
                  xhr.onerror = () => {
                    console.warn(`XHR error for ${url}`);
                    resolve(false);
                  };
                  
                  xhr.send();
                } catch (e) {
                  console.warn(`Error setting up XHR for ${url}:`, e);
                  resolve(false);
                }
              });
            }
            return Promise.resolve(false);
          });
          
          // METHOD 3: Use hidden video elements to prebuffer
          sectionVideos.forEach((url, i) => {
            if (url && !url.includes('test-user')) {
              try {
                // Create hidden video element
                const videoEl = document.createElement('video');
                videoEl.style.cssText = 'position: absolute; visibility: hidden; width: 1px; height: 1px;';
                videoEl.setAttribute('preload', 'auto');
                videoEl.className = `waffle-preload-video-${i}`;
                videoEl.src = url;
                videoEl.muted = true;
                
                // Load some data and immediately pause
                videoEl.load();
                videoEl.play().then(() => {
                  console.log(`METHOD 3: Started prebuffering video ${url}`);
                  setTimeout(() => videoEl.pause(), 200);
                }).catch(err => {
                  console.warn(`METHOD 3: Error playing preload video ${url}:`, err);
                });
                
                // Add to DOM to start loading
                document.body.appendChild(videoEl);
              } catch (err) {
                console.error(`METHOD 3: Error with preload video element ${url}:`, err);
              }
            }
          });
          
          // Wait for fetch and XHR preloads to complete in parallel
          await Promise.all([
            Promise.all(fetchPromises),
            Promise.all(xhrPromises)
          ]);
          
          // Mark videos as ready immediately
          setVideosReady(true);
          console.log("VIDEOS ARE READY FOR IMMEDIATE DISPLAY!");
          
          // Clean up hidden video elements after a delay
          setTimeout(() => {
            sectionVideos.forEach((_, i) => {
              const el = document.querySelector(`.waffle-preload-video-${i}`);
              if (el) {
                el.remove();
              }
            });
          }, 5000);  // Keep preloading for 5 seconds
        } catch (error) {
          console.error("Error during aggressive video preloading:", error);
          // Still mark as ready to avoid blocking the UI
          setVideosReady(true);
        }
      };
      
      preloadAllVideos();
    } else if (!open) {
      // Reset state when modal closes
      setVideosReady(false);
      
      // Clean up any leftover preload elements
      document.querySelectorAll('.waffle-preload-video').forEach(el => el.remove());
      document.querySelectorAll('[class^="waffle-preload-video-"]').forEach(el => el.remove());
      document.querySelectorAll('link[rel="preload"][as="video"].waffle-preload').forEach(el => el.remove());
    }
  }, [open, promptData, hasVideos, sectionVideos]);
  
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
              {hasVideos && currentVideo?.videoUrl && videosReady ? (
                <div>
                  {/* Combine prompt data with the video */}
                  <VideoLayout 
                    video={{
                      ...currentVideo,
                      prompt: promptData,
                      sectionVideos: sectionVideos
                    }}
                    username={username}
                    priorityLoad={true} // Always prioritize loading in the modal
                  />
                </div>
              ) : hasVideos && currentVideo?.videoUrl ? (
                <div className="aspect-video w-full flex flex-col items-center justify-center bg-black">
                  <img 
                    src="/waffle-logo.png" 
                    alt="Waffle Logo" 
                    className="h-12 w-12 mb-4 animate-[spin_5s_linear_infinite]" 
                    style={{ filter: "invert(1) brightness(1.7)" }}
                  />
                  <p className="text-muted-foreground text-center mb-2" style={{ color: '#FFEA00' }}>
                    Loading videos...
                  </p>
                </div>
              ) : (
                <div className="aspect-video w-full flex flex-col items-center justify-center bg-black">
                  {isEmptyVideo ? (
                    <>
                      <div className="mb-3">
                        <img 
                          src="/waffle-logo.png" 
                          alt="Waffle Logo" 
                          className="h-12 w-12 animate-[spin_5s_linear_infinite]" 
                          style={{ filter: "invert(1) brightness(1.7)" }}
                        />
                      </div>
                      <p className="text-muted-foreground text-center mb-2" style={{ color: '#FFEA00' }}>
                        Making Waffle
                      </p>
                      <p className="text-xs text-muted-foreground text-center max-w-md px-4">
                        Your video was uploaded but is still processing. 
                        We'll automatically show it here when it's ready.
                      </p>
                      {isPolling && (
                        <p className="text-[10px] text-muted-foreground/50 mt-2">
                          Automatically checking for updates...
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-muted-foreground text-center mb-2" style={{ color: '#FFEA00' }}>
                        No videos available yet
                      </p>
                      <p className="text-xs text-muted-foreground text-center max-w-md px-4">
                        This member hasn't uploaded any videos yet or there was an issue loading them.
                        Check back later or ask them to record a video on Waffle Day.
                      </p>
                    </>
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