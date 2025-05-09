import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { CommentForm } from '@/components/video/comment-form';
import { CommentItem } from '@/components/video/comment-item';
import { X, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { getInitials } from '@/components/video/utils';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';

// Add progress animation to tailwind.config.js
import '@/styles/progress-animation.css';

// Progress bar component for story-like experience
const ProgressBar = ({ index, total, active }: { index: number; total: number; active: boolean }) => (
  <div className="h-1 bg-white/20 rounded-full overflow-hidden flex-1 mx-0.5">
    <div 
      className={`h-full ${active ? 'animate-progress bg-primary' : index < (active ? 1 : 0) ? 'bg-primary' : 'bg-transparent'}`}
      style={{ animationPlayState: active ? 'running' : 'paused' }}
    />
  </div>
);

interface Comment {
  id: number;
  videoId: number;
  userId: number;
  section: string;
  text: string;
  createdAt: string;
  username: string;
}

export default function WaffleStoryPage() {
  const [, params] = useRoute<{ groupId: string; memberIndex?: string }>(
    '/groups/:groupId/waffles/:memberIndex?'
  );
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  
  // Extract params
  const groupId = params?.groupId ? parseInt(params.groupId) : 0;
  const initialMemberIndex = params?.memberIndex ? parseInt(params.memberIndex) : 0;
  
  // State
  const [currentMemberIndex, setCurrentMemberIndex] = useState(initialMemberIndex);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [isCommenting, setIsCommenting] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [showControls, setShowControls] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Get group data
  const { data: group = {} } = useQuery({
    queryKey: ['/api/groups', groupId],
    retry: false,
    enabled: !!groupId
  });
  
  // Get videos for this group
  const { data: groupVideos = [] } = useQuery({
    queryKey: ['/api/groups', groupId, 'videos', 'normal'],
    enabled: !!groupId,
    retry: false
  });
  
  // Get prompt data
  const { data: promptData = {} } = useQuery({
    queryKey: ['/api/prompts', (group as any).currentPromptId],
    enabled: !!(group as any).currentPromptId
  });
  
  // Derived data
  const sectionNames = (promptData as any).sections || [];
  const members = (group as any).members || [];
  const memberWithVideos = members.map((member: any) => {
    const videos = (groupVideos as any[]).filter((video: any) => video.userId === member.userId) || [];
    return {
      ...member,
      videos,
      displayName: member.username
    };
  }).filter((m: any) => m.videos.length > 0);
  
  const currentMember = memberWithVideos[currentMemberIndex];
  const totalMembers = memberWithVideos.length;
  
  // Get comments for the current video
  const currentVideo = currentMember?.videos[0];
  
  useEffect(() => {
    if (currentVideo?.id) {
      fetch(`/api/videos/${currentVideo.id}/comments`)
        .then(res => res.json())
        .then(data => {
          setComments(data);
        })
        .catch(err => {
          console.error('Error fetching comments', err);
        });
    }
  }, [currentVideo?.id]);
  
  // Helper to get comments for the current section
  const getCurrentSectionComments = () => {
    if (!sectionNames[currentSectionIndex]) return [];
    return comments.filter(c => c.section === sectionNames[currentSectionIndex]);
  };
  
  // Handle video end - move to next section or next member
  const handleVideoEnd = () => {
    if (currentSectionIndex < sectionNames.length - 1) {
      // Move to next section
      setCurrentSectionIndex(prev => prev + 1);
      setIsCommenting(true); // Show commenting UI after section ends
    } else {
      // Move to next member
      handleNextMember();
    }
  };
  
  // Navigation handlers
  const handleNextMember = () => {
    if (currentMemberIndex < totalMembers - 1) {
      setCurrentMemberIndex(prev => prev + 1);
      setCurrentSectionIndex(0);
      setIsCommenting(false);
    } else {
      // End of all waffles
      exitWaffleView();
    }
  };
  
  const handlePrevMember = () => {
    if (currentMemberIndex > 0) {
      setCurrentMemberIndex(prev => prev - 1);
      setCurrentSectionIndex(0);
      setIsCommenting(false);
    }
  };
  
  const exitWaffleView = () => {
    navigate(`/groups/${groupId}`);
  };
  
  // After commenting, resume playback
  const handleCommentSubmit = async (text: string) => {
    if (!text.trim() || !currentVideo) return;
    
    try {
      const response = await fetch(`/api/videos/${currentVideo.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          section: sectionNames[currentSectionIndex], 
          text 
        })
      });
      
      if (response.ok) {
        const newComment = await response.json();
        setComments(prev => [...prev, newComment]);
        setIsCommenting(false); // Close comment UI
        
        // Move to next section or next member
        if (currentSectionIndex < sectionNames.length - 1) {
          setCurrentSectionIndex(prev => prev + 1);
        } else {
          handleNextMember();
        }
      }
    } catch (error) {
      console.error('Error posting comment', error);
      toast({
        title: 'Comment failed',
        description: 'There was an error posting your comment',
        variant: 'destructive'
      });
    }
  };
  
  // Skip commenting
  const handleSkipComment = () => {
    setIsCommenting(false);
    
    // Move to next section or next member
    if (currentSectionIndex < sectionNames.length - 1) {
      setCurrentSectionIndex(prev => prev + 1);
    } else {
      handleNextMember();
    }
  };
  
  // Swipe handling for mobile
  const touchStartX = useRef(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  
  const handleTouchEnd = (e: React.TouchEvent) => {
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;
    
    // Swipe threshold (50px)
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        // Swipe left - next member
        handleNextMember();
      } else {
        // Swipe right - previous member
        handlePrevMember();
      }
    }
  };
  
  // Toggle controls on tap (mobile behavior)
  const handleScreenTap = (e: React.MouseEvent) => {
    // Don't toggle if tapping on a button or comment area
    if ((e.target as HTMLElement).closest('button') || isCommenting) return;
    
    setShowControls(prev => !prev);
    
    // Auto-hide controls after 3 seconds
    if (!showControls) {
      setTimeout(() => setShowControls(false), 3000);
    }
  };
  
  // If no group or members with videos, show placeholder
  if (!group || !memberWithVideos.length) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center">
        <div className="mb-4">
          <img 
            src="/waffle-logo.png" 
            alt="Waffle Logo" 
            className="h-16 w-16" 
            style={{ filter: "invert(1) brightness(1.7)" }}
          />
        </div>
        <p className="text-center mb-4" style={{ color: '#FFEA00' }}>
          No Waffles available
        </p>
        <button 
          onClick={exitWaffleView}
          className="px-4 py-2 rounded-full bg-primary/20 text-primary hover:bg-primary/30 transition-colors"
        >
          Back to Group
        </button>
      </div>
    );
  }
  
  // Map section index to correct video URL
  // For Rose/Thorn we need special handling as they're recorded in reverse
  const getCurrentSectionVideoUrl = () => {
    if (!currentMember?.videos?.length) return '';
    
    // Is this Rose/Thorn prompt?
    const isRoseThorn = sectionNames.some((name: string) => name.toLowerCase().includes('rose')) && 
                         sectionNames.some((name: string) => name.toLowerCase().includes('thorn'));
                         
    // For Rose/Thorn, we need to reverse the videos
    if (isRoseThorn && sectionNames.length === 2) {
      // Rose (index 0) is recorded second, Thorn (index 1) is recorded first
      const videoIndex = currentSectionIndex === 0 ? 1 : 0;
      return currentMember.videos[videoIndex]?.videoUrl || '';
    }
    
    // For other prompts, use direct mapping
    return currentMember.videos[currentSectionIndex]?.videoUrl || 
           currentMember.videos[0]?.videoUrl || '';
  };
  
  return (
    <div 
      className="fixed inset-0 bg-black touch-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={handleScreenTap}
    >
      {/* Story progress bars */}
      <div className="absolute top-0 left-0 right-0 z-20 p-2 flex">
        {sectionNames.map((_: string, i: number) => (
          <ProgressBar 
            key={i} 
            index={i} 
            total={sectionNames.length}
            active={i === currentSectionIndex && !isCommenting}
          />
        ))}
      </div>
      
      {/* Header controls - conditionally visible */}
      {showControls && (
        <div className="absolute top-0 left-0 right-0 z-10 p-4 flex justify-between items-center">
          <button 
            onClick={exitWaffleView}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-black/50 text-white"
          >
            <X size={20} />
          </button>
          
          <div className="flex items-center">
            <div className="h-8 w-8 rounded-full bg-primary/90 flex items-center justify-center text-black font-bold mr-2">
              {getInitials(currentMember?.displayName || '')}
            </div>
            <span className="text-white font-medium">{currentMember?.displayName}</span>
          </div>
          
          <div className="w-8 h-8" /> {/* Placeholder for alignment */}
        </div>
      )}
      
      {/* Main content area */}
      <div className="absolute inset-0 flex items-center justify-center">
        {isCommenting ? (
          // Comment UI when section ends
          <div className="w-full max-w-md mx-auto p-4 animate-fade-in">
            <div className="bg-black/90 rounded-xl overflow-hidden shadow-xl border border-primary/20">
              <div className="p-4 border-b border-primary/10">
                <h3 className="text-xl font-semibold text-center" style={{ color: '#FFEA00' }}>
                  {sectionNames[currentSectionIndex]}
                </h3>
              </div>
              
              <div className="p-4 max-h-60 overflow-y-auto">
                {getCurrentSectionComments().length > 0 ? (
                  getCurrentSectionComments().map(comment => (
                    <CommentItem key={comment.id} {...comment} />
                  ))
                ) : (
                  <p className="text-center text-sm text-muted-foreground py-3">
                    No comments yet for this section
                  </p>
                )}
              </div>
              
              <div className="p-4 bg-black/50">
                <CommentForm 
                  videoId={currentVideo?.id} 
                  section={sectionNames[currentSectionIndex] || ''} 
                  username={currentMember?.displayName || ''}
                  onSubmit={handleCommentSubmit}
                  inline={true}
                />
                
                <button 
                  onClick={handleSkipComment}
                  className="w-full mt-3 py-2 text-sm text-muted-foreground hover:text-white transition-colors"
                >
                  Skip and continue
                </button>
              </div>
            </div>
          </div>
        ) : (
          // Video playback
          <div className="w-full h-full flex items-center justify-center">
            <video
              ref={videoRef}
              src={getCurrentSectionVideoUrl()}
              className="w-full h-full object-contain bg-black"
              autoPlay
              playsInline
              controlsList="nodownload"
              onEnded={handleVideoEnd}
              key={`${currentMemberIndex}-${currentSectionIndex}`} // Force new instance on change
            />
          </div>
        )}
      </div>
      
      {/* Section title overlay */}
      {!isCommenting && showControls && (
        <div className="absolute top-16 left-0 right-0 flex justify-center">
          <div className="px-4 py-1.5 rounded-full bg-black/50 text-primary text-sm font-medium">
            {sectionNames[currentSectionIndex]}
          </div>
        </div>
      )}
      
      {/* Side navigation - conditionally visible */}
      {showControls && !isCommenting && (
        <>
          {currentMemberIndex > 0 && (
            <button 
              onClick={handlePrevMember}
              className="absolute left-2 top-1/2 transform -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center"
            >
              <ChevronLeft className="text-white" />
            </button>
          )}
          
          {currentMemberIndex < totalMembers - 1 && (
            <button 
              onClick={handleNextMember}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 flex items-center justify-center"
            >
              <ChevronRight className="text-white" />
            </button>
          )}
        </>
      )}
      
      {/* Comment button */}
      {!isCommenting && showControls && (
        <button 
          onClick={() => setIsCommenting(true)}
          className="absolute bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-full bg-primary text-black font-medium flex items-center justify-center hover:bg-primary/90 transition-colors"
        >
          <MessageCircle size={18} className="mr-2" />
          Comment
        </button>
      )}
    </div>
  );
}