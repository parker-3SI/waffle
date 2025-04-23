import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { format } from 'date-fns';
import { getInitials } from './utils';

interface CommentItemProps {
  id: number;
  text: string;
  section: string;
  userId: number;
  videoId: number;
  createdAt: string;
  username: string;
  likesCount?: number; // Made optional since we're not using it in MVP
  isLiked?: boolean;   // Made optional since we're not using it in MVP
}

export default function CommentItem({
  text,
  createdAt,
  username = "User",
}: CommentItemProps) {
  
  // Format timestamp for better readability
  const formattedTime = format(new Date(createdAt), 'MMM d, h:mm a');
  
  return (
    <div className="flex gap-3 py-3 border-b last:border-0">
      <div>
        <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
          <AvatarFallback>{username ? username[0].toUpperCase() : '?'}</AvatarFallback>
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
        {/* Like button removed for MVP */}
      </div>
    </div>
  );
}