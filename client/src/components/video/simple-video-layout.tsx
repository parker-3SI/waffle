import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatDistanceToNow } from "date-fns";
import { Loader2, AlertTriangle } from "lucide-react";
import { useIsMobile } from '@/hooks/use-mobile';
import PreloadedVideo from './preloaded-video';

interface SimpleVideoLayoutProps {
  video: any;
  username: string;
  priorityLoad?: boolean; // Flag to prioritize loading speed over graceful fallbacks
}

/**
 * Simplified video layout component for the video modal
 * This version is optimized for immediate playback with priority loading
 * and iOS compatibility
 */
export function SimpleVideoLayout({ 
  video, 
  username, 
  priorityLoad = false 
}: SimpleVideoLayoutProps) {
  const { isMobile, isIOS } = useIsMobile();
  
  const postedDate = video?.postedAt ? new Date(video.postedAt) : new Date();
  const timeAgo = formatDistanceToNow(postedDate, { addSuffix: true });
  
  const isProcessing = video?.processing || !video?.videoUrl;
  
  // Function to handle videos when they start playing
  // This ensures only one video plays at a time
  const handleVideoPlay = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    // When this video plays, pause all others
    document.querySelectorAll('video').forEach(vid => {
      if (vid !== e.currentTarget) {
        vid.pause();
      }
    });
  };

  return (
    <div className={`space-y-4 ${isMobile ? 'pb-20' : ''}`}>
      <Card className="overflow-hidden waffle-card shadow-md">
        <CardHeader className="p-2 pt-3 pb-2 space-y-0">
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm truncate" style={{ color: '#FFEA00' }}>
              {username || "User"}
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              {timeAgo}
            </div>
          </div>
        </CardHeader>
      </Card>
      
      {/* Video Content */}
      <div className="aspect-video w-full relative">
        {isProcessing ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-center p-4">
            <Loader2 className="h-8 w-8 animate-spin mb-2" style={{ color: '#FFEA00' }} />
            <p className="text-sm">Processing video...</p>
          </div>
        ) : !video?.videoUrl ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 text-center p-4">
            <AlertTriangle className="h-8 w-8 mb-2" style={{ color: '#FFEA00' }} />
            <p className="text-sm">Video unavailable</p>
          </div>
        ) : (
          <PreloadedVideo
            src={video.videoUrl}
            poster="/placeholder-video.jpg"
            controls={true}
            playsInline={true}
            onPlay={handleVideoPlay}
            // Use priorityLoad based on provided prop or iOS detection
            priorityLoad={priorityLoad || isIOS}
            controlsList="nodownload"
            // iOS specific attributes
            muted={isIOS} // Muted videos load faster on iOS
            autoPlay={isIOS} // Auto-play (when muted) works better on iOS
          />
        )}
      </div>
    </div>
  );
}

export default SimpleVideoLayout;