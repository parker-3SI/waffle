import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Send } from 'lucide-react';

interface CommentFormProps {
  videoId: number;
  section: string;
  username: string;
  onSubmit?: (text: string) => Promise<void> | void;
  inline?: boolean;
}

export function CommentForm({ 
  videoId, 
  section, 
  username, 
  onSubmit,
  inline = false 
}: CommentFormProps) {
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
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    
    if (onSubmit) {
      // Use external submit handler if provided (for story view)
      await onSubmit(text);
      setText('');
    } else {
      // Use internal mutation otherwise
      mutation.mutate();
    }
  };
  
  if (inline) {
    // Story-style minimal comment input
    return (
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a comment..."
          className="flex-1 bg-black/30 border-primary/30 focus-visible:ring-primary/30"
          autoFocus
        />
        <Button 
          type="submit" 
          size="icon"
          variant="outline"
          disabled={!text.trim() || mutation.isPending}
          className="h-10 w-10 rounded-full border-primary/30 bg-black/50 hover:bg-primary/20"
        >
          <Send size={18} className="text-primary" />
        </Button>
      </form>
    );
  }
  
  // Standard comment form
  return (
    <form onSubmit={handleSubmit} className="p-3 border-b">
      <div className="flex gap-2 items-center">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a comment..."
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