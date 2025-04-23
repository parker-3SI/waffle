import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import CommentItem from './comment-item';

interface SectionCommentsProps {
  videoId: number;
  section: string;
}

interface Comment {
  id: number;
  videoId: number;
  userId: number;
  section: string;
  text: string;
  createdAt: string;
  likesCount: number;
  isLiked: boolean;
  username: string;
}

export default function SectionComments({ videoId, section }: SectionCommentsProps) {
  const { data: comments, isLoading, error } = useQuery<Comment[]>({
    queryKey: [`/api/videos/${videoId}/comments`, section],
    queryFn: async () => {
      // Add section as a query parameter to filter comments
      const res = await fetch(`/api/videos/${videoId}/comments?section=${encodeURIComponent(section)}`);
      if (!res.ok) throw new Error('Failed to fetch comments');
      return res.json();
    },
    enabled: !!videoId && !!section
  });
  
  if (isLoading) {
    return (
      <div className="py-6 flex justify-center">
        <Loader2 size={20} className="animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="py-4 text-center text-sm text-muted-foreground">
        Failed to load comments
      </div>
    );
  }
  
  if (!comments || comments.length === 0) {
    return (
      <div className="py-4 text-center text-sm text-muted-foreground">
        No comments yet for this section. Be the first to comment!
      </div>
    );
  }
  
  return (
    <div className="space-y-4">
      {comments.map(comment => (
        <CommentItem
          key={comment.id}
          {...comment}
        />
      ))}
    </div>
  );
}