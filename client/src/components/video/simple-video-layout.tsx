import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { Loader2, Video as VideoIcon, AlertTriangle } from "lucide-react";
import { useQuery } from '@tanstack/react-query';
import CommentForm from './comment-form';
import CommentItem from './comment-item';
import { useIsMobile } from '@/hooks/use-mobile';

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
  const isMobile = useIsMobile();
  
  const postedDate = video.postedAt ? new Date(video.postedAt) : new Date();
  const timeAgo = formatDistanceToNow(postedDate, { addSuffix: true });
  
  const isProcessing = video.processing || !video.videoUrl;
  
  console.log("Video prompt sections:", video.prompt?.sections);
  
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
        <CardHeader className="p-2 pt-3 pb-2 space-y-0 flex flex-row items-center gap-2">
          <Avatar className="h-7 w-7 waffle-avatar"
            style={{ backgroundColor: 'rgba(255, 234, 0, 0.2)', color: '#FFEA00', borderColor: 'rgba(255, 234, 0, 0.4)' }}>
            <AvatarFallback className="text-xs" style={{ color: '#FFEA00' }}>
              {video.username?.[0] || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm truncate">{video.username || "User"}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              {timeAgo}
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
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-center p-4">
                <Loader2 className="h-8 w-8 animate-spin mb-2" style={{ color: '#FFEA00' }} />
                <p className="text-sm">Processing your video...</p>
                <p className="text-xs opacity-70 mt-1">This may take a minute</p>
              </div>
            ) : !video.videoUrl ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-center p-4">
                <AlertTriangle className="h-8 w-8 mb-2" style={{ color: '#FFEA00' }} />
                <p className="text-sm">Video unavailable</p>
              </div>
            ) : (
              <video 
                ref={videoRef}
                src={video.videoUrl} 
                controls 
                className="w-full h-full object-contain bg-black"
                poster="/placeholder-video.jpg"
                playsInline // Better for iOS
                controlsList="nodownload" // Prevent downloads on supported browsers
                onError={() => console.error("Video playback error")}
                // Mobile-friendly attributes
                webkit-playsinline="true"
                preload="metadata"
              />
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Section divider header - helps clarify that there are multiple sections */}
      {video.prompt?.name && (
        <div className="py-2 px-4 bg-primary/10 rounded-lg my-4">
          <h2 className="font-bold text-center" style={{ color: '#FFEA00' }}>
            {video.prompt.name} Video Sections
          </h2>
          <p className="text-xs text-center mt-1 text-muted-foreground">
            Scroll down to view all sections and comments
          </p>
        </div>
      )}
      
      {/* Sections with comments */}
      {video.prompt?.sections && video.prompt.sections.length > 0 ? (
        <div className="space-y-6">
          {video.prompt.sections.map((section: string, index: number) => (
            <div key={section} 
              className="bg-card rounded-lg p-4 space-y-4 border-2" 
              style={{ borderColor: 'rgba(255, 234, 0, 0.3)' }}
            >
              <h3 className="text-lg font-semibold py-2 border-b mb-3" style={{ borderColor: 'rgba(255, 234, 0, 0.2)', color: '#FFEA00' }}>
                Section {index + 1}: {section}
              </h3>
              
              {/* Comments for this section */}
              <div className="space-y-4">
                <CommentForm 
                  videoId={video.id} 
                  section={section} 
                  username={username} 
                />
                
                {commentsBySection[section]?.length > 0 ? (
                  <div>
                    {commentsBySection[section].map(comment => (
                      <CommentItem
                        key={comment.id}
                        {...comment}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-sm text-muted-foreground py-3">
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