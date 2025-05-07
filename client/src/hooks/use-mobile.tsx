import * as React from "react"
import { isIOSDevice } from "@/components/video/utils";

const MOBILE_BREAKPOINT = 768

/**
 * Hook to detect if the current device is a mobile device based on screen size
 * Also provides specific iOS detection for platform-specific optimizations
 */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)
  const [isIOS, setIsIOS] = React.useState<boolean>(false)

  React.useEffect(() => {
    // Check for iOS device
    setIsIOS(isIOSDevice());
    
    // Check for mobile screen size
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    
    // Special handling for touchscreen devices that may not report as mobile
    const isTouchScreen = 'ontouchstart' in window || 
      navigator.maxTouchPoints > 0 || 
      (navigator as any).msMaxTouchPoints > 0;
    
    if (isTouchScreen && !isMobile) {
      console.log("Device has touch capabilities but not mobile width - treating as mobile");
      setIsMobile(true);
    }
    
    return () => mql.removeEventListener("change", onChange)
  }, [])

  return {
    isMobile: !!isMobile,
    isIOS
  }
}

/**
 * Simplified hook that returns just the boolean value for backward compatibility
 * This ensures existing components that expect a boolean still work
 */
export default function useIsMobileSimple() {
  const { isMobile } = useIsMobile();
  return isMobile;
}
