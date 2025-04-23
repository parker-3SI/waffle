import { useCallback, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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

// Function to get initials from a username
const getInitials = (name: string): string => {
  if (!name) return '?';
  
  // Split by spaces and get first letters of each word
  const parts = name.split(' ');
  if (parts.length === 1) {
    return name.charAt(0).toUpperCase();
  }
  
  // For multi-word names, take first letter of first and last word
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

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
  
  // Format timestamp for better readability
  const formattedTime = format(new Date(createdAt), 'MMM d, h:mm a');
  
  return (
    <div className="flex gap-3 py-3 border-b last:border-0">
      <div>
        <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
          <AvatarFallback>{getInitials(username)}</AvatarFallback>
        </Avatar>
      </div>
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-1">
          <span className="font-medium text-sm">{username}</span>
          <span className="text-xs text-muted-foreground ml-1">
            {formattedTime}
          </span>
        </div>
        <p className="mt-1 text-sm">{text}</p>
        <div className="flex items-center mt-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="flex items-center gap-1 text-xs px-2 h-7" 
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