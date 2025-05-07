import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { Loader2, Video as VideoIcon, AlertTriangle } from "lucide-react";
import { useQuery } from '@tanstack/react-query';
import CommentForm from './comment-form';
import CommentItem from './comment-item';
import { useIsMobile } from '@/hooks/use-mobile';

// Helper function to determine if a video URL is likely to work
// Filters out known problematic formats
function isWorkingVideo(url: string): boolean {
  // Test-user videos often fail to load
  if (url && url.includes('test-user')) {
    console.log(`Skipping problematic test-user video: ${url}`);
    return false;
  }
  return true;
}

// Helper function to find an alternate video if the primary one is problematic
function findAlternateVideo(urls: string[], currentIndex: number): string {
  console.log(`Finding alternate for index ${currentIndex} from ${urls.length} videos`);
  
  // Search for first non-test-user video
  const goodVideo = urls.find(url => !url.includes('test-user'));
  if (goodVideo) {
    console.log(`Found alternate video: ${goodVideo}`);
    return goodVideo;
  }
  
  // If all are test-user, just return the original one and let error handling take over
  console.log(`No alternate found, using original: ${urls[currentIndex] || ''}`);
  return urls[currentIndex] || '';
}

interface SimpleVideoLayoutProps {
  video: any;
  username: string;
}

interface Comment {
  id: number;
  videoId: number;
  userId: number;
  section: string;
  text: string;
  createdAt: string;
  username: string;
}

export default function SimpleVideoLayout({ video, username }: SimpleVideoLayoutProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [activeVideoSectionIndex, setActiveVideoSectionIndex] = useState<number | null>(null);
  // Add state to track video section URLs
  const [sectionVideoUrls, setSectionVideoUrls] = useState<string[]>([]);
  const isMobile = useIsMobile();
  
  const postedDate = video.postedAt ? new Date(video.postedAt) : new Date();
  const timeAgo = formatDistanceToNow(postedDate, { addSuffix: true });
  
  const isProcessing = video.processing || !video.videoUrl;
  
  // Process the videos on component mount - improved implementation with eager loading and caching
  useEffect(() => {
    if (video && video.prompt?.sections) {
      const sectionsCount = video.prompt.sections.length;
      
      // Always use the provided sectionVideos directly from the parent component
      if (video.sectionVideos && video.sectionVideos.length > 0) {
        console.log("Using pre-mapped videos for sections:", video.sectionVideos);
        
        // Build an array with the right length
        const mappedVideos = [];
        for (let i = 0; i < sectionsCount; i++) {
          // For each section, use the corresponding video URL if available,
          // otherwise repeat the first good video URL we have
          mappedVideos[i] = video.sectionVideos[i] || video.sectionVideos[0];
        }
        
        // Set the section video URLs state
        setSectionVideoUrls(mappedVideos);
        
        // Create placeholder video elements to force immediate loading
        const videoElementsContainer = document.createElement('div');
        videoElementsContainer.style.cssText = 'position: absolute; width: 1px; height: 1px; overflow: hidden;';
        videoElementsContainer.className = 'simple-video-preloaders';
        document.body.appendChild(videoElementsContainer);
        
        // Create and load videos for each section
        mappedVideos.forEach((url, index) => {
          if (url && !url.includes('test-user')) {
            try {
              // Create a real video element to actually start loading the video data
              const videoEl = document.createElement('video');
              videoEl.style.cssText = 'width: 1px; height: 1px;';
              videoEl.id = `preload-video-${index}`;
              videoEl.muted = true; // Must be muted to autoplay
              videoEl.playsInline = true;
              videoEl.preload = 'auto'; // Load as much as possible
              videoEl.src = url;
              videoEl.dataset.section = index.toString();
              
              // Force the browser to actually load the video
              const playPromise = videoEl.play();
              if (playPromise !== undefined) {
                playPromise
                  .then(() => {
                    // Video started playing - pause it but keep it loaded
                    setTimeout(() => {
                      videoEl.pause();
                      console.log(`Preloaded video for section ${index}`);
                    }, 300);
                  })
                  .catch(err => {
                    console.warn(`Couldn't autoplay preload video (this is normal):`, err);
                  });
              }
              
              // Add to container
              videoElementsContainer.appendChild(videoEl);
              
              console.log(`Preloading video ${index} with URL: ${url}`);
            } catch (e) {
              console.warn(`Error preloading video ${index}:`, e);
            }
          }
        });
      } else {
        // Fallback to using the main video for all sections
        console.log("Fallback to main video for all sections");
        setSectionVideoUrls(new Array(sectionsCount).fill(video.videoUrl));
      }
    }
    
    // Cleanup function
    return () => {
      // Remove any preload links we created
      document.querySelectorAll('.simple-video-preloaders').forEach(el => {
        if (el && el.parentNode) {
          el.parentNode.removeChild(el);
        }
      });
    };
  }, [video]);
  
  console.log("Video prompt sections:", video.prompt?.sections);
  console.log("Section video URLs:", sectionVideoUrls);
  
  // Fetch comments for this video
  const { data: allComments = [] } = useQuery<Comment[]>({
    queryKey: [`/api/videos/${video.id}/comments`],
    queryFn: async () => {
      const res = await fetch(`/api/videos/${video.id}/comments`);
      if (!res.ok) throw new Error('Failed to fetch comments');
      return res.json();
    },
    enabled: !!video.id
  });
  
  // Stop all other videos when playing a new video
  const playVideo = (sectionIndex: number) => {
    // First pause any currently playing videos
    document.querySelectorAll('video').forEach(vid => {
      if (vid !== videoRef.current) {
        vid.pause();
      }
    });
    
    setActiveVideoSectionIndex(sectionIndex);
    
    // Play the current video if it's not already playing
    if (videoRef.current && videoRef.current.paused) {
      videoRef.current.play().catch(err => {
        console.error('Error playing video:', err);
      });
    }
  };
  
  // Group comments by section
  const commentsBySection: Record<string, Comment[]> = {};
  
  if (video.prompt?.sections) {
    video.prompt.sections.forEach((section: string) => {
      commentsBySection[section] = allComments.filter(comment => comment.section === section);
    });
  }
  
  return (
    <div className={`space-y-6 ${isMobile ? 'pb-20' : ''}`}>
      <Card className="overflow-hidden waffle-card shadow-md">
        <CardHeader className="p-2 pt-3 pb-2 space-y-0">
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm truncate" style={{ color: '#FFEA00' }}>{video.username || "User"}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              {timeAgo}
            </div>
          </div>
        </CardHeader>
      </Card>
      
      {/* Prompt Name Header */}
      {video.prompt?.name && (
        <div className="py-2 px-4 bg-primary/10 rounded-lg my-4">
          <h2 className="font-bold text-center" style={{ color: '#FFEA00' }}>
            {video.prompt.name}
          </h2>
        </div>
      )}
      
      {/* Video sections displayed top to bottom on one page */}
      {video.prompt?.sections && video.prompt.sections.length > 0 ? (
        <div className="space-y-8">
          {video.prompt.sections.map((section: string, index: number) => (
            <div key={section} className="space-y-4">
              {/* Section Title */}
              <h3 className="text-lg font-semibold py-2 px-4 bg-primary/5 rounded-lg" style={{ color: '#FFEA00' }}>
                {section}
              </h3>
              
              {/* Video Element for this section */}
              <div className="aspect-video w-full relative">
                {isProcessing ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-center p-4">
                    <Loader2 className="h-8 w-8 animate-spin mb-2" style={{ color: '#FFEA00' }} />
                    <p className="text-sm">Processing your video...</p>
                  </div>
                ) : !video.videoUrl ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-center p-4">
                    <AlertTriangle className="h-8 w-8 mb-2" style={{ color: '#FFEA00' }} />
                    <p className="text-sm">Video unavailable</p>
                  </div>
                ) : (
                  <div className="relative">
                    <video 
                      // Use section video URLs from state - with better indexes
                      // Skip test-user videos, they often don't work
                      src={isWorkingVideo(sectionVideoUrls[index] || video.videoUrl) ? 
                          (sectionVideoUrls[index] || video.videoUrl) : 
                          findAlternateVideo(sectionVideoUrls, index)}
                      onLoadStart={() => {
                        console.log("Loading video for section", section, "index", index, "URL:", 
                          sectionVideoUrls[index] || video.videoUrl);
                      }} 
                      controls 
                      className="w-full h-full object-contain bg-black"
                      poster="/placeholder-video.jpg"
                      playsInline
                      controlsList="nodownload"
                      onError={(e) => {
                        console.error("Video playback error for section", section, "index", index);
                        
                        // Try to show a nice error UI
                        const videoEl = e.target as HTMLVideoElement;
                        const parent = videoEl.parentElement;
                        
                        if (parent) {
                          // Create error message overlay
                          const errorDiv = document.createElement('div');
                          errorDiv.className = 'absolute inset-0 flex flex-col items-center justify-center bg-black/80';
                          errorDiv.innerHTML = `
                            <div style="color: #FFEA00; margin-bottom: 12px;">
                              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
                                <path d="M12 9v4"></path>
                                <path d="M12 17h.01"></path>
                              </svg>
                            </div>
                            <p style="color: white; font-weight: 500; font-size: 14px;">Video unavailable</p>
                          `;
                          parent.appendChild(errorDiv);
                        }
                      }}
                      key={`section-video-${index}-${sectionVideoUrls[index] || 'default'}`}
                      webkit-playsinline="true"
                      preload="metadata"
                      // When this video plays, pause all others
                      onPlay={(e) => {
                        document.querySelectorAll('video').forEach(vid => {
                          if (vid !== e.target) {
                            vid.pause();
                          }
                        });
                      }}
                    />
                  </div>
                )}
              </div>
              
              {/* Comments for this section */}
              <div className="rounded-lg p-4 bg-card">
                <CommentForm 
                  videoId={video.id} 
                  section={section} 
                  username={username} 
                />
                
                {commentsBySection[section]?.length > 0 ? (
                  <div className="mt-4">
                    {commentsBySection[section].map(comment => (
                      <CommentItem
                        key={comment.id}
                        {...comment}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-sm text-muted-foreground py-3 mt-4">
                    No comments yet for this section
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center p-4 bg-card rounded-lg text-muted-foreground">
          No sections found for this video prompt
        </div>
      )}
    </div>
  );
}