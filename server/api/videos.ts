import express from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { insertVideoSchema, insertCommentSchema } from '@shared/schema';

const router = express.Router();

// Middleware to ensure a user is available in dev mode
const ensureUser = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Get videos for a specific group
router.get('/group/:groupId', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    if (isNaN(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    // Ensure user is a member of the group
    const isMember = await storage.isGroupMember(groupId, req.user!.id);
    if (!isMember) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }
    
    const videos = await storage.getGroupVideos(groupId);
    
    // Get the associated prompt for each video
    const videosWithPrompts = await Promise.all(videos.map(async (video) => {
      let prompt = null;
      if (video.promptId) {
        prompt = await storage.getPrompt(video.promptId);
      }
      return {
        ...video,
        prompt
      };
    }));
    
    res.json(videosWithPrompts);
  } catch (error) {
    console.error('Error fetching group videos:', error);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// Get videos for the current user
router.get('/my-videos', ensureUser, async (req, res) => {
  try {
    const videos = await storage.getUserVideos(req.user!.id);
    
    // Get the associated prompt for each video
    const videosWithPrompts = await Promise.all(videos.map(async (video) => {
      let prompt = null;
      if (video.promptId) {
        prompt = await storage.getPrompt(video.promptId);
      }
      return {
        ...video,
        prompt
      };
    }));
    
    res.json(videosWithPrompts);
  } catch (error) {
    console.error('Error fetching user videos:', error);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// Get a specific video by ID
router.get('/:videoId', ensureUser, async (req, res) => {
  try {
    const videoId = parseInt(req.params.videoId);
    if (isNaN(videoId)) {
      return res.status(400).json({ error: 'Invalid video ID' });
    }
    
    const video = await storage.getVideo(videoId);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // Ensure user is a member of the group
    const isMember = await storage.isGroupMember(video.groupId, req.user!.id);
    if (!isMember) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }
    
    // Get the prompt if it exists
    let prompt = null;
    if (video.promptId) {
      prompt = await storage.getPrompt(video.promptId);
    }
    
    // Get comments for the video
    const comments = await storage.getVideoComments(videoId);
    
    // Organize comments by section
    const commentsBySection: Record<string, any[]> = {};
    
    if (prompt && prompt.sections) {
      // Initialize all sections with empty arrays
      for (const section of prompt.sections) {
        commentsBySection[section] = [];
      }
    }
    
    // Add comments to their sections
    for (const comment of comments) {
      if (!commentsBySection[comment.section]) {
        commentsBySection[comment.section] = [];
      }
      
      // Get likes count
      const likes = await storage.getCommentLikes(comment.id);
      const isLikedByCurrentUser = await storage.isCommentLiked(comment.id, req.user!.id);
      
      commentsBySection[comment.section].push({
        ...comment,
        likesCount: likes.length,
        isLiked: isLikedByCurrentUser
      });
    }
    
    res.json({
      ...video,
      prompt,
      commentsBySection
    });
  } catch (error) {
    console.error('Error fetching video:', error);
    res.status(500).json({ error: 'Failed to fetch video' });
  }
});

// Upload a new video
router.post('/', ensureUser, async (req, res) => {
  try {
    // Extended schema with additional fields
    const schema = z.object({
      videoUrl: z.string().url(),
      groupId: z.number().int().positive(),
      promptId: z.number().int().positive().optional(),
      // Video will expire in 24 hours by default
      expiresAt: z.date().optional()
    });
    
    const data = schema.parse(req.body);
    
    // Ensure user is a member of the group
    const isMember = await storage.isGroupMember(data.groupId, req.user!.id);
    if (!isMember) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }
    
    // If promptId is provided, ensure it exists
    if (data.promptId) {
      const prompt = await storage.getPrompt(data.promptId);
      if (!prompt) {
        return res.status(404).json({ error: 'Prompt not found' });
      }
    }
    
    const video = await storage.createVideo({
      videoUrl: data.videoUrl,
      groupId: data.groupId,
      userId: req.user!.id,
      promptId: data.promptId || null,
      expiresAt: data.expiresAt
    });
    
    res.status(201).json(video);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid video data', details: error.errors });
    }
    
    console.error('Error creating video:', error);
    res.status(500).json({ error: 'Failed to create video' });
  }
});

// Add a comment to a video
router.post('/:videoId/comments', ensureUser, async (req, res) => {
  try {
    const videoId = parseInt(req.params.videoId);
    if (isNaN(videoId)) {
      return res.status(400).json({ error: 'Invalid video ID' });
    }
    
    const video = await storage.getVideo(videoId);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // Ensure user is a member of the group
    const isMember = await storage.isGroupMember(video.groupId, req.user!.id);
    if (!isMember) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }
    
    // Validate comment data
    const schema = z.object({
      section: z.string().min(1),
      text: z.string().min(1)
    });
    
    const { section, text } = schema.parse(req.body);
    
    // If there's a prompt, verify that the section exists
    if (video.promptId) {
      const prompt = await storage.getPrompt(video.promptId);
      if (prompt && !prompt.sections.includes(section)) {
        return res.status(400).json({ 
          error: 'Invalid section', 
          validSections: prompt.sections 
        });
      }
    }
    
    const comment = await storage.createComment({
      videoId,
      userId: req.user!.id,
      section,
      text
    });
    
    res.status(201).json(comment);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid comment data', details: error.errors });
    }
    
    console.error('Error creating comment:', error);
    res.status(500).json({ error: 'Failed to create comment' });
  }
});

// Like a comment
router.post('/comments/:commentId/like', ensureUser, async (req, res) => {
  try {
    const commentId = parseInt(req.params.commentId);
    if (isNaN(commentId)) {
      return res.status(400).json({ error: 'Invalid comment ID' });
    }
    
    const like = await storage.likeComment(commentId, req.user!.id);
    
    res.status(201).json(like);
  } catch (error) {
    console.error('Error liking comment:', error);
    res.status(500).json({ error: 'Failed to like comment' });
  }
});

// Unlike a comment
router.delete('/comments/:commentId/like', ensureUser, async (req, res) => {
  try {
    const commentId = parseInt(req.params.commentId);
    if (isNaN(commentId)) {
      return res.status(400).json({ error: 'Invalid comment ID' });
    }
    
    await storage.unlikeComment(commentId, req.user!.id);
    
    res.status(200).json({ message: 'Successfully unliked comment' });
  } catch (error) {
    console.error('Error unliking comment:', error);
    res.status(500).json({ error: 'Failed to unlike comment' });
  }
});

export default router;