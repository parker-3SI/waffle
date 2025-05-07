import { useState, useEffect, useRef } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';

interface PreloadedVideoProps {
  src: string;
  className?: string;
  controls?: boolean;
  onError?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  onPlay?: (e: React.SyntheticEvent<HTMLVideoElement, Event>) => void;
  key?: string;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  priorityLoad?: boolean;  // Set to true for videos that need immediate loading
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
  autoPlay = false,
  muted = false,
  loop = false,
  priorityLoad = false,
  ...props
}: PreloadedVideoProps) {
  // State for managing component lifecycle
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [videoBlob, setVideoBlob] = useState<string | null>(null);
  const [loadRetries, setLoadRetries] = useState(0);
  const componentMounted = useRef(true);
  
  // We need a more aggressive approach to loading videos
  useEffect(() => {
    // Set up cleanup references
    componentMounted.current = true;
    
    if (!src) {
      setHasError(true);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setHasError(false);
    
    // Multiple loading techniques used for robustness
    const loadVideo = async () => {
      // Don't continue if component unmounted
      if (!componentMounted.current) return;
      
      // Priority loading uses parallel methods for faster loading
      if (priorityLoad) {
        console.log(`🚀 PRIORITY LOADING for ${src} - Running all methods in parallel`);
        
        try {
          // Create promises for all three methods
          const fetchPromise = (async () => {
            try {
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 5000);
              
              const response = await fetch(src, { signal: controller.signal });
              clearTimeout(timeoutId);
              
              if (!response.ok) throw new Error(`Failed HTTP status: ${response.status}`);
              
              const blob = await response.blob();
              console.log(`✓ Priority-Fetch: Loaded ${blob.size} bytes for ${src}`);
              
              if (!componentMounted.current) return null;
              return URL.createObjectURL(blob);
            } catch (err) {
              console.warn(`Priority-Fetch failed for ${src}:`, err);
              return null;
            }
          })();
          
          const xhrPromise = (async () => {
            try {
              const result = await new Promise<string | null>((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.open('GET', src, true);
                xhr.responseType = 'blob';
                
                xhr.onload = function() {
                  if (this.status >= 200 && this.status < 300) {
                    if (!componentMounted.current) {
                      resolve(null);
                      return;
                    }
                    
                    const blob = this.response;
                    console.log(`✓ Priority-XHR: Loaded ${blob.size} bytes for ${src}`);
                    resolve(URL.createObjectURL(blob));
                  } else {
                    reject(new Error(`HTTP Status: ${this.status}`));
                  }
                };
                
                xhr.onerror = () => reject(new Error('Network error'));
                xhr.ontimeout = () => reject(new Error('Timeout'));
                xhr.timeout = 7000;
                xhr.send();
              });
              
              return result;
            } catch (err) {
              console.warn(`Priority-XHR failed for ${src}:`, err);
              return null;
            }
          })();
          
          const videoElementPromise = (async () => {
            try {
              await new Promise<void>((resolve, reject) => {
                const hiddenVideo = document.createElement('video');
                hiddenVideo.style.display = 'none';
                hiddenVideo.className = 'priority-hidden-video';
                hiddenVideo.muted = true;
                hiddenVideo.preload = 'auto';
                hiddenVideo.src = src;
                
                const timeoutId = setTimeout(() => {
                  if (document.body.contains(hiddenVideo)) {
                    document.body.removeChild(hiddenVideo);
                  }
                  reject(new Error('Timeout'));
                }, 7000);
                
                hiddenVideo.oncanplay = () => {
                  console.log(`✓ Priority-Video: Can play now ${src}`);
                  clearTimeout(timeoutId);
                  if (document.body.contains(hiddenVideo)) {
                    document.body.removeChild(hiddenVideo);
                  }
                  resolve();
                };
                
                hiddenVideo.onerror = () => {
                  clearTimeout(timeoutId);
                  if (document.body.contains(hiddenVideo)) {
                    document.body.removeChild(hiddenVideo);
                  }
                  reject(new Error('Video error'));
                };
                
                document.body.appendChild(hiddenVideo);
                hiddenVideo.play().catch(() => {});
              });
              
              console.log(`✓ Priority-Video: Prebuffered ${src}`);
              return src; // Use direct source URL since we've buffered it
            } catch (err) {
              console.warn(`Priority-Video failed for ${src}:`, err);
              return null;
            }
          })();
          
          // Race all three methods to get fastest result
          const results = await Promise.allSettled([fetchPromise, xhrPromise, videoElementPromise]);
          console.log("Priority load results:", results);
          
          // Find the first successful result
          for (const result of results) {
            if (result.status === 'fulfilled' && result.value) {
              console.log(`✅ PRIORITY LOAD SUCCESS: Using fastest successful method for ${src}`);
              setVideoBlob(result.value);
              setIsLoading(false);
              return;
            }
          }
          
          // If we get here, all parallel methods failed, continue with sequential attempts
          console.warn(`All parallel methods failed for ${src}, falling back to sequential`);
        } catch (err) {
          console.error(`Error in priority loading for ${src}:`, err);
          // Fall back to sequential loading
        }
      }
      
      // Sequential loading methods (used as fallback or for non-priority videos)
      try {
        console.log(`[${new Date().toISOString()}] PreloadedVideo: Loading ${src}`);
        
        // ATTEMPT 1: Direct fetch
        console.log(`PreloadedVideo: Attempt 1 - Direct fetch for ${src}`);
        try {
          // Create AbortController for timeout
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000);
          
          const response = await fetch(src, { signal: controller.signal });
          clearTimeout(timeoutId);
          
          if (!response.ok) {
            throw new Error(`Failed HTTP status: ${response.status}`);
          }
          
          // Force the blob to fully load by getting its size
          const blob = await response.blob();
          console.log(`✓ PreloadedVideo: Successfully loaded ${blob.size} bytes for ${src}`);
          
          if (!componentMounted.current) return;
          
          // Create a URL from the blob
          const url = URL.createObjectURL(blob);
          setVideoBlob(url);
          setIsLoading(false);
          return;
        } catch (err) {
          console.warn(`PreloadedVideo: Attempt 1 failed for ${src}:`, err);
          // Continue to next attempt
        }
        
        // ATTEMPT 2: Use XMLHttpRequest with progress monitoring
        console.log(`PreloadedVideo: Attempt 2 - XHR for ${src}`);
        try {
          await new Promise<void>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', src, true);
            xhr.responseType = 'blob';
            
            // Monitor progress
            xhr.onprogress = (event) => {
              if (event.lengthComputable) {
                const percentComplete = Math.round((event.loaded / event.total) * 100);
                console.log(`PreloadedVideo: Loading ${percentComplete}% of ${src}`);
              }
            };
            
            // Handle success
            xhr.onload = function() {
              if (this.status >= 200 && this.status < 300) {
                if (!componentMounted.current) {
                  resolve();
                  return;
                }
                
                const blob = this.response;
                console.log(`✓ PreloadedVideo: XHR loaded ${blob.size} bytes for ${src}`);
                const url = URL.createObjectURL(blob);
                setVideoBlob(url);
                setIsLoading(false);
                resolve();
              } else {
                reject(new Error(`HTTP Status: ${this.status}`));
              }
            };
            
            // Handle errors
            xhr.onerror = () => reject(new Error('Network error'));
            xhr.ontimeout = () => reject(new Error('Timeout'));
            
            // Set timeout
            xhr.timeout = 10000;
            
            // Start request
            xhr.send();
          });
          
          return;
        } catch (err) {
          console.warn(`PreloadedVideo: Attempt 2 failed for ${src}:`, err);
          // Continue to next attempt
        }
        
        // ATTEMPT 3: Create a hidden video element to preload
        console.log(`PreloadedVideo: Attempt 3 - Prebuffering for ${src}`);
        try {
          await new Promise<void>((resolve, reject) => {
            // Create a hidden video element
            const hiddenVideo = document.createElement('video');
            hiddenVideo.style.display = 'none';
            hiddenVideo.muted = true;
            hiddenVideo.preload = 'auto';
            hiddenVideo.src = src;
            
            // Set a timeout in case the video never loads
            const timeoutId = setTimeout(() => {
              document.body.removeChild(hiddenVideo);
              reject(new Error('Timeout preloading video'));
            }, 8000);
            
            // When enough data is loaded
            hiddenVideo.oncanplay = () => {
              console.log(`✓ PreloadedVideo: Video can play now ${src}`);
              clearTimeout(timeoutId);
              document.body.removeChild(hiddenVideo);
              
              if (!componentMounted.current) {
                resolve();
                return;
              }
              
              // Just use the original URL since we now know it's loaded
              setVideoBlob(src);
              setIsLoading(false);
              resolve();
            };
            
            // Handle errors
            hiddenVideo.onerror = (e) => {
              console.error('Hidden video error:', e);
              clearTimeout(timeoutId);
              if (document.body.contains(hiddenVideo)) {
                document.body.removeChild(hiddenVideo);
              }
              reject(new Error('Error preloading video'));
            };
            
            // Add to body to start loading
            document.body.appendChild(hiddenVideo);
            
            // Force it to start buffering
            const playPromise = hiddenVideo.play();
            if (playPromise) {
              playPromise.catch(err => console.log('Expected playback prevented by browser'));
            }
          });
          
          return;
        } catch (err) {
          console.warn(`PreloadedVideo: Attempt 3 failed for ${src}:`, err);
        }
        
        // If we got here, all attempts failed
        throw new Error('All loading methods failed');
        
      } catch (err) {
        console.error('PreloadedVideo: All attempts failed:', err);
        
        // If still mounted, update error state
        if (componentMounted.current) {
          if (loadRetries < 2) {
            // Retry loading
            console.log(`PreloadedVideo: Retrying (${loadRetries + 1}/2)...`);
            setLoadRetries(prev => prev + 1);
            setTimeout(() => loadVideo(), 1000);
          } else {
            setHasError(true);
            setIsLoading(false);
          }
        }
      }
    };
    
    // Start loading
    loadVideo();
    
    // Cleanup function
    return () => {
      componentMounted.current = false;
      
      // Clean up all hidden video elements
      document.querySelectorAll('.priority-hidden-video').forEach(el => {
        try {
          el.remove();
        } catch (e) {
          // Ignore errors
        }
      });
      
      // Revoke any blob URLs
      if (videoBlob && videoBlob !== src) {
        try {
          URL.revokeObjectURL(videoBlob);
        } catch (e) {
          // Ignore errors on cleanup
        }
      }
    };
  }, [src, loadRetries, priorityLoad]);
  
  // Custom error handler
  const handleError = (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    console.error(`PreloadedVideo: Error playing video from ${src}`, e);
    setHasError(true);
    if (onError) onError(e);
  };
  
  // Show loading state
  if (isLoading) {
    return (
      <div className="aspect-video w-full flex flex-col items-center justify-center bg-black/90">
        <img 
          src="/waffle-logo.png" 
          alt="Waffle Logo" 
          className="h-12 w-12 mb-2 animate-[spin_5s_linear_infinite]" 
          style={{ filter: "invert(1) brightness(1.7)" }}
        />
        <p className="text-xs text-white">
          Loading video{loadRetries > 0 ? ` (attempt ${loadRetries + 1}/3)` : ''}...
        </p>
      </div>
    );
  }
  
  // Show error state
  if (hasError || !videoBlob) {
    return (
      <div className="aspect-video w-full flex flex-col items-center justify-center bg-black/90 text-center">
        <AlertTriangle className="h-8 w-8 mb-2" style={{ color: '#FFEA00' }} />
        <p className="text-sm" style={{ color: '#FFEA00' }}>Video unavailable</p>
        <p className="text-xs text-gray-400 mt-1">
          There was a problem loading this video.
        </p>
        <button 
          onClick={() => { setLoadRetries(0); setHasError(false); setIsLoading(true); }}
          className="mt-3 text-xs px-2 py-1 rounded bg-primary/20 hover:bg-primary/30 text-primary"
        >
          Try Again
        </button>
      </div>
    );
  }
  
  // Render the video element
  return (
    <video
      src={videoBlob}
      className={`w-full h-full object-contain bg-black ${className}`}
      controls={controls}
      playsInline
      autoPlay={autoPlay}
      muted={muted}
      loop={loop}
      onError={handleError}
      onPlay={onPlay}
      key={key || videoBlob}
      {...props}
    />
  );
}