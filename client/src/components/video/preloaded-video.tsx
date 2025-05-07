import { useState, useEffect } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';

interface PreloadedVideoProps {
  src: string;
  className?: string;
  controls?: boolean;
  onError?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onPlay?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  key?: string;
}

/**
 * A special video component that ensures the video is FULLY LOADED before rendering.
 * This fixes issues with videos not being available on first render.
 */
export default function PreloadedVideo({
  src,
  className = '',
  controls = true,
  onError,
  onPlay,
  key,
  ...props
}: PreloadedVideoProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [videoBlob, setVideoBlob] = useState<string | null>(null);
  
  // Force full load of the video data
  useEffect(() => {
    if (!src) {
      setHasError(true);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setHasError(false);
    
    const loadVideo = async () => {
      try {
        console.log(`PreloadedVideo: Loading video from ${src}`);
        
        // Fetch the video data
        const response = await fetch(src);
        if (!response.ok) {
          throw new Error(`Failed to load video: ${response.status} ${response.statusText}`);
        }
        
        // Get video data as blob
        const blob = await response.blob();
        console.log(`PreloadedVideo: Got ${blob.size} bytes of video data`);
        
        // Create object URL for the blob
        const url = URL.createObjectURL(blob);
        setVideoBlob(url);
        setIsLoading(false);
      } catch (err) {
        console.error('PreloadedVideo: Error loading video:', err);
        setHasError(true);
        setIsLoading(false);
      }
    };
    
    loadVideo();
    
    // Cleanup function to revoke the object URL
    return () => {
      if (videoBlob) {
        URL.revokeObjectURL(videoBlob);
      }
    };
  }, [src]);
  
  // Custom error handler on top of any passed in
  const handleError = (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    console.error(`PreloadedVideo: Error playing video from ${src}`, e);
    setHasError(true);
    if (onError) onError(e);
  };
  
  if (isLoading) {
    return (
      <div className="aspect-video w-full flex flex-col items-center justify-center bg-black/90">
        <img 
          src="/waffle-logo.png" 
          alt="Waffle Logo" 
          className="h-12 w-12 mb-2 animate-[spin_5s_linear_infinite]" 
          style={{ filter: "invert(1) brightness(1.7)" }}
        />
        <p className="text-xs text-white">Loading video...</p>
      </div>
    );
  }
  
  if (hasError || !videoBlob) {
    return (
      <div className="aspect-video w-full flex flex-col items-center justify-center bg-black/90 text-center">
        <AlertTriangle className="h-8 w-8 mb-2" style={{ color: '#FFEA00' }} />
        <p className="text-sm" style={{ color: '#FFEA00' }}>Video unavailable</p>
        <p className="text-xs text-gray-400 mt-1">
          There was a problem loading this video.
        </p>
      </div>
    );
  }
  
  return (
    <video
      src={videoBlob}
      className={`w-full h-full object-contain bg-black ${className}`}
      controls={controls}
      playsInline
      onError={handleError}
      onPlay={onPlay}
      key={key || videoBlob}
      {...props}
    />
  );
}