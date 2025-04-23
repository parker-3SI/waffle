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