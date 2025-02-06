import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LogOut } from "lucide-react";

const AVATAR_URLS = [
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80",
  "https://images.unsplash.com/photo-1544724107-6d5c4caaff30",
  "https://images.unsplash.com/photo-1544725176-7c40e5a71c5e",
  "https://images.unsplash.com/photo-1568602471122-7832951cc4c5",
  "https://images.unsplash.com/photo-1499557354967-2b2d8910bcca",
  "https://images.unsplash.com/photo-1503235930437-8c6293ba41f5"
];

export function PageLayout({ children }: { children: React.ReactNode }) {
  const { user, logoutMutation } = useAuth();
  const avatarUrl = AVATAR_URLS[Math.floor(Math.random() * AVATAR_URLS.length)];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-4">
            <img 
              src="https://images.unsplash.com/photo-1586953208448-b95a79798f07" 
              alt="Weekly Waffle" 
              className="h-8 w-8 rounded-full"
            />
            <h1 className="text-xl font-bold">Weekly Waffle</h1>
          </div>

          <div className="flex items-center space-x-4">
            <Avatar>
              <AvatarImage src={avatarUrl} />
              <AvatarFallback>{user?.username[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="font-medium">{user?.username}</span>
            <Button variant="ghost" size="icon" onClick={() => logoutMutation.mutate()}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto">
        {children}
      </main>
    </div>
  );
}
