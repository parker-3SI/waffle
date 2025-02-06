import { AspectRatio } from "@/components/ui/aspect-ratio";

export function VideoPlayer({ url }: { url: string }) {
  return (
    <AspectRatio ratio={16 / 9}>
      <video
        src={url}
        controls
        className="w-full h-full object-cover rounded-md"
      />
    </AspectRatio>
  );
}
