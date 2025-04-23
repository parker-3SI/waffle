import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Loader2 } from 'lucide-react';
import CommentItem from './comment-item';
import CommentForm from './comment-form';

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

interface CommentsSectionProps {
  videoId: number;
  sections: string[];
  username: string;
}

export default function CommentsSection({ videoId, sections, username }: CommentsSectionProps) {
  const [activeSection, setActiveSection] = useState(sections[0]);
  
  const { data: comments, isLoading, error } = useQuery<Comment[]>({
    queryKey: [`/api/videos/${videoId}/comments`],
    enabled: !!videoId
  });
  
  if (isLoading) {
    return (
      <div className="flex justify-center p-6">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="p-6 text-center text-red-500">
        Failed to load comments
      </div>
    );
  }
  
  // Filter comments by section
  const filteredComments = comments?.filter(comment => 
    activeSection === 'All' || comment.section === activeSection
  ) || [];
  
  return (
    <div className="bg-card rounded-md shadow-sm border overflow-hidden">
      <div className="p-4 bg-muted/20">
        <h3 className="text-xl font-semibold">Comments</h3>
      </div>
      
      <Tabs defaultValue={sections[0]} onValueChange={setActiveSection}>
        <div className="px-4 pt-2">
          <TabsList className="w-full justify-start">
            {sections.map(section => (
              <TabsTrigger key={section} value={section}>
                {section}
              </TabsTrigger>
            ))}
            {sections.length > 1 && (
              <TabsTrigger value="All">All</TabsTrigger>
            )}
          </TabsList>
        </div>
        
        {sections.map(section => (
          <TabsContent key={section} value={section} className="mt-0">
            <CommentForm 
              videoId={videoId} 
              section={section}
              username={username}
            />
            
            {filteredComments.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                No comments yet. Be the first to comment!
              </div>
            ) : (
              <div className="max-h-[400px] overflow-y-auto">
                {filteredComments.map(comment => (
                  <CommentItem key={comment.id} {...comment} />
                ))}
              </div>
            )}
          </TabsContent>
        ))}
        
        {sections.length > 1 && (
          <TabsContent value="All" className="mt-0">
            <div className="p-4 text-center text-sm text-muted-foreground">
              Select a specific section to add a new comment
            </div>
            
            <Separator />
            
            {filteredComments.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                No comments yet across any sections
              </div>
            ) : (
              <div className="max-h-[400px] overflow-y-auto">
                {filteredComments.map(comment => (
                  <CommentItem key={comment.id} {...comment} />
                ))}
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}