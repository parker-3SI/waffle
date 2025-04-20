import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";

// Define types for all user preferences
export type HandPreference = 'right' | 'left';
export type ThemePreference = 'light' | 'dark' | 'system';
export type FontSize = 'small' | 'medium' | 'large';

// Create interface for all application-wide settings
export interface AppSettings {
  // Visual preferences
  theme: ThemePreference;
  handPreference: HandPreference;
  fontSize: FontSize;
  
  // Notification preferences
  notificationsEnabled: boolean;
  reminderNotifications: boolean;
  commentNotifications: boolean;
  
  // Methods to update settings
  updateTheme: (theme: ThemePreference) => void;
  updateHandPreference: (preference: HandPreference) => void;
  updateFontSize: (size: FontSize) => void;
  updateNotifications: (setting: keyof Pick<AppSettings, 'notificationsEnabled' | 'reminderNotifications' | 'commentNotifications'>, value: boolean) => void;
}

// Create the settings context
const SettingsContext = createContext<AppSettings | null>(null);

// Create a provider component for the settings
export function SettingsProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  
  // Initialize settings from localStorage or use defaults
  const [handPreference, setHandPreference] = useState<HandPreference>(() => {
    const saved = localStorage.getItem('handPreference');
    return (saved === 'left' || saved === 'right') ? saved as HandPreference : 'right';
  });
  
  const [theme, setTheme] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem('themePreference');
    return (saved === 'light' || saved === 'dark' || saved === 'system') 
      ? saved as ThemePreference 
      : 'system';
  });
  
  const [fontSize, setFontSize] = useState<FontSize>(() => {
    const saved = localStorage.getItem('fontSize');
    return (saved === 'small' || saved === 'medium' || saved === 'large') 
      ? saved as FontSize 
      : 'medium';
  });
  
  // Notification settings
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('notificationsEnabled');
    return saved === 'false' ? false : true; // Default to true
  });
  
  const [reminderNotifications, setReminderNotifications] = useState<boolean>(() => {
    const saved = localStorage.getItem('reminderNotifications');
    return saved === 'false' ? false : true; // Default to true
  });
  
  const [commentNotifications, setCommentNotifications] = useState<boolean>(() => {
    const saved = localStorage.getItem('commentNotifications');
    return saved === 'false' ? false : true; // Default to true
  });

  // Update hand preference and save to localStorage
  const updateHandPreference = (preference: HandPreference) => {
    setHandPreference(preference);
    localStorage.setItem('handPreference', preference);
    
    // Dispatch event for any components that might be listening directly
    window.dispatchEvent(new CustomEvent('handPreferenceChanged', { 
      detail: { preference } 
    }));
    
    toast({ 
      title: `${preference === 'right' ? 'Right' : 'Left'}-handed mode activated`,
    });
  };
  
  // Update theme preference and save to localStorage
  const updateTheme = (newTheme: ThemePreference) => {
    setTheme(newTheme);
    localStorage.setItem('themePreference', newTheme);
    applyTheme(newTheme);
    
    toast({ 
      title: `${newTheme.charAt(0).toUpperCase() + newTheme.slice(1)} theme activated`,
    });
  };
  
  // Update font size and save to localStorage
  const updateFontSize = (size: FontSize) => {
    setFontSize(size);
    localStorage.setItem('fontSize', size);
    applyFontSize(size);
    
    toast({ 
      title: `Font size set to ${size}`,
    });
  };
  
  // Update notification settings
  const updateNotifications = (
    setting: keyof Pick<AppSettings, 'notificationsEnabled' | 'reminderNotifications' | 'commentNotifications'>, 
    value: boolean
  ) => {
    switch(setting) {
      case 'notificationsEnabled':
        setNotificationsEnabled(value);
        localStorage.setItem('notificationsEnabled', value.toString());
        break;
      case 'reminderNotifications':
        setReminderNotifications(value);
        localStorage.setItem('reminderNotifications', value.toString());
        break;
      case 'commentNotifications':
        setCommentNotifications(value);
        localStorage.setItem('commentNotifications', value.toString());
        break;
    }
  };
  
  // Helper to apply theme to document
  const applyTheme = (selectedTheme: ThemePreference) => {
    if (selectedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (selectedTheme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      // System preference
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };
  
  // Helper to apply font size to document
  const applyFontSize = (size: FontSize) => {
    document.documentElement.dataset.fontSize = size;
    
    // Apply base font size
    const fontSizes = {
      small: '14px',
      medium: '16px',
      large: '18px'
    };
    
    document.documentElement.style.fontSize = fontSizes[size];
  };
  
  // Apply settings on initial load
  useEffect(() => {
    applyTheme(theme);
    applyFontSize(fontSize);
    
    // Listen for system theme changes if using system preference
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        applyTheme('system');
      }
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme, fontSize]);
  
  // Create the context value
  const contextValue: AppSettings = {
    theme,
    handPreference,
    fontSize,
    notificationsEnabled,
    reminderNotifications,
    commentNotifications,
    updateTheme,
    updateHandPreference,
    updateFontSize,
    updateNotifications
  };
  
  return (
    <SettingsContext.Provider value={contextValue}>
      {children}
    </SettingsContext.Provider>
  );
}

// Custom hook to use settings
export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}