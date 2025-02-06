import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VideoUpload } from "@/components/video/video-upload";
import { VideoPlayer } from "@/components/video/video-player";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Group, Video } from "@shared/schema";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { UserPlus } from "lucide-react";

type GroupWithMembership = Group & { isMember: boolean };

export function GroupCard({ group }: { group: GroupWithMembership }) {
  const { toast } = useToast();
  const { data: videos } = useQuery<Video[]>({
    queryKey: [`/api/groups/${group.id}/videos`],
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/groups/${group.id}/join`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/groups'] });
      toast({ title: "Successfully joined group" });
    },
    onError: () => {
      toast({ 
        title: "Failed to join group", 
        variant: "destructive" 
      });
    }
  });

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <div>
          <CardTitle className="text-xl">{group.name}</CardTitle>
          <p className="text-sm text-muted-foreground">{group.description}</p>
        </div>
        {!group.isMember && (
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => joinMutation.mutate()}
            disabled={joinMutation.isPending}
          >
            <UserPlus className="h-4 w-4 mr-2" />
            {joinMutation.isPending ? "Joining..." : "Join Group"}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {group.isMember && <VideoUpload groupId={group.id} />}

          <div className="space-y-6">
            {videos?.map((video) => (
              <div key={video.id} className="space-y-2">
                <VideoPlayer url={video.videoUrl} />
                <div className="flex justify-between items-center px-1">
                  <span className="text-sm text-muted-foreground">
                    {format(new Date(video.postedAt), 'MMM d, yyyy')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}