/**
 * Extracts initials from a username
 * Returns up to 2 letters (first letter of first word, first letter of last word)
 * For single word names, returns the first letter
 */
export const getInitials = (name: string): string => {
  if (!name) return '?';
  
  // Split by spaces and get first letters of each word
  const parts = name.split(' ');
  if (parts.length === 1) {
    return name.charAt(0).toUpperCase();
  }
  
  // For multi-word names, take first letter of first and last word
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};