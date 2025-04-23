import { cn } from "@/lib/utils";
import { LucideIcon, LucideProps } from "lucide-react";
import React from "react";

interface IconProps extends LucideProps {
  icon: LucideIcon;
  className?: string;
  size?: number | string;
}

// Constants for consistent color styling
export const APP_ICON_COLOR = '#FFEA00';
export const APP_ICON_HOVER_COLOR = '#FFF176';

/**
 * Icon component for consistent styling across the app
 * All icons should use this component to ensure consistent styling
 */
export function Icon({ 
  icon: LucideIcon, 
  className, 
  size = 20, 
  color = APP_ICON_COLOR,
  ...props 
}: IconProps) {
  return (
    <LucideIcon
      color={color}
      size={size}
      className={cn("transition-all duration-200", className)}
      {...props}
    />
  );
}

/**
 * Utility function to generate consistent icon styles
 * Use this for inline style props
 */
export const iconStyle = {
  color: APP_ICON_COLOR,
  stroke: APP_ICON_COLOR,
  strokeWidth: 2
};