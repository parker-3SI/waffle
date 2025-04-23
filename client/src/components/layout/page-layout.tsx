import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Home, LogOut, User, Users, Video } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Link, useLocation } from "wouter";
import { getInitials } from "@/components/video/utils";

export function PageLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  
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
              src="/images/round_waffle_logo.png" 
              alt="Waffle Logo" 
              className="h-8 w-8 object-contain"
              style={{ filter: "brightness(0) invert(95%) sepia(77%) saturate(2984%) hue-rotate(5deg) brightness(110%) contrast(108%)" }}
            />
          </Link>
          
          {/* Center: Waffle Wordmark */}
          <img 
            src="/images/waffle_wordmark.png" 
            alt="Waffle" 
            className="h-8"
            style={{ 
              filter: "brightness(0) invert(95%) sepia(77%) saturate(2984%) hue-rotate(5deg) brightness(110%) contrast(108%)",
              margin: "0 auto",
              display: "block"
            }}
          />
          
          {/* Right: Profile Button */}
          <Link to="/profile">
            <Avatar className="h-8 w-8 cursor-pointer hover:opacity-90 transition-all border-2 rounded-full text-black text-xs font-bold"
              style={{ borderColor: 'rgba(255, 234, 0, 0.5)' }}
            >
              <AvatarFallback style={{ backgroundColor: '#FFEA00', color: 'black', fontWeight: 'bold' }}>
                {user?.username ? getInitials(user.username) : "U"}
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
