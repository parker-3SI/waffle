import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ThumbsUp, MessageSquare, Share2, Flag, Clock } from "lucide-react";
import { useState, useEffect } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { Video, Prompt, Comment } from "@shared/schema";

type VideoPlayerProps = {
  video: Video & { 
    prompt?: Prompt | null;
    commentsBySection?: Record<string, Array<Comment & { likesCount: number; isLiked: boolean }>>;
    username?: string; 
  };
  showComments?: boolean;
};

export function VideoPlayer({ video, showComments = true }: VideoPlayerProps) {
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize the active section based on the available sections
  useEffect(() => {
    if (video.prompt?.sections && video.prompt.sections.length > 0) {
      setActiveSection(video.prompt.sections[0]);
    }
  }, [video.prompt?.sections]);

  const postedDate = video.postedAt ? new Date(video.postedAt) : new Date();
  const timeAgo = formatDistanceToNow(postedDate, { addSuffix: true });
  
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
    <Card className="overflow-hidden">
      <CardHeader className="p-4 space-y-0 flex flex-row items-center gap-3">
        <Avatar>
          <AvatarImage src={""} alt={video.username || "User"} />
          <AvatarFallback>{video.username?.[0] || "U"}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="font-medium">{video.username || "User"}</div>
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            {timeAgo}
            {isExpiringSoon() && (
              <span className="text-amber-500 flex items-center ml-2">
                <Clock className="h-3 w-3 mr-1" />
                Expires soon
              </span>
            )}
          </div>
        </div>
        {video.prompt && (
          <div className="bg-primary/10 text-primary text-xs py-1 px-2 rounded-full">
            {video.prompt.name}
          </div>
        )}
      </CardHeader>
      
      <CardContent className="p-0">
        <div className="aspect-video w-full">
          <video
            src={video.videoUrl}
            className="w-full h-full object-cover"
            controls
            playsInline
          />
        </div>
      </CardContent>
      
      <CardFooter className="p-3 flex justify-between">
        <div className="flex gap-3">
          <Button variant="ghost" size="sm" className="h-8">
            <ThumbsUp className="h-4 w-4 mr-1" />
            <span>Like</span>
          </Button>
          <Button variant="ghost" size="sm" className="h-8">
            <MessageSquare className="h-4 w-4 mr-1" />
            <span>Comment</span>
          </Button>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Share2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Flag className="h-4 w-4" />
          </Button>
        </div>
      </CardFooter>
      
      {showComments && video.prompt?.sections && video.commentsBySection && (
        <div className="border-t pt-2">
          <Tabs 
            value={activeSection || undefined} 
            onValueChange={section => setActiveSection(section)}
            className="w-full"
          >
            <div className="px-4">
              <TabsList className="w-full">
                {video.prompt.sections.map(section => (
                  <TabsTrigger 
                    key={section} 
                    value={section}
                    className="flex-1"
                  >
                    {section}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            
            {video.prompt.sections.map(section => (
              <TabsContent key={section} value={section} className="px-4 py-2">
                <div className="space-y-4">
                  {/* Comment input */}
                  <div className="flex gap-2">
                    <Textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder={`Comment on "${section}"`}
                      className="min-h-[60px]"
                    />
                    <Button 
                      onClick={submitComment} 
                      disabled={!commentText.trim() || isSubmitting}
                      className="self-end"
                    >
                      Post
                    </Button>
                  </div>
                  
                  {/* Comments list */}
                  <div className="space-y-3">
                    {video.commentsBySection && video.commentsBySection[section]?.length ? (
                      video.commentsBySection[section].map(comment => (
                        <div key={comment.id} className="flex gap-2 group">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>U</AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="bg-muted rounded-lg p-2">
                              <div className="font-medium text-sm">User</div>
                              <div className="text-sm">{comment.text}</div>
                            </div>
                            <div className="flex text-xs text-muted-foreground mt-1 items-center">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-5 px-1 text-xs hover:bg-transparent hover:opacity-70"
                                onClick={() => toggleLike(comment.id, comment.isLiked)}
                              >
                                <ThumbsUp className={`h-3 w-3 mr-1 ${comment.isLiked ? "fill-primary text-primary" : ""}`} />
                                <span>{comment.likesCount > 0 ? comment.likesCount : ""} Like</span>
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center text-muted-foreground py-4">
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

// Simple video player for basic use cases
export function SimpleVideoPlayer({ url }: { url: string }) {
  return (
    <div className="aspect-video w-full rounded-md overflow-hidden">
      <video
        src={url}
        controls
        className="w-full h-full object-cover"
        playsInline
      />
    </div>
  );
}
