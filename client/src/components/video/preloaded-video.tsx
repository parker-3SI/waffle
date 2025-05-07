import { useState, useEffect, useRef } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';

interface PreloadedVideoProps {
  src: string;
  poster?: string;
  className?: string;
  controls?: boolean;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  playsInline?: boolean;
  onPlay?: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  onError?: (e: React.SyntheticEvent<HTMLVideoElement>) => void;
  priorityLoad?: boolean; // Set to true for critical videos that need immediate loading
  // Allow React to handle controlsList attribute properly
  controlsList?: string;
}

/**
 * Enhanced video component with iOS compatibility and multiple loading fallbacks
 * This component implements multiple strategies to ensure videos load properly on all devices
 * including mobile iOS devices which have stricter autoplay policies
 */
export function PreloadedVideo({
  src,
  poster = '/placeholder-video.jpg',
  className = '',
  controls = true,
  autoPlay = false,
  muted = false,
  loop = false,
  playsInline = true,
  onPlay,
  onError,
  priorityLoad = false,
  controlsList = "nodownload"
}: PreloadedVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [loadAttempts, setLoadAttempts] = useState(0);

  // Enhanced error handler that provides detailed error information
  const handleError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    console.error('Video loading error:', e);
    
    const videoEl = e.target as HTMLVideoElement;
    console.error('Video error code:', videoEl.error?.code);
    console.error('Video error message:', videoEl.error?.message);
    
    setHasError(true);
    setIsLoading(false);
    
    // Call the provided onError handler if available
    if (onError) onError(e);
    
    // If this is a critical video and it failed to load, try an alternative approach
    if (priorityLoad && loadAttempts < 2) {
      console.log('Priority video load failed, attempting alternative load method');
      setLoadAttempts(prev => prev + 1);
      
      // Small delay before retry
      setTimeout(() => {
        setHasError(false);
        setIsLoading(true);
        
        // Recreate video element with different attributes
        if (videoRef.current) {
          // For iOS, sometimes changing the src attribute triggers loading
          const currentSrc = videoRef.current.src;
          videoRef.current.src = '';
          setTimeout(() => {
            if (videoRef.current) {
              videoRef.current.src = currentSrc;
              videoRef.current.load();
            }
          }, 100);
        }
      }, 500);
    }
  };

  // Handler for successful loading
  const handleCanPlay = () => {
    console.log('Video can play now:', src);
    setIsLoading(false);
    setVideoReady(true);
    
    // If autoPlay is true, try to play the video
    if (autoPlay && videoRef.current) {
      videoRef.current.play().catch(err => {
        console.warn('Auto-play failed (expected on iOS):', err);
        // This is expected on iOS - we'll show controls and let user tap play
      });
    }
  };

  // Implement aggressive video preloading for iOS devices
  useEffect(() => {
    if (!src) return;
    
    // Special handling for iOS devices
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || 
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    
    // iOS-specific optimizations for video playback
    if (isIOS && videoRef.current) {
      // On iOS, videos with 'muted' attribute can autoplay more reliably
      videoRef.current.muted = true;
      
      // Set playsinline explicitly on the element for better iOS compatibility
      videoRef.current.setAttribute('playsinline', 'true');
      videoRef.current.setAttribute('webkit-playsinline', 'true');
      
      // Force HLS video delivery when available (often better on iOS)
      videoRef.current.setAttribute('x-webkit-airplay', 'allow');
    }
    
    if (priorityLoad || isIOS) {
      console.log(`Using enhanced loading for ${isIOS ? 'iOS' : 'priority'} video:`, src);
      
      // Multiple loading strategies in parallel for better results
      const loadVideo = async () => {
        try {
          // Method 1: Fetch API to prime browser cache
          fetch(src, { method: 'GET' })
            .then(response => response.blob())
            .then(blob => {
              console.log(`Method 1: Fetched video ${src}, size: ${blob.size} bytes`);
            })
            .catch(err => {
              console.warn('Method 1 fetch failed:', err);
            });
          
          // Method 2: Use XHR which sometimes works better for video
          const xhr = new XMLHttpRequest();
          xhr.open('GET', src, true);
          xhr.responseType = 'blob';
          xhr.onload = () => {
            if (xhr.status === 200) {
              console.log(`Method 2: XHR loaded video ${src}, size: ${xhr.response.size} bytes`);
            }
          };
          xhr.onerror = () => {
            console.warn('Method 2 XHR failed');
          };
          xhr.send();
          
          // Method 3: Add preload link to document head
          const linkElement = document.createElement('link');
          linkElement.rel = 'preload';
          linkElement.as = 'video';
          linkElement.href = src;
          document.head.appendChild(linkElement);
          
          // Clean up preload link after 5 seconds
          setTimeout(() => {
            document.head.removeChild(linkElement);
          }, 5000);
          
          // If we have a video ref, explicitly trigger loading
          if (videoRef.current) {
            videoRef.current.load();
            
            // For iOS, try to trigger playback then immediately pause
            // This helps "warm up" the video decoder
            if (isIOS) {
              try {
                // First mute the video to allow autoplay
                videoRef.current.muted = true;
                
                // Try to play and immediately pause to get the decoder started
                videoRef.current.play()
                  .then(() => {
                    // Successfully started playing, now pause it
                    setTimeout(() => {
                      if (videoRef.current) {
                        videoRef.current.pause();
                        console.log('iOS warm-up technique: successfully played and paused');
                      }
                    }, 50);
                  })
                  .catch(err => {
                    console.log('iOS warm-up play failed, this is normal:', err);
                  });
              } catch (err) {
                console.log('Error during iOS video warm-up:', err);
              }
            }
          }
        } catch (err) {
          console.error('Enhanced video loading error:', err);
        }
      };
      
      loadVideo();
    }
    
    // Cleanup function
    return () => {
      // Additional cleanup for iOS - pause video to avoid memory issues
      if (videoRef.current) {
        videoRef.current.pause();
      }
    };
  }, [src, priorityLoad]);

  return (
    <div className="relative w-full h-full">
      {/* The actual video element */}
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        className={`w-full h-full object-contain bg-black ${className}`}
        controls={controls}
        muted={muted}
        loop={loop}
        playsInline={playsInline}
        onCanPlay={handleCanPlay}
        onError={handleError}
        onPlay={onPlay}
        preload="auto"
        controlsList={controlsList}
        // These attributes help with iOS compatibility
        webkit-playsinline="true"
        x-webkit-airplay="allow"
      />
      
      {/* Loading indicator */}
      {isLoading && !hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-center">
          <div className="flex flex-col items-center">
            <Loader2 className="h-10 w-10 animate-spin mb-2" style={{ color: '#FFEA00' }} />
            <p className="text-sm mt-2">Loading video...</p>
          </div>
        </div>
      )}
      
      {/* Error state */}
      {hasError && !isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-center">
          <AlertTriangle className="h-10 w-10 mb-2" style={{ color: '#FFEA00' }} />
          <p className="text-sm">Video unavailable</p>
        </div>
      )}
    </div>
  );
}

export default PreloadedVideo;