import { useCallback, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

interface CommentItemProps {
  id: number;
  text: string;
  section: string;
  userId: number;
  videoId: number;
  createdAt: string;
  username: string;
  likesCount: number;
  isLiked: boolean;
}

export default function CommentItem({
  id,
  text,
  section,
  userId,
  videoId,
  createdAt,
  username,
  likesCount,
  isLiked,
}: CommentItemProps) {
  const [liked, setLiked] = useState(isLiked);
  const [count, setCount] = useState(likesCount);
  const queryClient = useQueryClient();
  
  const likeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', `/api/videos/comments/${id}/like`);
      return res.json();
    },
    onSuccess: (data) => {
      setCount(data.likesCount);
      setLiked(true);
      queryClient.invalidateQueries({ queryKey: [`/api/videos/${videoId}/comments`] });
    }
  });
  
  const unlikeMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('DELETE', `/api/videos/comments/${id}/like`);
      return res.json();
    },
    onSuccess: (data) => {
      setCount(data.likesCount);
      setLiked(false);
      queryClient.invalidateQueries({ queryKey: [`/api/videos/${videoId}/comments`] });
    }
  });
  
  const handleLikeToggle = useCallback(() => {
    if (liked) {
      unlikeMutation.mutate();
    } else {
      likeMutation.mutate();
    }
  }, [liked, likeMutation, unlikeMutation]);
  
  return (
    <div className="flex gap-4 p-3 border-b">
      <div>
        <Avatar>
          <AvatarFallback className="bg-primary text-primary-foreground">{username[0]}</AvatarFallback>
        </Avatar>
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-semibold">{username}</span>
          <span className="text-xs text-muted-foreground">
            {format(new Date(createdAt), 'MMM d, h:mm a')}
          </span>
          <Badge variant="outline" className="ml-auto">{section}</Badge>
        </div>
        <p className="mt-1 text-sm">{text}</p>
        <div className="flex items-center mt-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="flex items-center gap-1 text-xs" 
            onClick={handleLikeToggle}
            disabled={likeMutation.isPending || unlikeMutation.isPending}
          >
            <Heart 
              size={14} 
              className={liked ? "fill-red-500 text-red-500" : ""} 
            />
            <span>{count}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}