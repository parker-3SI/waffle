import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Waffle brand colors
export const waffleColors = {
  primary: '#FFEA00',      // Bright yellow - main brand color
  primaryDark: '#E6D100',  // Slightly darker yellow for hover states
  primaryLight: 'rgba(255, 234, 0, 0.6)', // Transparent yellow for inactive states
  background: '#000000',   // Pure black background
  text: '#FFFFFF',         // White text
  muted: '#888888',        // Muted gray text
}
