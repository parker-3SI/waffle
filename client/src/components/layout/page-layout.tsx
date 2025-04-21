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
    <div className="flex items-center justify-center min-h-screen bg-slate-100 p-4">
      {/* Outer phone frame */}
      <div className="relative w-[320px] h-[650px] bg-black rounded-[3rem] p-3 shadow-xl overflow-hidden">
        {/* Notch */}
        <div className="absolute top-0 left-0 right-0 flex justify-center z-50">
          <div className="w-[120px] h-[25px] bg-black rounded-b-2xl"></div>
        </div>
        
        {/* Screen container */}
        <div className="w-full h-full bg-black rounded-[2.5rem] overflow-hidden flex flex-col relative">
          {/* Status bar */}
          <div className="bg-black h-6 w-full flex justify-between items-center px-6 pt-1">
            <div className="text-[10px] font-medium text-gray-300">9:41</div>
            <div className="flex items-center space-x-1">
              <div className="w-4 h-2.5">
                <svg viewBox="0 0 100 100" className="w-full h-full text-gray-300">
                  <rect x="0" y="40" width="15" height="60" rx="5" fill="currentColor" />
                  <rect x="25" y="30" width="15" height="70" rx="5" fill="currentColor" />
                  <rect x="50" y="20" width="15" height="80" rx="5" fill="currentColor" />
                  <rect x="75" y="10" width="15" height="90" rx="5" fill="currentColor" />
                </svg>
              </div>
              <div className="text-[10px] font-medium text-gray-300">100%</div>
            </div>
          </div>
          
          {/* App header - new design */}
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
              <h1 className="text-xl font-bold" style={{ color: '#FFEA00' }}>
                Waffle
              </h1>
              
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

          <main className="flex-1 overflow-y-auto pb-16">
            {children}
          </main>

          {/* Mobile bottom navigation bar */}
          <nav className="fixed bottom-0 left-1/2 transform -translate-x-1/2 bg-black border-t border-gray-800 p-1.5 flex justify-around items-center w-[290px] rounded-b-[2.5rem]">
            <Link to="/">
              <Button 
                variant="ghost"
                size="icon" 
                className="flex flex-col items-center h-auto py-1 px-3 gap-1 bg-transparent hover:bg-gray-900"
                style={{ color: location === "/" ? '#FFEA00' : 'rgba(255, 234, 0, 0.6)' }}
              >
                <Home className="h-5 w-5" />
                <span className="text-xs">Home</span>
              </Button>
            </Link>
            <Link to="/groups">
              <Button 
                variant="ghost"
                size="icon" 
                className="flex flex-col items-center h-auto py-1 px-3 gap-1 bg-transparent hover:bg-gray-900"
                style={{ color: location.startsWith("/groups") ? '#FFEA00' : 'rgba(255, 234, 0, 0.6)' }}
              >
                <Users className="h-5 w-5" />
                <span className="text-xs">Groups</span>
              </Button>
            </Link>
            <Link to="/videos">
              <Button 
                variant="ghost"
                size="icon" 
                className="flex flex-col items-center h-auto py-1 px-3 gap-1 bg-transparent hover:bg-gray-900"
                style={{ color: location.startsWith("/videos") ? '#FFEA00' : 'rgba(255, 234, 0, 0.6)' }}
              >
                <Video className="h-5 w-5" />
                <span className="text-xs">Videos</span>
              </Button>
            </Link>
            <Link to="/profile">
              <Button 
                variant="ghost"
                size="icon" 
                className="flex flex-col items-center h-auto py-1 px-3 gap-1 bg-transparent hover:bg-gray-900 relative"
                style={{ color: location.startsWith("/profile") ? '#FFEA00' : 'rgba(255, 234, 0, 0.6)' }}
              >
                <User className="h-5 w-5" />
                <span className="text-xs">Profile</span>
                {!location.startsWith("/profile") && 
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FFEA00] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-[#FFEA00]"></span>
                  </span>
                }
              </Button>
            </Link>
          </nav>
        </div>
      </div>
    </div>
  );
}
