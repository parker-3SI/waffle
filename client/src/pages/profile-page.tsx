import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useSettings, FontSize } from "@/hooks/use-settings";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { 
  PanelLeft, 
  PanelRight, 
  Sun, 
  Moon, 
  Monitor, 
  User, 
  Settings, 
  LogOut,
  Bell,
  Type
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { queryClient } from "@/lib/queryClient";

export default function ProfilePage() {
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  
  // Get all settings from the global context
  const { 
    handPreference, 
    theme, 
    fontSize,
    notificationsEnabled, 
    reminderNotifications, 
    commentNotifications,
    updateHandPreference,
    updateTheme,
    updateFontSize,
    updateNotifications
  } = useSettings();
  
  // Handle logout - no confirmation popup
  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        // Clear all queries from cache
        queryClient.clear();
      }
    });
  };

  return (
    <PageLayout>
      <div className="p-3 space-y-4">
        {/* Profile Header */}
        <div className="flex items-center space-x-3">
          <Avatar className="h-12 w-12 border-2 border-primary bg-primary text-black font-bold">
            <AvatarFallback>{user?.username?.[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-base font-bold">{user?.username || 'User'}</h1>
            <div className="flex items-center mt-0.5">
              <Badge variant="outline" className="text-xs">Member since April 2025</Badge>
            </div>
          </div>
        </div>

        {/* Settings Tabs */}
        <Tabs defaultValue="preferences" className="w-full">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="preferences" className="text-xs px-1">Preferences</TabsTrigger>
            <TabsTrigger value="notifications" className="text-xs px-1">Notifications</TabsTrigger>
            <TabsTrigger value="account" className="text-xs px-1">Account</TabsTrigger>
          </TabsList>
          
          {/* Preferences Tab */}
          <TabsContent value="preferences" className="space-y-4 pt-4">
            <Card className="overflow-hidden">
              <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className="text-sm">User Preferences</CardTitle>
                <CardDescription className="text-xs">
                  Personalize your Waffle experience
                </CardDescription>
              </CardHeader>
              <CardContent className="p-8 flex flex-col items-center justify-center text-center">
                <div className="mb-3 p-3 rounded-full bg-primary/10 inline-block">
                  <Settings className="h-6 w-6 text-primary" style={{ color: '#FFEA00' }} />
                </div>
                <h3 className="text-sm font-bold mb-1" style={{ color: '#FFEA00' }}>Coming Soon</h3>
                <p className="text-xs text-muted-foreground max-w-[200px]">
                  User preferences will be available in an upcoming update.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-4 pt-4">
            <Card className="overflow-hidden">
              <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className="text-sm">Notification Settings</CardTitle>
                <CardDescription className="text-xs">
                  Configure how you receive notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="p-8 flex flex-col items-center justify-center text-center">
                <div className="mb-3 p-3 rounded-full bg-primary/10 inline-block">
                  <Bell className="h-6 w-6 text-primary" style={{ color: '#FFEA00' }} />
                </div>
                <h3 className="text-sm font-bold mb-1" style={{ color: '#FFEA00' }}>Coming Soon</h3>
                <p className="text-xs text-muted-foreground max-w-[200px]">
                  Notification settings will be available in an upcoming update.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Account Tab */}
          <TabsContent value="account" className="space-y-4 pt-4">
            <Card className="overflow-hidden">
              <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className="text-sm">Account Settings</CardTitle>
                <CardDescription className="text-xs">
                  Manage your account preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 px-3 pb-3">
                <div className="flex items-center space-x-2">
                  <User className="h-3 w-3" />
                  <span className="text-xs font-medium">Username:</span>
                  <span className="text-xs">{user?.username}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Settings className="h-3 w-3" />
                  <span className="text-xs font-medium">Account Status:</span>
                  <Badge className="text-xs h-5 px-1.5 py-0">Active</Badge>
                </div>
              </CardContent>
              <CardFooter className="px-3 pb-3 pt-0">
                <Button 
                  size="sm"
                  variant="destructive" 
                  className="w-full flex items-center justify-center gap-1.5 h-8"
                  onClick={handleLogout}
                  disabled={logoutMutation.isPending}
                >
                  <LogOut className="h-3 w-3" />
                  <span className="text-xs">{logoutMutation.isPending ? "Logging out..." : "Logout"}</span>
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
}