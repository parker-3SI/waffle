import { 
  users, groups, groupMembers, videos, prompts, comments, commentLikes,
  type User, type InsertUser, type Group, type GroupMember, type Video,
  type Prompt, type InsertPrompt, type Comment, type InsertComment,
  type CommentLike, type InsertCommentLike, type InsertGroupMember
} from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";
import { randomBytes } from 'crypto';

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;

  // Prompt methods
  getPrompts(): Promise<Prompt[]>;
  getPrompt(id: number): Promise<Prompt | undefined>;
  createPrompt(prompt: InsertPrompt): Promise<Prompt>;

  // Group methods
  getGroups(): Promise<Group[]>;
  getPublicGroups(): Promise<Group[]>;
  getGroupsByUserId(userId: number): Promise<Group[]>;
  getGroup(id: number): Promise<Group | undefined>;
  createGroup(group: Omit<Group, "id" | "createdAt" | "inviteCode">): Promise<Group>;
  updateGroupPrompt(groupId: number, promptId: number): Promise<Group>;
  getGroupByInviteCode(inviteCode: string): Promise<Group | undefined>;
  updateGroupPrivacy(groupId: number, isPrivate: boolean): Promise<Group>;
  deleteGroup(groupId: number): Promise<void>;

  // Group Member methods
  joinGroup(groupId: number, userId: number, role?: string): Promise<GroupMember>;
  leaveGroup(groupId: number, userId: number): Promise<void>;
  getGroupMembers(groupId: number): Promise<GroupMember[]>;
  getGroupMember(groupId: number, userId: number): Promise<GroupMember | undefined>;
  isGroupMember(groupId: number, userId: number): Promise<boolean>;
  isGroupAdmin(groupId: number, userId: number): Promise<boolean>;

  // Video methods
  getGroupVideos(groupId: number): Promise<Video[]>;
  getUserVideos(userId: number): Promise<Video[]>;
  getVideo(id: number): Promise<Video | undefined>;
  createVideo(video: Omit<Video, "id" | "postedAt">): Promise<Video>;
  deleteVideo(id: number): Promise<void>;

  // Comment methods
  getVideoComments(videoId: number): Promise<Comment[]>;
  getVideoSectionComments(videoId: number, section: string): Promise<Comment[]>;
  createComment(comment: InsertComment & { userId: number }): Promise<Comment>;
  
  // Comment Like methods
  likeComment(commentId: number, userId: number): Promise<CommentLike>;
  unlikeComment(commentId: number, userId: number): Promise<void>;
  getCommentLikes(commentId: number): Promise<CommentLike[]>;
  isCommentLiked(commentId: number, userId: number): Promise<boolean>;

  sessionStore: session.Store;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private groups: Map<number, Group>;
  private groupMembers: Map<number, GroupMember>;
  private videos: Map<number, Video>;
  private prompts: Map<number, Prompt>;
  private comments: Map<number, Comment>;
  private commentLikes: Map<number, CommentLike>;
  
  sessionStore: session.Store;
  currentId: number;

  constructor() {
    this.users = new Map();
    this.groups = new Map();
    this.groupMembers = new Map();
    this.videos = new Map();
    this.prompts = new Map();
    this.comments = new Map();
    this.commentLikes = new Map();
    
    this.currentId = 1;
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000, // 24h
    });
    
    // Initialize with some default prompts
    this.initDefaultPrompts();
  }
  
  private async initDefaultPrompts() {
    await this.createPrompt({
      name: "Rose/Thorn",
      sections: ["Rose (something good)", "Thorn (something challenging)"]
    });
    
    await this.createPrompt({
      name: "Highlight/Lowlight",
      sections: ["Highlight of the week", "Lowlight of the week"]
    });
    
    await this.createPrompt({
      name: "What I Learned",
      sections: ["Something I learned", "How I'll apply it"]
    });
  }

  // USER METHODS
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = { 
      ...insertUser, 
      id, 
      avatarUrl: null,
      createdAt: new Date() 
    };
    this.users.set(id, user);
    return user;
  }
  
  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }
  
  // PROMPT METHODS
  async getPrompts(): Promise<Prompt[]> {
    return Array.from(this.prompts.values());
  }
  
  async getPrompt(id: number): Promise<Prompt | undefined> {
    return this.prompts.get(id);
  }
  
  async createPrompt(data: InsertPrompt): Promise<Prompt> {
    const id = this.currentId++;
    const prompt: Prompt = {
      ...data,
      id,
      createdAt: new Date()
    };
    this.prompts.set(id, prompt);
    return prompt;
  }

  // GROUP METHODS
  async getGroups(): Promise<Group[]> {
    return Array.from(this.groups.values());
  }
  
  async getPublicGroups(): Promise<Group[]> {
    return Array.from(this.groups.values())
      .filter(group => !group.isPrivate);
  }
  
  async getGroupsByUserId(userId: number): Promise<Group[]> {
    // Find all group IDs where user is a member
    const memberGroupIds = Array.from(this.groupMembers.values())
      .filter(member => member.userId === userId)
      .map(member => member.groupId);
      
    // Return all groups where user is a member
    return Array.from(this.groups.values())
      .filter(group => memberGroupIds.includes(group.id));
  }
  
  async getGroup(id: number): Promise<Group | undefined> {
    return this.groups.get(id);
  }

  async createGroup(data: Omit<Group, "id" | "createdAt" | "inviteCode">): Promise<Group> {
    const id = this.currentId++;
    // Generate a random invite code
    const inviteCode = randomBytes(4).toString('hex');
    
    const group: Group = { 
      ...data, 
      id,
      inviteCode,
      createdAt: new Date() 
    };
    this.groups.set(id, group);

    // Auto-join creator to the group as admin
    await this.joinGroup(id, data.createdBy, "admin");

    return group;
  }
  
  async updateGroupPrompt(groupId: number, promptId: number): Promise<Group> {
    const group = this.groups.get(groupId);
    if (!group) {
      throw new Error(`Group with ID ${groupId} not found`);
    }
    
    const updatedGroup: Group = {
      ...group,
      currentPromptId: promptId
    };
    
    this.groups.set(groupId, updatedGroup);
    return updatedGroup;
  }
  
  async getGroupByInviteCode(inviteCode: string): Promise<Group | undefined> {
    return Array.from(this.groups.values()).find(
      (group) => group.inviteCode === inviteCode
    );
  }
  
  async updateGroupPrivacy(groupId: number, isPrivate: boolean): Promise<Group> {
    const group = this.groups.get(groupId);
    if (!group) {
      throw new Error(`Group with ID ${groupId} not found`);
    }
    
    const updatedGroup: Group = {
      ...group,
      isPrivate
    };
    
    this.groups.set(groupId, updatedGroup);
    return updatedGroup;
  }

  async deleteGroup(groupId: number): Promise<void> {
    // Check if group exists
    if (!this.groups.has(groupId)) {
      throw new Error(`Group with ID ${groupId} not found`);
    }
    
    // Delete the group
    this.groups.delete(groupId);
    
    // Delete all group members
    const groupMemberIds = Array.from(this.groupMembers.values())
      .filter(member => member.groupId === groupId)
      .map(member => member.id);
      
    for (const memberId of groupMemberIds) {
      this.groupMembers.delete(memberId);
    }
    
    // Delete all videos for this group
    const groupVideoIds = Array.from(this.videos.values())
      .filter(video => video.groupId === groupId)
      .map(video => video.id);
      
    for (const videoId of groupVideoIds) {
      this.videos.delete(videoId);
      
      // Delete all comments for this video
      const commentIds = Array.from(this.comments.values())
        .filter(comment => comment.videoId === videoId)
        .map(comment => comment.id);
        
      for (const commentId of commentIds) {
        this.comments.delete(commentId);
        
        // Delete all likes for these comments
        const likeIds = Array.from(this.commentLikes.values())
          .filter(like => like.commentId === commentId)
          .map(like => like.id);
          
        for (const likeId of likeIds) {
          this.commentLikes.delete(likeId);
        }
      }
    }
  }

  // GROUP MEMBER METHODS
  async joinGroup(groupId: number, userId: number, role: string = "member"): Promise<GroupMember> {
    const id = this.currentId++;
    const member: GroupMember = {
      id,
      groupId,
      userId,
      role,
      joinedAt: new Date()
    };
    this.groupMembers.set(id, member);
    return member;
  }

  async leaveGroup(groupId: number, userId: number): Promise<void> {
    const member = await this.getGroupMember(groupId, userId);
    if (!member) {
      throw new Error(`User ${userId} is not a member of group ${groupId}`);
    }
    
    this.groupMembers.delete(member.id);
  }

  async getGroupMembers(groupId: number): Promise<GroupMember[]> {
    return Array.from(this.groupMembers.values())
      .filter(member => member.groupId === groupId);
  }
  
  async getGroupMember(groupId: number, userId: number): Promise<GroupMember | undefined> {
    return Array.from(this.groupMembers.values())
      .find(member => member.groupId === groupId && member.userId === userId);
  }

  async isGroupMember(groupId: number, userId: number): Promise<boolean> {
    return Array.from(this.groupMembers.values())
      .some(member => member.groupId === groupId && member.userId === userId);
  }
  
  async isGroupAdmin(groupId: number, userId: number): Promise<boolean> {
    const member = await this.getGroupMember(groupId, userId);
    return member?.role === "admin";
  }

  // VIDEO METHODS
  async getGroupVideos(groupId: number): Promise<Video[]> {
    return Array.from(this.videos.values())
      .filter(video => video.groupId === groupId)
      .sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime());
  }
  
  async getUserVideos(userId: number): Promise<Video[]> {
    return Array.from(this.videos.values())
      .filter(video => video.userId === userId)
      .sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime());
  }
  
  async getVideo(id: number): Promise<Video | undefined> {
    return this.videos.get(id);
  }

  async createVideo(data: Omit<Video, "id" | "postedAt">): Promise<Video> {
    const id = this.currentId++;
    // Add expiresAt if not provided (24 hours from now)
    const expiresAt = data.expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000);
    
    const video: Video = {
      ...data,
      id,
      expiresAt,
      postedAt: new Date()
    };
    this.videos.set(id, video);
    return video;
  }
  
  async deleteVideo(id: number): Promise<void> {
    if (!this.videos.has(id)) {
      throw new Error(`Video with ID ${id} not found`);
    }
    
    // Delete the video
    this.videos.delete(id);
    
    // Delete all comments for this video
    const commentIds = Array.from(this.comments.values())
      .filter(comment => comment.videoId === id)
      .map(comment => comment.id);
      
    for (const commentId of commentIds) {
      this.comments.delete(commentId);
      
      // Delete all likes for these comments
      const likeIds = Array.from(this.commentLikes.values())
        .filter(like => like.commentId === commentId)
        .map(like => like.id);
        
      for (const likeId of likeIds) {
        this.commentLikes.delete(likeId);
      }
    }
  }
  
  // COMMENT METHODS
  async getVideoComments(videoId: number): Promise<Comment[]> {
    return Array.from(this.comments.values())
      .filter(comment => comment.videoId === videoId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }
  
  async getVideoSectionComments(videoId: number, section: string): Promise<Comment[]> {
    return Array.from(this.comments.values())
      .filter(comment => comment.videoId === videoId && comment.section === section)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }
  
  async createComment(data: InsertComment & { userId: number }): Promise<Comment> {
    const id = this.currentId++;
    const comment: Comment = {
      ...data,
      id,
      createdAt: new Date()
    };
    this.comments.set(id, comment);
    return comment;
  }
  
  // COMMENT LIKE METHODS
  async likeComment(commentId: number, userId: number): Promise<CommentLike> {
    // Check if like already exists
    const existingLike = Array.from(this.commentLikes.values())
      .find(like => like.commentId === commentId && like.userId === userId);
      
    if (existingLike) {
      return existingLike;
    }
    
    const id = this.currentId++;
    const like: CommentLike = {
      id,
      commentId,
      userId,
      createdAt: new Date()
    };
    this.commentLikes.set(id, like);
    return like;
  }
  
  async unlikeComment(commentId: number, userId: number): Promise<void> {
    const likeToRemove = Array.from(this.commentLikes.values())
      .find(like => like.commentId === commentId && like.userId === userId);
      
    if (likeToRemove) {
      this.commentLikes.delete(likeToRemove.id);
    }
  }
  
  async getCommentLikes(commentId: number): Promise<CommentLike[]> {
    return Array.from(this.commentLikes.values())
      .filter(like => like.commentId === commentId);
  }
  
  async isCommentLiked(commentId: number, userId: number): Promise<boolean> {
    return Array.from(this.commentLikes.values())
      .some(like => like.commentId === commentId && like.userId === userId);
  }
}

// Import and use DatabaseStorage
import { DatabaseStorage } from "./database-storage";

// Use database storage in production, memory storage for development/testing
export const storage = process.env.NODE_ENV === "test" 
  ? new MemStorage() 
  : new DatabaseStorage();