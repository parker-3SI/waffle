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
  
  // Handle logout
  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      // Clear all queries from cache
      queryClient.clear();
      toast({ title: "Logged out successfully" });
    } catch (error) {
      toast({ 
        title: "Logout failed", 
        variant: "destructive" 
      });
    }
  };

  return (
    <PageLayout>
      <div className="p-4 space-y-6">
        {/* Profile Header */}
        <div className="flex items-center space-x-4">
          <Avatar className="h-16 w-16 border-2 border-primary">
            <AvatarImage src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80" />
            <AvatarFallback>{user?.username?.[0]?.toUpperCase()}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-xl font-bold">{user?.username || 'User'}</h1>
            <div className="flex items-center mt-1">
              <Badge variant="outline" className="text-xs">Member since April 2025</Badge>
            </div>
          </div>
        </div>

        {/* Settings Tabs */}
        <Tabs defaultValue="preferences" className="w-full">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="preferences" className="text-xs">Preferences</TabsTrigger>
            <TabsTrigger value="notifications" className="text-xs">Notifications</TabsTrigger>
            <TabsTrigger value="account" className="text-xs">Account</TabsTrigger>
          </TabsList>
          
          {/* Preferences Tab */}
          <TabsContent value="preferences" className="space-y-4 pt-4">
            {/* Hand Preference Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Hand Preference</CardTitle>
                <CardDescription>
                  Optimize controls for your dominant hand
                </CardDescription>
              </CardHeader>
              <CardContent className="pb-2">
                <div className="flex gap-2">
                  <Button
                    variant={handPreference === 'left' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center gap-2"
                    onClick={() => updateHandPreference('left')}
                  >
                    <PanelLeft className="h-4 w-4" />
                    Left-handed
                  </Button>
                  <Button
                    variant={handPreference === 'right' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center gap-2"
                    onClick={() => updateHandPreference('right')}
                  >
                    <PanelRight className="h-4 w-4" />
                    Right-handed
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            {/* Theme Preference Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Theme</CardTitle>
                <CardDescription>
                  Choose your preferred color theme
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button
                    variant={theme === 'light' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center gap-2"
                    onClick={() => updateTheme('light')}
                  >
                    <Sun className="h-4 w-4" />
                    Light
                  </Button>
                  <Button
                    variant={theme === 'dark' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center gap-2"
                    onClick={() => updateTheme('dark')}
                  >
                    <Moon className="h-4 w-4" />
                    Dark
                  </Button>
                  <Button
                    variant={theme === 'system' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center gap-2"
                    onClick={() => updateTheme('system')}
                  >
                    <Monitor className="h-4 w-4" />
                    System
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-4 pt-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Notification Settings</CardTitle>
                <CardDescription>
                  Configure how you receive notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Bell className="h-4 w-4" />
                    <span className="text-sm font-medium">Enable Notifications</span>
                  </div>
                  <Switch 
                    checked={notificationsEnabled} 
                    onCheckedChange={(value) => updateNotifications('notificationsEnabled', value)} 
                  />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium">Waffle Day Reminders</div>
                    <div className="text-xs text-muted-foreground">
                      Get reminders when it's time to post
                    </div>
                  </div>
                  <Switch 
                    checked={reminderNotifications} 
                    onCheckedChange={(value) => updateNotifications('reminderNotifications', value)}
                    disabled={!notificationsEnabled}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium">Comment Notifications</div>
                    <div className="text-xs text-muted-foreground">
                      Get notified when someone comments on your videos
                    </div>
                  </div>
                  <Switch 
                    checked={commentNotifications} 
                    onCheckedChange={(value) => updateNotifications('commentNotifications', value)}
                    disabled={!notificationsEnabled}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Account Tab */}
          <TabsContent value="account" className="space-y-4 pt-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Account Settings</CardTitle>
                <CardDescription>
                  Manage your account preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4" />
                  <span className="text-sm font-medium">Username:</span>
                  <span className="text-sm">{user?.username}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Settings className="h-4 w-4" />
                  <span className="text-sm font-medium">Account Status:</span>
                  <Badge>Active</Badge>
                </div>
              </CardContent>
              <CardFooter>
                <Button 
                  variant="destructive" 
                  className="w-full flex items-center justify-center gap-2"
                  onClick={handleLogout}
                  disabled={logoutMutation.isPending}
                >
                  <LogOut className="h-4 w-4" />
                  {logoutMutation.isPending ? "Logging out..." : "Logout"}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
}