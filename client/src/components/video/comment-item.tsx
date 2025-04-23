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
    <div className="py-2 border-b last:border-0">
      <div className="flex-1">
        <div className="flex flex-wrap items-center gap-1">
          <Avatar className="h-6 w-6 mr-1 bg-primary text-black text-xs font-bold rounded-full">
            <AvatarFallback style={{ backgroundColor: '#FFEA00', color: 'black', fontWeight: 'bold' }}>
              {getInitials(username)}
            </AvatarFallback>
          </Avatar>
          <span className="font-medium text-sm" style={{ color: '#FFEA00' }}>{username}</span>
          <span className="text-xs text-muted-foreground ml-1">
            {formattedTime}
          </span>
        </div>
        <p className="mt-1 text-sm">{text}</p>
      </div>
    </div>
  );
}