import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getInitials } from './utils';

interface CommentFormProps {
  videoId: number;
  section: string;
  username: string;
}

export default function CommentForm({ videoId, section, username }: CommentFormProps) {
  const [text, setText] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', `/api/videos/${videoId}/comments`, {
        text,
        section
      });
      return res.json();
    },
    onSuccess: () => {
      setText('');
      queryClient.invalidateQueries({ queryKey: [`/api/videos/${videoId}/comments`] });
      toast({
        title: 'Comment added',
        description: 'Your comment was posted successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to add comment',
        description: error.message,
        variant: 'destructive',
      });
    }
  });
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    mutation.mutate();
  };
  
  return (
    <form onSubmit={handleSubmit} className="flex gap-4 p-3 border-b">
      <div>
        <Avatar>
          <AvatarFallback className="bg-primary text-primary-foreground">
            {getInitials(username)}
          </AvatarFallback>
        </Avatar>
      </div>
      <div className="flex-1">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Comment on "${section}"...`}
          className="min-h-[60px] resize-none mb-2"
        />
        <div className="flex justify-end">
          <Button 
            type="submit" 
            size="sm"
            disabled={!text.trim() || mutation.isPending}
          >
            {mutation.isPending ? 'Posting...' : 'Post Comment'}
          </Button>
        </div>
      </div>
    </form>
  );
}