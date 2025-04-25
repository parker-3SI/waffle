import express from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { insertGroupSchema } from '@shared/schema';
import { User } from '@shared/schema';

// Debug helper for group videos logging
function log(...args: any[]) {
  console.log("[Group API]", ...args);
}

const router = express.Router();

// Middleware to ensure a user is available in dev mode
const ensureUser = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Get all groups the user is a member of and public groups (but mark only member groups as isMember)
router.get('/', ensureUser, async (req, res) => {
  try {
    // Get all groups the user is a member of
    const userGroups = await storage.getGroupsByUserId(req.user!.id);
    
    // Get all public groups
    const publicGroups = await storage.getPublicGroups();
    
    // Combine all groups but only mark the user's actual groups as isMember
    const allGroups = [...publicGroups];
    const userGroupIds = new Set(userGroups.map(g => g.id));
    
    // Start with user's groups, including private ones
    for (const group of userGroups) {
      // If not already in allGroups (because it's private), add it
      if (!allGroups.some(g => g.id === group.id)) {
        allGroups.push(group);
      }
    }
    
    // Mark membership status - only true if user is actually a member
    const groupsWithMembership = await Promise.all(
      allGroups.map(async (group) => ({
        ...group,
        isMember: userGroupIds.has(group.id)
      }))
    );
    
    res.json(groupsWithMembership);
  } catch (error) {
    console.error('Error fetching groups:', error);
    res.status(500).json({ error: 'Failed to fetch groups' });
  }
});

// Create a new group
router.post('/', ensureUser, async (req, res) => {
  try {
    // Add validation for the group data
    const validationSchema = insertGroupSchema.extend({
      waffleDay: z.number().min(0).max(6),
      promptMode: z.enum(['single', 'rotate', 'random', 'firstWaffler']),
      promptIds: z.array(z.number()).optional(),
    });
    
    const data = validationSchema.parse(req.body);
    
    // Set initial currentPromptId based on promptMode
    let currentPromptId = null;
    
    // If mode is single and promptIds is provided with at least one ID, use the first ID
    if (data.promptMode === 'single' && data.promptIds && data.promptIds.length > 0) {
      currentPromptId = data.promptIds[0];
    }
    
    const group = await storage.createGroup({
      name: data.name,
      description: data.description || null,
      waffleDay: data.waffleDay,
      promptMode: data.promptMode,
      promptIds: data.promptIds || [],
      isPrivate: data.isPrivate ?? true, // Default to private if not specified
      createdBy: req.user!.id,
      currentPromptId
    });
    
    // Automatically add the creator as an admin
    await storage.joinGroup(group.id, req.user!.id, 'admin');
    
    // Get the group with members for the response
    const updatedGroup = await storage.getGroup(group.id);
    const members = await storage.getGroupMembers(group.id);
    
    res.status(201).json({
      ...updatedGroup,
      members
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid group data', details: error.errors });
    }
    
    console.error('Error creating group:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
});

// Get a specific group by ID
router.get('/:groupId', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    console.log(`[Group API] Fetching group with ID: ${groupId}`);
    
    if (isNaN(groupId)) {
      console.log(`[Group API] Invalid group ID: ${req.params.groupId}`);
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    const group = await storage.getGroup(groupId);
    console.log(`[Group API] Group found: ${!!group}`, group ? `name: ${group.name}, id: ${group.id}` : 'null');
    
    if (!group) {
      console.log(`[Group API] Group not found with ID: ${groupId}`);
      return res.status(404).json({ error: 'Group not found' });
    }
    
    // Check if user is a member - require explicit membership
    const userId = req.user!.id;
    // Verify that there's an actual database record confirming membership
    const isMember = await storage.isGroupMember(groupId, userId);
    console.log(`[Group API] User ${userId} is member of group ${groupId}: ${isMember}`);
    
    if (!isMember) {
      console.log(`[Group API] User ${userId} is not a member of group ${groupId}`);
      return res.status(403).json({ error: 'You are not a member of this group' });
    }
    
    // Get the current prompt if it exists
    let currentPrompt = null;
    if (group.currentPromptId) {
      currentPrompt = await storage.getPrompt(group.currentPromptId);
      console.log(`[Group API] Current prompt found: ${!!currentPrompt}`, currentPrompt ? currentPrompt.name : 'null');
    }
    
    // Get group members with user info
    const members = await storage.getGroupMembers(groupId);
    console.log(`[Group API] Group members found: ${members.length}`, members.map(m => `userId: ${m.userId}, role: ${m.role}`));
    
    // Enhance members with username info
    const enhancedMembers = await Promise.all(members.map(async (member) => {
      // Get user info for this member
      if (member.userId) {
        const user = await storage.getUser(member.userId);
        return {
          ...member,
          username: user?.username || `User ${member.userId}`
        };
      } else {
        return {
          ...member,
          username: `Unknown User`
        };
      }
    }));
    
    const isAdmin = await storage.isGroupAdmin(groupId, userId);
    console.log(`[Group API] User ${userId} is admin of group ${groupId}: ${isAdmin}`);
    
    const responseData = {
      ...group,
      currentPrompt,
      members: enhancedMembers, // Use enhanced members with username info
      isAdmin,
    };
    
    console.log(`[Group API] Returning group response:`, JSON.stringify({
      id: responseData.id,
      name: responseData.name,
      membersCount: responseData.members.length,
      isAdmin: responseData.isAdmin,
    }));
    
    res.json(responseData);
  } catch (error) {
    console.error('Error fetching group:', error);
    res.status(500).json({ error: 'Failed to fetch group' });
  }
});

// Join a group using invite code
router.post('/join', ensureUser, async (req, res) => {
  try {
    const schema = z.object({
      inviteCode: z.string().min(1)
    });
    
    const { inviteCode } = schema.parse(req.body);
    
    const group = await storage.getGroupByInviteCode(inviteCode);
    if (!group) {
      return res.status(404).json({ error: 'Invalid invite code or group not found' });
    }
    
    // Check if already a member
    const isMember = await storage.isGroupMember(group.id, req.user!.id);
    if (isMember) {
      return res.status(400).json({ error: 'You are already a member of this group' });
    }
    
    // Join the group
    await storage.joinGroup(group.id, req.user!.id);
    
    res.status(200).json({ message: 'Successfully joined group', groupId: group.id });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid invite code', details: error.errors });
    }
    
    console.error('Error joining group:', error);
    res.status(500).json({ error: 'Failed to join group' });
  }
});

// Join a specific group by ID (for direct invitations or when creating a group)
router.post('/:groupId/join', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    if (isNaN(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    const group = await storage.getGroup(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }
    
    // Check if already a member
    const isMember = await storage.isGroupMember(groupId, req.user!.id);
    if (isMember) {
      // Already a member - let's return success so the flow continues
      return res.status(200).json({ message: 'Already a member of this group', groupId });
    }
    
    // Get role from request or default to member
    const schema = z.object({
      role: z.enum(['admin', 'member']).optional()
    }).optional();
    
    // Default role is 'member' unless specified
    const { role = 'member' } = schema.parse(req.body) || {};
    
    // If group was created by this user, make them an admin
    const finalRole = group.createdBy === req.user!.id ? 'admin' : role;
    
    // Join the group with the appropriate role
    const member = await storage.joinGroup(groupId, req.user!.id, finalRole);
    
    res.status(200).json({ message: 'Successfully joined group', groupId, member });
  } catch (error) {
    console.error('Error joining group by ID:', error);
    res.status(500).json({ error: 'Failed to join group' });
  }
});

// Update group prompt
router.patch('/:groupId/prompt', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    if (isNaN(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    // Ensure user is an admin
    const isAdmin = await storage.isGroupAdmin(groupId, req.user!.id);
    if (!isAdmin) {
      return res.status(403).json({ error: 'Only group admins can update prompts' });
    }
    
    const schema = z.object({
      promptId: z.number().int().positive()
    });
    
    const { promptId } = schema.parse(req.body);
    
    // Verify prompt exists
    const prompt = await storage.getPrompt(promptId);
    if (!prompt) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    
    // Update group prompt
    const updatedGroup = await storage.updateGroupPrompt(groupId, promptId);
    
    res.json({ 
      ...updatedGroup, 
      currentPrompt: prompt 
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid prompt data', details: error.errors });
    }
    
    console.error('Error updating group prompt:', error);
    res.status(500).json({ error: 'Failed to update group prompt' });
  }
});

// Get videos for a specific group
router.get('/:groupId/videos', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    log('Fetching videos for group ID:', groupId);
    
    if (isNaN(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    // Ensure user is a member
    const isMember = await storage.isGroupMember(groupId, req.user!.id);
    if (!isMember) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }
    
    // Fetch videos for this group - include all videos regardless of date
    log('Getting videos for group:', groupId);
    let videos = await storage.getGroupVideos(groupId);
    log('Found', videos.length, 'videos for group', groupId);
    
    // Add username to each video and extract section information from video URL
    videos = await Promise.all(videos.map(async (video) => {
      // In case userId is null (shouldn't happen but TS is complaining)
      const userId = video.userId ?? 0;
      
      // Extract section info from video URL if available
      let sectionId: string | null = null;
      let sectionName: string | null = null;
      
      if (video.videoUrl) {
        // Check if video URL contains section information
        // Format: /uploads/videos/{timestamp}-{section_id}.webm
        const sectionMatch = video.videoUrl.match(/-(\d+)\.webm$/);
        if (sectionMatch && sectionMatch[1]) {
          const numericSectionId = parseInt(sectionMatch[1]);
          sectionId = String(numericSectionId); // Convert to string to match schema
          
          // Get section name from prompt if available
          if (video.promptId) {
            const prompt = await storage.getPrompt(video.promptId);
            if (prompt && prompt.sections && prompt.sections.length > numericSectionId) {
              sectionName = prompt.sections[numericSectionId];
            }
          }
        }
      }
      
      // Get username
      let username = 'Unknown User';
      if (userId > 0) {
        const user = await storage.getUser(userId);
        username = userId === req.user!.id ? 'You' : (user?.username || `User ${userId}`);
      }
      
      return {
        ...video,
        username,
        sectionId,
        sectionName
      };
    }));
    
    // Return all videos without date filtering
    return res.json(videos);
  } catch (error) {
    console.error('Error fetching group videos:', error);
    res.status(500).json({ error: 'Failed to fetch videos' });
  }
});

// Get all available prompts
router.get('/:groupId/prompts', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    if (isNaN(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    // Ensure user is a member
    const isMember = await storage.isGroupMember(groupId, req.user!.id);
    if (!isMember) {
      return res.status(403).json({ error: 'You are not a member of this group' });
    }
    
    const prompts = await storage.getPrompts();
    res.json(prompts);
  } catch (error) {
    console.error('Error fetching prompts:', error);
    res.status(500).json({ error: 'Failed to fetch prompts' });
  }
});

// Update group privacy setting
router.patch('/:groupId/privacy', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    if (isNaN(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    // Ensure user is an admin
    const isAdmin = await storage.isGroupAdmin(groupId, req.user!.id);
    if (!isAdmin) {
      return res.status(403).json({ error: 'Only group admins can update privacy settings' });
    }
    
    const schema = z.object({
      isPrivate: z.boolean()
    });
    
    const { isPrivate } = schema.parse(req.body);
    
    // Update group privacy
    const updatedGroup = await storage.updateGroupPrivacy(groupId, isPrivate);
    
    res.json(updatedGroup);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid privacy setting', details: error.errors });
    }
    
    console.error('Error updating group privacy:', error);
    res.status(500).json({ error: 'Failed to update group privacy' });
  }
});

// Leave a group
router.delete('/:groupId/leave', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    if (isNaN(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    // Check if user is a member
    const isMember = await storage.isGroupMember(groupId, req.user!.id);
    if (!isMember) {
      return res.status(404).json({ error: 'You are not a member of this group' });
    }
    
    // Check if user is the only admin
    const isAdmin = await storage.isGroupAdmin(groupId, req.user!.id);
    if (isAdmin) {
      const members = await storage.getGroupMembers(groupId);
      const adminCount = members.filter(m => m.role === 'admin').length;
      
      if (adminCount === 1 && members.length > 1) {
        return res.status(400).json({ 
          error: 'You are the only admin. Please assign another admin before leaving the group.'
        });
      }
    }
    
    // Leave the group
    await storage.leaveGroup(groupId, req.user!.id);
    
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error leaving group:', error);
    res.status(500).json({ error: 'Failed to leave group' });
  }
});

// Delete a group (admin only)
router.delete('/:groupId', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    if (isNaN(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    // Ensure the group exists
    const group = await storage.getGroup(groupId);
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }
    
    // Ensure user is an admin
    const isAdmin = await storage.isGroupAdmin(groupId, req.user!.id);
    if (!isAdmin) {
      return res.status(403).json({ error: 'Only group admins can delete groups' });
    }
    
    // Delete the group
    await storage.deleteGroup(groupId);
    
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting group:', error);
    res.status(500).json({ error: 'Failed to delete group' });
  }
});

// Get all available users for adding to a group
router.get('/:groupId/available-users', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    log(`Getting available users for group ${groupId}`);
    
    if (isNaN(groupId)) {
      log(`Invalid group ID: ${req.params.groupId}`);
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    // Ensure user is a group admin
    const isAdmin = await storage.isGroupAdmin(groupId, req.user!.id);
    log(`User ${req.user!.id} is admin of group ${groupId}: ${isAdmin}`);
    
    if (!isAdmin) {
      return res.status(403).json({ error: 'Only group admins can add members' });
    }
    
    // Get all users
    const allUsers = await storage.getAllUsers();
    log(`Total users in system: ${allUsers.length}`);
    
    // Get current group members
    const groupMembers = await storage.getGroupMembers(groupId);
    const memberUserIds = groupMembers.map(member => member.userId);
    log(`Group ${groupId} has ${groupMembers.length} members with IDs: ${memberUserIds.join(', ')}`);
    
    // Filter out users who are already members and don't include current user
    const availableUsers = allUsers
      // First, filter out the current user
      .filter((user: User) => user.id !== req.user?.id)
      // Then, filter out existing group members
      .filter((user: User) => !memberUserIds.includes(user.id))
      .map((user: User) => ({
        id: user.id,
        username: user.username,
        // Exclude sensitive data like password
      }));
    
    log(`Found ${availableUsers.length} available users for group ${groupId}`);
    res.json(availableUsers);
  } catch (error) {
    console.error('Error fetching available users:', error);
    res.status(500).json({ error: 'Failed to fetch available users' });
  }
});

// Add multiple users to a group
router.post('/:groupId/add-members', ensureUser, async (req, res) => {
  try {
    const groupId = parseInt(req.params.groupId);
    if (isNaN(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }
    
    // Ensure user is a group admin
    const isAdmin = await storage.isGroupAdmin(groupId, req.user!.id);
    if (!isAdmin) {
      return res.status(403).json({ error: 'Only group admins can add members' });
    }
    
    // Validate request body
    const schema = z.object({
      userIds: z.array(z.number().int().positive())
    });
    
    const { userIds } = schema.parse(req.body);
    
    // Add each user to the group
    const newMembers = [];
    for (const userId of userIds) {
      // Skip if already a member
      const isMember = await storage.isGroupMember(groupId, userId);
      if (!isMember) {
        const member = await storage.joinGroup(groupId, userId, 'member');
        newMembers.push(member);
      }
    }
    
    res.status(200).json({ 
      success: true,
      message: `Added ${newMembers.length} members to the group`,
      newMembers
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid user data', details: error.errors });
    }
    
    console.error('Error adding members to group:', error);
    res.status(500).json({ error: 'Failed to add members to group' });
  }
});

export default router;