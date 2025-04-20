import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Home, LogOut, User, Users, Video } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Link, useLocation } from "wouter";

const AVATAR_URLS = [
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80",
  "https://images.unsplash.com/photo-1544724107-6d5c4caaff30",
  "https://images.unsplash.com/photo-1544725176-7c40e5a71c5e",
  "https://images.unsplash.com/photo-1568602471122-7832951cc4c5",
  "https://images.unsplash.com/photo-1499557354967-2b2d8910bcca",
  "https://images.unsplash.com/photo-1503235930437-8c6293ba41f5"
];

export function PageLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const avatarUrl = AVATAR_URLS[Math.floor(Math.random() * AVATAR_URLS.length)];
  const [location] = useLocation();
  
  return (
    <div className="min-h-screen bg-background flex flex-col max-w-md mx-auto border-x border-border/30">
      {/* Mobile phone frame styling */}
      <header className="border-b sticky top-0 z-50 bg-background">
        <div className="px-4 py-3 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <img 
              src="/images/weekly_waffle_logo.png" 
              alt="Weekly Waffle Logo" 
              className="h-8 w-8"
            />
            <h1 className="text-lg font-bold">Weekly Waffle</h1>
          </div>

          <div className="flex items-center">
            <Avatar className="h-8 w-8">
              <AvatarImage src={avatarUrl} />
              <AvatarFallback>{user?.username[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pb-16">
        {children}
      </main>

      {/* Mobile bottom navigation bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-background border-t p-2 flex justify-around items-center max-w-md mx-auto">
        <Link to="/">
          <Button 
            variant={location === "/" ? "default" : "ghost"} 
            size="icon" 
            className="flex flex-col items-center h-auto py-1 px-3 gap-1"
          >
            <Home className="h-5 w-5" />
            <span className="text-xs">Home</span>
          </Button>
        </Link>
        <Link to="/groups">
          <Button 
            variant={location.startsWith("/groups") ? "default" : "ghost"} 
            size="icon" 
            className="flex flex-col items-center h-auto py-1 px-3 gap-1"
          >
            <Users className="h-5 w-5" />
            <span className="text-xs">Groups</span>
          </Button>
        </Link>
        <Link to="/videos">
          <Button 
            variant={location.startsWith("/videos") ? "default" : "ghost"} 
            size="icon" 
            className="flex flex-col items-center h-auto py-1 px-3 gap-1"
          >
            <Video className="h-5 w-5" />
            <span className="text-xs">Videos</span>
          </Button>
        </Link>
        <Link to="/profile">
          <Button 
            variant={location.startsWith("/profile") ? "default" : "ghost"} 
            size="icon" 
            className="flex flex-col items-center h-auto py-1 px-3 gap-1"
          >
            <User className="h-5 w-5" />
            <span className="text-xs">Profile</span>
          </Button>
        </Link>
      </nav>
    </div>
  );
}
