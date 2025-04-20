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
      <div className="p-3 space-y-4">
        {/* Profile Header */}
        <div className="flex items-center space-x-3">
          <Avatar className="h-12 w-12 border-2 border-primary">
            <AvatarImage src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80" />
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
            {/* Hand Preference Card */}
            <Card className="overflow-hidden">
              <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className="text-sm">Hand Preference</CardTitle>
                <CardDescription className="text-xs">
                  Optimize controls for your dominant hand
                </CardDescription>
              </CardHeader>
              <CardContent className="pb-3 px-3">
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant={handPreference === 'left' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center gap-1 h-8"
                    onClick={() => updateHandPreference('left')}
                  >
                    <PanelLeft className="h-3 w-3" />
                    <span className="text-xs">Left</span>
                  </Button>
                  <Button
                    size="sm"
                    variant={handPreference === 'right' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center gap-1 h-8"
                    onClick={() => updateHandPreference('right')}
                  >
                    <PanelRight className="h-3 w-3" />
                    <span className="text-xs">Right</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            {/* Theme Preference Card */}
            <Card className="overflow-hidden">
              <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className="text-sm">Theme</CardTitle>
                <CardDescription className="text-xs">
                  Choose your preferred color theme
                </CardDescription>
              </CardHeader>
              <CardContent className="px-3 pb-3">
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant={theme === 'light' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center h-8"
                    onClick={() => updateTheme('light')}
                  >
                    <Sun className="h-3 w-3 mr-1" />
                    <span className="text-xs">Light</span>
                  </Button>
                  <Button
                    size="sm"
                    variant={theme === 'dark' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center h-8"
                    onClick={() => updateTheme('dark')}
                  >
                    <Moon className="h-3 w-3 mr-1" />
                    <span className="text-xs">Dark</span>
                  </Button>
                  <Button
                    size="sm"
                    variant={theme === 'system' ? 'default' : 'outline'}
                    className="flex-1 flex items-center justify-center h-8"
                    onClick={() => updateTheme('system')}
                  >
                    <Monitor className="h-3 w-3 mr-1" />
                    <span className="text-xs">Auto</span>
                  </Button>
                </div>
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
              <CardContent className="space-y-3 px-3 pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Bell className="h-3 w-3" />
                    <span className="text-xs font-medium">Enable Notifications</span>
                  </div>
                  <Switch 
                    checked={notificationsEnabled} 
                    onCheckedChange={(value) => updateNotifications('notificationsEnabled', value)} 
                  />
                </div>
                
                <Separator className="my-1" />
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5 flex-1 pr-2">
                    <div className="text-xs font-medium">Waffle Day Reminders</div>
                    <div className="text-xs text-muted-foreground">
                      When it's time to post
                    </div>
                  </div>
                  <Switch 
                    checked={reminderNotifications} 
                    onCheckedChange={(value) => updateNotifications('reminderNotifications', value)}
                    disabled={!notificationsEnabled}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5 flex-1 pr-2">
                    <div className="text-xs font-medium">Comment Notifications</div>
                    <div className="text-xs text-muted-foreground">
                      When someone comments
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