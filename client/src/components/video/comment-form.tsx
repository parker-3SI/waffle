import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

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
      // No toast notifications/confirmations per user requirement
    },
    onError: (error: Error) => {
      console.error('Error adding comment:', error);
      // No toast error messages either, just log to console
    }
  });
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    mutation.mutate();
  };
  
  return (
    <form onSubmit={handleSubmit} className="p-3 border-b">
      <div className="flex gap-2 items-center">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Add a comment...`}
          className="min-h-[40px] resize-none flex-1"
        />
        <Button 
          type="submit" 
          size="sm"
          disabled={!text.trim() || mutation.isPending}
          className="whitespace-nowrap"
        >
          {mutation.isPending ? 'Posting...' : 'Post'}
        </Button>
      </div>
    </form>
  );
}