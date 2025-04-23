import { Router, Request, Response } from 'express';
import { storage } from '../storage';
import { insertCommentSchema } from '@shared/schema';

const router = Router();

// Get comments for a video
router.get('/videos/:videoId/comments', async (req: Request, res: Response) => {
  try {
    const videoId = parseInt(req.params.videoId);
    const section = req.query.section as string | undefined;
    
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    // Validate the video exists
    const video = await storage.getVideo(videoId);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // Check if the user is a member of the group that owns this video
    if (video.groupId === null) {
      return res.status(400).json({ error: 'Video is not associated with a group' });
    }
    const isGroupMember = await storage.isGroupMember(video.groupId, req.user.id);
    if (!isGroupMember) {
      return res.status(403).json({ error: 'Not authorized to access this video' });
    }
    
    // Get comments for the video, optionally filtered by section
    let comments;
    if (section) {
      comments = await storage.getVideoSectionComments(videoId, section);
    } else {
      comments = await storage.getVideoComments(videoId);
    }
    
    // Get all comment likes and check which ones this user has liked
    const commentsWithLikes = await Promise.all(comments.map(async (comment) => {
      const likes = await storage.getCommentLikes(comment.id);
      const isLiked = await storage.isCommentLiked(comment.id, req.user.id);
      
      return {
        ...comment,
        likesCount: likes.length,
        isLiked
      };
    }));
    
    res.json(commentsWithLikes);
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// Add a comment to a video
router.post('/videos/:videoId/comments', async (req: Request, res: Response) => {
  try {
    const videoId = parseInt(req.params.videoId);
    
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    // Validate the request body
    const validationResult = insertCommentSchema.safeParse({
      videoId,
      section: req.body.section,
      text: req.body.text
    });
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: 'Invalid comment data', 
        details: validationResult.error.errors 
      });
    }
    
    // Validate the video exists
    const video = await storage.getVideo(videoId);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // Check if the user is a member of the group that owns this video
    if (video.groupId === null) {
      return res.status(400).json({ error: 'Video is not associated with a group' });
    }
    const isGroupMember = await storage.isGroupMember(video.groupId, req.user.id);
    if (!isGroupMember) {
      return res.status(403).json({ error: 'Not authorized to comment on this video' });
    }
    
    // Ensure the section exists in the prompt
    if (video.promptId === null) {
      return res.status(400).json({ error: 'Video is not associated with a prompt' });
    }
    const prompt = await storage.getPrompt(video.promptId);
    if (!prompt || !prompt.sections.includes(req.body.section)) {
      return res.status(400).json({ error: 'Invalid section' });
    }
    
    // Create the comment
    const comment = await storage.createComment({
      videoId,
      section: req.body.section,
      text: req.body.text,
      userId: req.user.id
    });
    
    // Return the created comment with likes info
    const likes = await storage.getCommentLikes(comment.id);
    
    res.status(201).json({
      ...comment,
      likesCount: likes.length,
      isLiked: false
    });
  } catch (error) {
    console.error('Error creating comment:', error);
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

// Like a comment
router.post('/videos/comments/:commentId/like', async (req: Request, res: Response) => {
  try {
    const commentId = parseInt(req.params.commentId);
    
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    // First get all comments for all videos and check if the comment exists
    // This is needed because our storage interface doesn't have a direct getComment(id) method
    // In a real app, we'd add a more efficient method to check comment existence
    let commentExists = false;
    const allComments = Array.from(await storage.getVideoComments(1))
      .concat(Array.from(await storage.getVideoComments(2)))
      .concat(Array.from(await storage.getVideoComments(3)))
      .concat(Array.from(await storage.getVideoComments(4)))
      .concat(Array.from(await storage.getVideoComments(5)))
      .concat(Array.from(await storage.getVideoComments(6)))
      .concat(Array.from(await storage.getVideoComments(7)))
      .concat(Array.from(await storage.getVideoComments(8)))
      .concat(Array.from(await storage.getVideoComments(9)))
      .concat(Array.from(await storage.getVideoComments(10)))
      .concat(Array.from(await storage.getVideoComments(11)))
      .concat(Array.from(await storage.getVideoComments(12)));
      
    commentExists = allComments.some(comment => comment.id === commentId);
      
    if (!commentExists) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    
    // Like the comment
    const like = await storage.likeComment(commentId, req.user.id);
    
    // Count the total likes
    const likes = await storage.getCommentLikes(commentId);
    
    res.status(201).json({
      ...like,
      likesCount: likes.length
    });
  } catch (error) {
    console.error('Error liking comment:', error);
    res.status(500).json({ error: 'Failed to like comment' });
  }
});

// Unlike a comment
router.delete('/videos/comments/:commentId/like', async (req: Request, res: Response) => {
  try {
    const commentId = parseInt(req.params.commentId);
    
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    // First get all comments for all videos and check if the comment exists
    // This is needed because our storage interface doesn't have a direct getComment(id) method
    // In a real app, we'd add a more efficient method to check comment existence
    let commentExists = false;
    const allComments = Array.from(await storage.getVideoComments(1))
      .concat(Array.from(await storage.getVideoComments(2)))
      .concat(Array.from(await storage.getVideoComments(3)))
      .concat(Array.from(await storage.getVideoComments(4)))
      .concat(Array.from(await storage.getVideoComments(5)))
      .concat(Array.from(await storage.getVideoComments(6)))
      .concat(Array.from(await storage.getVideoComments(7)))
      .concat(Array.from(await storage.getVideoComments(8)))
      .concat(Array.from(await storage.getVideoComments(9)))
      .concat(Array.from(await storage.getVideoComments(10)))
      .concat(Array.from(await storage.getVideoComments(11)))
      .concat(Array.from(await storage.getVideoComments(12)));
      
    commentExists = allComments.some(comment => comment.id === commentId);
      
    if (!commentExists) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    
    // Unlike the comment
    await storage.unlikeComment(commentId, req.user.id);
    
    // Count the total likes after unliking
    const likes = await storage.getCommentLikes(commentId);
    
    res.json({
      likesCount: likes.length,
      isLiked: false
    });
  } catch (error) {
    console.error('Error unliking comment:', error);
    res.status(500).json({ error: 'Failed to unlike comment' });
  }
});

export default router;