import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { SettingsProvider } from "@/hooks/use-settings";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth-page";
import HomePage from "@/pages/home-page";
import ProfilePage from "@/pages/profile-page";
import CreateGroupPage from "@/pages/create-group-page";
import GroupViewPage from "@/pages/group-view-page";
import JoinGroupPage from "@/pages/join-group-page";
import VideoRecordPage from "@/pages/video-record-page";
import WaffleStoryPage from "@/pages/waffle-story-page";
import { ProtectedRoute } from "./lib/protected-route";

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <ProtectedRoute path="/" component={HomePage} />
      <ProtectedRoute path="/profile" component={ProfilePage} />
      <ProtectedRoute path="/create-group" component={CreateGroupPage} />
      <ProtectedRoute path="/group/:id" component={GroupViewPage} />
      <Route path="/group/:id/record">
        <VideoRecordPage />
      </Route>
      <ProtectedRoute path="/groups/:groupId/waffles/:memberIndex?" component={WaffleStoryPage} />
      <ProtectedRoute path="/join/:code" component={JoinGroupPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* Settings provider makes preferences available throughout the app */}
        <SettingsProvider>
          <TooltipProvider>
            <Router />
            <Toaster />
          </TooltipProvider>
        </SettingsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
