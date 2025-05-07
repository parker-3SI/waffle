/**
 * Video Player Component
 * 
 * @module components/video
 * @requires docs/video-components.md - For full specifications on video playback implementation
 * @requires docs/prompt-system.md - For integration with the prompt sections
 * @requires docs/ui-components.md - For UI styling guidelines
 */

import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { getInitials } from "./utils";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ThumbsUp, MessageSquare, Share2, Flag, Clock, Loader2, Video as VideoIcon, AlertTriangle, User } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import type { Video as VideoType, Prompt, Comment } from "@shared/schema";
import { useIsMobile } from "@/hooks/use-mobile";
// import { Icon } from "@/components/ui/icon"; // Not needed after converting to direct icon usage

interface VideoPlayerProps {
  video: VideoType & { 
    prompt?: Prompt | null;
    commentsBySection?: Record<string, Array<Comment & { likesCount: number; isLiked: boolean }>>;
    username?: string;
    processing?: boolean; // Flag to indicate if video is still processing
  };
  showComments?: boolean;
}

export function VideoPlayer({ video, showComments = true }: VideoPlayerProps) {
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Get iOS detection
  const { isIOS } = useIsMobile();
  
  // Reference to the video element
  const videoRef = useRef<HTMLVideoElement>(null);

  // iOS-specific optimizations
  useEffect(() => {
    if (!video.videoUrl || !isIOS || !videoRef.current) return;
    
    // Apply iOS-specific attributes directly
    const videoElement = videoRef.current;
    
    // These attributes help with iOS compatibility
    videoElement.setAttribute('playsinline', 'true');
    videoElement.setAttribute('webkit-playsinline', 'true');
    videoElement.setAttribute('x-webkit-airplay', 'allow');
    
    // Try to preload the video
    videoElement.load();
    
    // For iOS, use a special technique to "warm up" the video decoder
    try {
      // First mute the video to allow autoplay
      videoElement.muted = true;
      
      // Try to play and immediately pause to get the decoder started
      videoElement.play()
        .then(() => {
          // Successfully started playing, now pause it
          setTimeout(() => {
            if (videoElement) {
              videoElement.pause();
              console.log('iOS warm-up complete: played and paused');
            }
          }, 50);
        })
        .catch(err => {
          console.log('iOS warm-up play failed, this is normal:', err);
        });
    } catch (err) {
      console.log('Error during iOS video warm-up:', err);
    }
  }, [video.videoUrl, isIOS]);

  // Initialize the active section based on the available sections
  useEffect(() => {
    if (video.prompt?.sections && video.prompt.sections.length > 0) {
      setActiveSection(video.prompt.sections[0]);
    }
  }, [video.prompt?.sections]);

  const postedDate = video.postedAt ? new Date(video.postedAt) : new Date();
  const timeAgo = formatDistanceToNow(postedDate, { addSuffix: true });
  
  // Check if video is in processing state
  // Check both the property directly and as videoUrl, which is most important
  const isProcessing = !video.videoUrl || video.videoUrl === '' || video.processing === true;
  
  // Submit a comment
  const submitComment = async () => {
    if (!commentText.trim() || !activeSection) return;
    
    setIsSubmitting(true);
    try {
      await apiRequest("POST", `/api/videos/${video.id}/comments`, {
        section: activeSection,
        text: commentText.trim()
      });
      
      // Invalidate queries to refresh comments
      queryClient.invalidateQueries({ queryKey: [`/api/videos/${video.id}`] });
      
      toast({ 
        title: "Comment submitted",
        description: "Your comment has been added" 
      });
      
      setCommentText("");
    } catch (error) {
      console.error('Error submitting comment:', error);
      toast({ 
        title: "Failed to submit comment", 
        description: "Please try again",
        variant: "destructive" 
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Toggle like on a comment
  const toggleLike = async (commentId: number, isLiked: boolean) => {
    try {
      if (isLiked) {
        // Unlike the comment
        await apiRequest("DELETE", `/api/videos/comments/${commentId}/like`);
      } else {
        // Like the comment
        await apiRequest("POST", `/api/videos/comments/${commentId}/like`, {});
      }
      
      // Invalidate queries to refresh likes
      queryClient.invalidateQueries({ queryKey: [`/api/videos/${video.id}`] });
    } catch (error) {
      console.error('Error toggling like:', error);
      toast({ 
        title: "Action failed", 
        description: "Please try again",
        variant: "destructive" 
      });
    }
  };
  
  // Check if video will expire soon (within 12 hours)
  const isExpiringSoon = () => {
    if (video.expiresAt) {
      const expiryDate = new Date(video.expiresAt);
      const timeUntilExpiry = expiryDate.getTime() - Date.now();
      return timeUntilExpiry > 0 && timeUntilExpiry < 12 * 60 * 60 * 1000;
    }
    return false;
  };

  return (
    <Card className="overflow-hidden waffle-card shadow-md">
      <CardHeader className="p-2 pt-3 pb-2 space-y-0 flex flex-row items-center gap-2">
        <div className="h-7 w-7 rounded-full flex items-center justify-center text-xs font-medium"
          style={{ backgroundColor: 'rgba(255, 234, 0, 0.2)', color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.4)' }}>
          {getInitials(video.username || "User")}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-sm truncate">{video.username || "User"}</div>
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            {timeAgo}
            {isExpiringSoon() && (
              <span className="text-amber-500 flex items-center ml-2 text-[10px]">
                <Clock className="h-2.5 w-2.5 mr-0.5" />
                Expires soon
              </span>
            )}
          </div>
        </div>
        {video.prompt && (
          <div className="waffle-badge text-xs py-0.5 px-1.5 rounded-full truncate max-w-[100px]" 
            style={{ color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.5)', backgroundColor: 'rgba(255, 234, 0, 0.1)' }}>
            {video.prompt.name}
          </div>
        )}
      </CardHeader>
      
      <CardContent className="p-0">
        <div className="aspect-video w-full relative">
          {isProcessing ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 text-primary">
              <img 
                src="/waffle-logo.png" 
                alt="Waffle Logo" 
                className="h-12 w-12 mb-4 animate-[spin_5s_linear_infinite]" 
                style={{ filter: "invert(1) brightness(1.7)" }}
              />
              <p className="text-sm font-medium" style={{ color: '#FFEA00' }}>Making Waffle</p>
              <p className="text-xs text-gray-400 mt-1 max-w-[80%] text-center">
                Your video was recorded successfully and will be available soon!
              </p>
            </div>
          ) : (
            <video
              ref={videoRef}
              src={video.videoUrl}
              className="w-full h-full object-cover"
              controls
              playsInline
              // iOS-specific optimizations
              muted={isIOS} // Initially muted on iOS for better loading
              preload="auto"
              controlsList="nodownload"
              // iOS-specific attributes via JSX
              //@ts-ignore - These properties help iOS but aren't in the TS definitions
              webkit-playsinline="true"
              x-webkit-airplay="allow"
            />
          )}
        </div>
      </CardContent>
      
      <CardFooter className="p-2 flex justify-between">
        <div className="flex gap-1">
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 px-2 text-xs hover:bg-primary/10"
            style={{ color: '#FFEA00' }}
          >
            <ThumbsUp className="h-3.5 w-3.5 mr-1" style={{ color: '#FFEA00' }} />
            <span>Like</span>
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-7 px-2 text-xs hover:bg-primary/10"
            style={{ color: '#FFEA00' }}
          >
            <MessageSquare className="h-3.5 w-3.5 mr-1" style={{ color: '#FFEA00' }} />
            <span>Comment</span>
          </Button>
        </div>
        <div className="flex gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7 hover:bg-primary/10"
          >
            <Share2 className="h-3.5 w-3.5" style={{ color: '#FFEA00' }} />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-7 w-7 hover:bg-primary/10"
          >
            <Flag className="h-3.5 w-3.5" style={{ color: '#FFEA00' }} />
          </Button>
        </div>
      </CardFooter>
      
      {showComments && video.prompt?.sections && video.commentsBySection && (
        <div className="border-t pt-1">
          <Tabs 
            value={activeSection || undefined} 
            onValueChange={section => setActiveSection(section)}
            className="w-full"
          >
            <div className="px-2">
              <TabsList className="w-full grid grid-cols-3">
                {video.prompt.sections.map((section: string) => (
                  <TabsTrigger 
                    key={section} 
                    value={section}
                    className="text-xs py-1 px-1 waffle-tab"
                    style={{ color: section === activeSection ? '#FFEA00' : 'white' }}
                  >
                    {section}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            
            {video.prompt.sections.map((section: string) => (
              <TabsContent key={section} value={section} className="px-2 py-2">
                <div className="space-y-3">
                  {/* Comment input */}
                  <div className="flex gap-1">
                    <Textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder={`Comment on "${section}"`}
                      className="min-h-[40px] text-xs p-2"
                    />
                    <Button 
                      onClick={submitComment} 
                      disabled={!commentText.trim() || isSubmitting}
                      className="self-end text-xs h-8 px-2 waffle-button"
                      size="sm"
                      style={{ backgroundColor: '#FFEA00', color: '#000000' }}
                    >
                      Post
                    </Button>
                  </div>
                  
                  {/* Comments list */}
                  <div className="space-y-2">
                    {video.commentsBySection && video.commentsBySection[section]?.length ? (
                      video.commentsBySection[section].map((comment: Comment & { likesCount: number; isLiked: boolean }) => (
                        <div key={comment.id} className="flex gap-1.5 group">
                          <div className="h-6 w-6 rounded-full flex items-center justify-center text-xs font-medium"
                            style={{ backgroundColor: 'rgba(255, 234, 0, 0.2)', color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.4)' }}>
                            {"U"}
                          </div>
                          <div className="flex-1">
                            <div className="bg-muted rounded-lg p-1.5">
                              <div className="font-medium text-xs" style={{ color: '#FFEA00' }}>User</div>
                              <div className="text-xs">{comment.text}</div>
                            </div>
                            <div className="flex text-[10px] text-muted-foreground mt-0.5 items-center">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-4 px-1 text-[10px] hover:bg-transparent hover:opacity-70"
                                onClick={() => toggleLike(comment.id, comment.isLiked)}
                              >
                                <ThumbsUp 
                                  className={`h-2.5 w-2.5 mr-0.5`}
                                  style={comment.isLiked ? { fill: '#FFEA00', color: '#FFEA00' } : {}}
                                />
                                <span style={comment.isLiked ? { color: '#FFEA00' } : {}}>
                                  {comment.likesCount > 0 ? comment.likesCount : ""} Like
                                </span>
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center text-muted-foreground py-3 text-xs">
                        No comments yet. Be the first to comment!
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      )}
    </Card>
  );
}

// Simple video player for basic use cases with iOS optimizations
export function SimpleVideoPlayer({ url }: { url: string }) {
  // Safety check to handle empty or malformed URLs
  // Don't add any prefix - the server handles the path properly
  const videoUrl = url;
  
  // Track video loading and error states
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  
  // Use our new mobile detection hook with iOS detection
  const { isIOS } = useIsMobile();

  // Reference to the video element for control
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleVideoLoaded = () => {
    setIsLoading(false);
  };

  const handleVideoError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    console.log("Error loading video:", e);
    setHasError(true);
    setIsLoading(false);
  };
  
  // iOS-specific optimizations
  useEffect(() => {
    if (!videoUrl || !isIOS || !videoRef.current) return;
    
    // Apply iOS-specific attributes directly
    const videoElement = videoRef.current;
    
    // These attributes help with iOS compatibility
    videoElement.setAttribute('playsinline', 'true');
    videoElement.setAttribute('webkit-playsinline', 'true');
    videoElement.setAttribute('x-webkit-airplay', 'allow');
    
    // Try to preload the video
    videoElement.load();
    
    // For iOS, use a special technique to "warm up" the video decoder
    try {
      // First mute the video to allow autoplay
      videoElement.muted = true;
      
      // Try to play and immediately pause to get the decoder started
      videoElement.play()
        .then(() => {
          // Successfully started playing, now pause it
          setTimeout(() => {
            if (videoElement) {
              videoElement.pause();
              console.log('iOS warm-up complete: played and paused');
            }
          }, 50);
        })
        .catch(err => {
          console.log('iOS warm-up play failed, this is normal:', err);
        });
    } catch (err) {
      console.log('Error during iOS video warm-up:', err);
    }
    
    // Cleanup on unmounting
    return () => {
      if (videoElement) {
        videoElement.pause();
      }
    };
  }, [videoUrl, isIOS]);
  
  return (
    <div className="aspect-video w-full rounded-md overflow-hidden bg-black/40 relative">
      {videoUrl ? (
        <>
          <video
            ref={videoRef}
            src={videoUrl}
            controls
            className="w-full h-full object-cover"
            // Use iOS-optimized attributes directly on the element
            playsInline={true}
            muted={isIOS} // Muted for iOS for better initial loading
            preload="auto"
            controlsList="nodownload"
            // iOS-specific attributes via JSX
            //@ts-ignore - These properties help iOS but aren't in the TS definitions
            webkit-playsinline="true"
            x-webkit-airplay="allow"
            onLoadedData={handleVideoLoaded}
            onError={handleVideoError}
          />
          
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <img 
                src="/waffle-logo.png" 
                alt="Waffle Logo" 
                className="h-8 w-8 animate-[spin_5s_linear_infinite]" 
                style={{ filter: "invert(1) brightness(1.7)" }}
              />
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center w-full h-full text-primary/70 text-sm p-4">
          <VideoIcon className="h-8 w-8 mb-2 opacity-50 text-primary" />
          <span>Video unavailable</span>
          <span className="text-xs mt-1 text-muted-foreground text-center">
            The video may be processing or was removed
          </span>
        </div>
      )}
      
      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-primary/70">
          <AlertTriangle className="h-6 w-6 mb-2 text-primary" />
          <span className="text-sm">Playback error</span>
          <span className="text-xs mt-1 text-muted-foreground max-w-[80%] text-center">
            There was a problem playing this video. It may still be processing.
          </span>
        </div>
      )}
    </div>
  );
}
