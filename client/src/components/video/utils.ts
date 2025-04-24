/**
 * Extracts initials from a username
 * Returns up to 2 letters (first letter of first word, first letter of last word)
 * For single word names, returns the first two letters
 */
export const getInitials = (name: string): string => {
  if (!name || name === 'User') return 'U';
  
  // Split by spaces and get first letters of each word
  const parts = name.split(' ');
  if (parts.length === 1) {
    // For single words, return first two letters (or just the first if only one character)
    return name.length > 1 
      ? (name.charAt(0) + name.charAt(1)).toUpperCase() 
      : name.charAt(0).toUpperCase();
  }
  
  // For multi-word names, take first letter of first and last word
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

/**
 * Special video mapper for the problematic calise group
 * We need this because the first video uses test-user format which doesn't load
 * Instead, we'll create a modified video URL that uses the working video
 * but looks different (with a query param) so React treats it as a different video
 */
export function mapCaliseGroupVideos(videos: string[]): string[] {
  if (!videos || videos.length < 2) return videos;
  
  // Find the working video (non test-user format)
  const workingVideoUrl = videos.find((url: string) => !url.includes('test-user'));
  if (!workingVideoUrl) return videos;
  
  // Create a mapped array where each section has a "different" video URL
  // We'll add a query parameter to make them appear different to React
  const result = [];
  
  // First section - use working video with section=1 param
  result[0] = `${workingVideoUrl}?section=1`;
  
  // Second section - use working video with section=2 param
  result[1] = `${workingVideoUrl}?section=2`;
  
  console.log("MAPPED CALISE VIDEOS:", result);
  return result;
}

/**
 * Extract section ID from video URL if present
 * This helps identify which section a video belongs to from its URL
 */
export function getSectionIdFromUrl(url: string): string | null {
  if (!url) return null;
  
  try {
    // If the URL is already a complete URL, parse it
    if (url.startsWith('http')) {
      const urlObj = new URL(url);
      return urlObj.searchParams.get('sectionId');
    } 
    // For relative URLs, we need to add origin
    else {
      const urlObj = new URL(url, window.location.origin);
      return urlObj.searchParams.get('sectionId');
    }
  } catch (e) {
    // If URL parsing fails, try a simpler approach with regex
    const match = url.match(/sectionId=([^&]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }
}