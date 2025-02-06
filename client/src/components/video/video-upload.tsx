import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { VideoIcon } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";

export function VideoUpload({ groupId }: { groupId: number }) {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      // In a real app, we would upload to a storage service
      // For now, we'll just pretend and use a mock URL
      const mockVideoUrl = "https://example.com/video.mp4";
      
      await apiRequest("POST", `/api/groups/${groupId}/videos`, {
        videoUrl: mockVideoUrl,
        description: "Weekly update"
      });

      queryClient.invalidateQueries({ queryKey: [`/api/groups/${groupId}/videos`] });
      toast({ title: "Video uploaded successfully" });
    } catch (error) {
      toast({ 
        title: "Failed to upload video", 
        variant: "destructive" 
      });
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="flex justify-center">
      <Button
        variant="outline"
        className="w-full"
        disabled={isUploading}
      >
        <label className="flex items-center cursor-pointer">
          <VideoIcon className="mr-2 h-4 w-4" />
          {isUploading ? "Uploading..." : "Upload Weekly Update"}
          <input
            type="file"
            accept="video/*"
            className="hidden"
            onChange={handleUpload}
            disabled={isUploading}
          />
        </label>
      </Button>
    </div>
  );
}
