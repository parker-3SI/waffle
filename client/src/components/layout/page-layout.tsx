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
  
  return (
    <div className="flex flex-col min-h-screen bg-black text-white">
      {/* App header */}
      <header className="sticky top-0 z-40 bg-black">
        <div className="px-4 py-3 flex justify-between items-center">
          {/* Left: Logo Button (Home) */}
          <Link 
            to="/" 
            className="flex items-center hover:opacity-80 active:scale-95 transition-all duration-150"
            title="Go to home page"
          >
            <img 
              src="/images/waffle_logo.png" 
              alt="Waffle Logo" 
              className="h-8 w-8"
            />
          </Link>
          
          {/* Center: Waffle Wordmark */}
          <img 
            src="/images/waffle_wordmark.png" 
            alt="Waffle" 
            className="h-8"
            style={{ 
              filter: "drop-shadow(0 0 2px rgba(255, 234, 0, 0.3))",
              margin: "0 auto",
              display: "block"
            }}
          />
          
          {/* Right: Profile Button */}
          <Link to="/profile">
            <Avatar 
              className="h-8 w-8 cursor-pointer hover:opacity-90 transition-all"
              style={{ border: '2px solid rgba(255, 234, 0, 0.5)' }}
            >
              <AvatarImage src={avatarUrl} />
              <AvatarFallback style={{ backgroundColor: '#333', color: '#FFEA00' }}>
                {user?.username[0]?.toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </Link>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pb-24">
        {children}
      </main>
    </div>
  );
}
