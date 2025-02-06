import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VideoUpload } from "@/components/video/video-upload";
import { VideoPlayer } from "@/components/video/video-player";
import { useQuery } from "@tanstack/react-query";
import { Group, Video } from "@shared/schema";
import { format } from "date-fns";

export function GroupCard({ group }: { group: Group }) {
  const { data: videos } = useQuery<Video[]>({
    queryKey: [`/api/groups/${group.id}/videos`],
  });

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl">{group.name}</CardTitle>
        <p className="text-sm text-muted-foreground">{group.description}</p>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <VideoUpload groupId={group.id} />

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