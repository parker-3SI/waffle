import { db, pool } from "./db";
import { 
  users, groups, groupMembers, videos, prompts, comments, commentLikes,
  type User, type InsertUser, type Group, type GroupMember, type Video,
  type Prompt, type InsertPrompt, type Comment, type InsertComment,
  type CommentLike, type InsertCommentLike, type InsertGroupMember
} from "@shared/schema";
import { IStorage } from "./storage";
import { eq, and, desc } from "drizzle-orm";
import { randomBytes } from 'crypto';
import connectPg from "connect-pg-simple";
import session from "express-session";

const PostgresSessionStore = connectPg(session);

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool,
      createTableIfMissing: true
    });
    
    // Initialize default prompts
    this.initDefaultPrompts();
  }
  
  private async initDefaultPrompts() {
    try {
      // Check if prompts already exist
      const existingPrompts = await db.select().from(prompts);
      if (existingPrompts.length > 0) return;
      
      // Type-safe way to add the default prompts
      const defaultPrompts = [
        {
          name: "Rose/Thorn",
          sections: ["Rose (something good)", "Thorn (something challenging)"] as unknown as string[]
        },
        {
          name: "Highlight/Lowlight",
          sections: ["Highlight of the week", "Lowlight of the week"] as unknown as string[]
        },
        {
          name: "What I Learned",
          sections: ["Something I learned", "How I'll apply it"] as unknown as string[]
        }
      ];
      
      // Add them one by one
      for (const prompt of defaultPrompts) {
        await this.createPrompt(prompt);
      }
    } catch (error) {
      console.error("Error initializing default prompts:", error);
    }
  }

  // USER METHODS
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values({
      ...insertUser,
      avatarUrl: null
    }).returning();
    return user;
  }
  
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }
  
  // PROMPT METHODS
  async getPrompts(): Promise<Prompt[]> {
    return await db.select().from(prompts);
  }
  
  async getPrompt(id: number): Promise<Prompt | undefined> {
    const [prompt] = await db.select().from(prompts).where(eq(prompts.id, id));
    return prompt;
  }
  
  async createPrompt(data: InsertPrompt): Promise<Prompt> {
    // Make sure sections is properly typed as a string array
    const typedData = {
      ...data,
      sections: data.sections as unknown as string[]
    };
    const [prompt] = await db.insert(prompts).values(typedData).returning();
    return prompt;
  }

  // GROUP METHODS
  async getGroups(): Promise<Group[]> {
    return await db.select().from(groups);
  }
  
  async getPublicGroups(): Promise<Group[]> {
    return await db.select().from(groups).where(eq(groups.isPrivate, false));
  }
  
  async getGroupsByUserId(userId: number): Promise<Group[]> {
    const memberGroups = await db
      .select({
        group: groups
      })
      .from(groupMembers)
      .innerJoin(groups, eq(groupMembers.groupId, groups.id))
      .where(eq(groupMembers.userId, userId));
      
    return memberGroups.map(item => item.group);
  }
  
  async getGroup(id: number): Promise<Group | undefined> {
    const [group] = await db.select().from(groups).where(eq(groups.id, id));
    return group;
  }

  async createGroup(data: Omit<Group, "id" | "createdAt" | "inviteCode">): Promise<Group> {
    // Generate a random invite code
    const inviteCode = randomBytes(4).toString('hex');
    
    const [group] = await db.insert(groups).values({
      ...data,
      inviteCode
    }).returning();

    // Ensure createdBy is not null before calling joinGroup
    if (group.id && data.createdBy) {
      // Auto-join creator to the group as admin
      await this.joinGroup(group.id, data.createdBy, "admin");
    }

    return group;
  }
  
  async updateGroupPrompt(groupId: number, promptId: number): Promise<Group> {
    const [updatedGroup] = await db
      .update(groups)
      .set({ currentPromptId: promptId })
      .where(eq(groups.id, groupId))
      .returning();
      
    if (!updatedGroup) {
      throw new Error(`Group with ID ${groupId} not found`);
    }
    
    return updatedGroup;
  }
  
  async getGroupByInviteCode(inviteCode: string): Promise<Group | undefined> {
    const [group] = await db.select().from(groups).where(eq(groups.inviteCode, inviteCode));
    return group;
  }
  
  async updateGroupPrivacy(groupId: number, isPrivate: boolean): Promise<Group> {
    const [updatedGroup] = await db
      .update(groups)
      .set({ isPrivate })
      .where(eq(groups.id, groupId))
      .returning();
      
    if (!updatedGroup) {
      throw new Error(`Group with ID ${groupId} not found`);
    }
    
    return updatedGroup;
  }

  async deleteGroup(groupId: number): Promise<void> {
    // Delete all group members first
    await db.delete(groupMembers)
      .where(eq(groupMembers.groupId, groupId));
    
    // Delete group comments and likes
    const groupVideos = await this.getGroupVideos(groupId);
    
    // Delete video comments and associated likes
    for (const video of groupVideos) {
      // Get all video comments
      const videoComments = await this.getVideoComments(video.id);
      
      // For each comment, delete its likes, then delete the comment
      for (const comment of videoComments) {
        await db.delete(commentLikes).where(eq(commentLikes.commentId, comment.id));
      }
      
      // Delete all video comments
      await db.delete(comments).where(eq(comments.videoId, video.id));
    }
    
    // Delete all videos in the group
    await db.delete(videos).where(eq(videos.groupId, groupId));
    
    // Finally delete the group itself
    await db.delete(groups).where(eq(groups.id, groupId));
  }

  // GROUP MEMBER METHODS
  async joinGroup(groupId: number, userId: number, role: string = "member"): Promise<GroupMember> {
    const [member] = await db.insert(groupMembers).values({
      groupId,
      userId,
      role
    }).returning();
    
    return member;
  }

  async leaveGroup(groupId: number, userId: number): Promise<void> {
    await db.delete(groupMembers)
      .where(
        and(
          eq(groupMembers.groupId, groupId),
          eq(groupMembers.userId, userId)
        )
      );
  }

  async getGroupMembers(groupId: number): Promise<GroupMember[]> {
    return await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId));
  }
  
  async getGroupMember(groupId: number, userId: number): Promise<GroupMember | undefined> {
    const [member] = await db
      .select()
      .from(groupMembers)
      .where(
        and(
          eq(groupMembers.groupId, groupId),
          eq(groupMembers.userId, userId)
        )
      );
      
    return member;
  }

  async isGroupMember(groupId: number, userId: number): Promise<boolean> {
    const member = await this.getGroupMember(groupId, userId);
    return !!member;
  }
  
  async isGroupAdmin(groupId: number, userId: number): Promise<boolean> {
    const member = await this.getGroupMember(groupId, userId);
    return member?.role === "admin";
  }

  // VIDEO METHODS
  async getGroupVideos(groupId: number): Promise<Video[]> {
    // Explicitly name columns we want to select to avoid issues with the section_id column
    const dbVideos = await db
      .select({
        id: videos.id,
        userId: videos.userId,
        groupId: videos.groupId,
        promptId: videos.promptId,
        videoUrl: videos.videoUrl,
        expiresAt: videos.expiresAt,
        postedAt: videos.postedAt,
        processing: videos.processing
      })
      .from(videos)
      .where(eq(videos.groupId, groupId))
      .orderBy(desc(videos.postedAt)); // Show newest videos first
    
    // The actual database doesn't have the section fields, but our type expects them
    return dbVideos.map(video => ({
      ...video,
      sectionId: null,
      sectionName: null
    })) as Video[];
  }
  
  async getUserVideos(userId: number): Promise<Video[]> {
    // Explicitly name columns we want to select to avoid issues with the section_id column
    const dbVideos = await db
      .select({
        id: videos.id,
        userId: videos.userId,
        groupId: videos.groupId,
        promptId: videos.promptId,
        videoUrl: videos.videoUrl,
        expiresAt: videos.expiresAt,
        postedAt: videos.postedAt,
        processing: videos.processing
      })
      .from(videos)
      .where(eq(videos.userId, userId))
      .orderBy(desc(videos.postedAt)); // Show newest videos first
    
    // The actual database doesn't have the section fields, but our type expects them
    return dbVideos.map(video => ({
      ...video,
      sectionId: null,
      sectionName: null
    })) as Video[];
  }
  
  async getVideo(id: number): Promise<Video | undefined> {
    // Explicitly name columns we want to select to avoid issues with the section_id column
    const [dbVideo] = await db
      .select({
        id: videos.id,
        userId: videos.userId,
        groupId: videos.groupId,
        promptId: videos.promptId,
        videoUrl: videos.videoUrl,
        expiresAt: videos.expiresAt,
        postedAt: videos.postedAt,
        processing: videos.processing
      })
      .from(videos)
      .where(eq(videos.id, id));
    
    if (!dbVideo) return undefined;
    
    // The actual database doesn't have the section fields, but our type expects them
    return {
      ...dbVideo,
      sectionId: null,
      sectionName: null
    } as Video;
  }

  async createVideo(data: Omit<Video, "id" | "postedAt">): Promise<Video> {
    // If expiresAt is not set, default to 24 hours from now
    const expiresAt = data.expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000);
    
    try {
      // Use raw SQL query to check if section_id column exists in the videos table
      // Import the pool from db.ts
      const { pool } = await import('./db');
      const checkColumnResult = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'videos' AND column_name = 'section_id'
      `);
      
      const sectionColumnExists = checkColumnResult.rows.length > 0;
      console.log(`Section columns exist in database: ${sectionColumnExists}`);
      
      let insertData: any = {};
      
      if (sectionColumnExists) {
        // If columns exist, use all data including section fields
        insertData = {
          userId: data.userId,
          groupId: data.groupId,
          promptId: data.promptId,
          videoUrl: data.videoUrl,
          expiresAt,
          processing: data.processing || false,
          sectionId: data.sectionId,
          sectionName: data.sectionName
        };
      } else {
        // Otherwise, only use fields that are guaranteed to exist
        insertData = {
          userId: data.userId,
          groupId: data.groupId,
          promptId: data.promptId,
          videoUrl: data.videoUrl,
          expiresAt,
          processing: data.processing || false
        };
      }
      
      // Insert data with only the fields that exist in the database
      console.log("Inserting video with data:", insertData);
      const [video] = await db.insert(videos).values(insertData).returning();
      
      // Return the inserted video with the section fields added back
      return {
        ...video,
        sectionId: data.sectionId || null,
        sectionName: data.sectionName || null
      };
    } catch (error) {
      console.error("Error creating video:", error);
      
      // Fall back to most basic insertion if everything else fails
      const { pool } = await import('./db');
      const result = await pool.query(`
        INSERT INTO videos (user_id, group_id, prompt_id, video_url, expires_at, processing)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [
        data.userId, 
        data.groupId, 
        data.promptId, 
        data.videoUrl, 
        expiresAt, 
        data.processing || false
      ]);
      
      const video = result.rows[0];
      
      if (!video) {
        throw new Error("Failed to create video record");
      }
      
      // Add the section fields from original data
      return {
        ...video,
        sectionId: data.sectionId || null,
        sectionName: data.sectionName || null
      };
    }
  }
  
  async deleteVideo(id: number): Promise<void> {
    try {
      // First delete related comments
      await db.delete(comments).where(eq(comments.videoId, id));
      
      // Then delete the video
      await db.delete(videos).where(eq(videos.id, id));
    } catch (error) {
      console.error("Error deleting video:", error);
      
      // Fall back to raw SQL if ORM approach fails
      try {
        const { pool } = await import('./db');
        
        // Delete related comment likes first
        await pool.query(`
          DELETE FROM comment_likes
          WHERE comment_id IN (SELECT id FROM comments WHERE video_id = $1)
        `, [id]);
        
        // Delete related comments
        await pool.query(`
          DELETE FROM comments
          WHERE video_id = $1
        `, [id]);
        
        // Delete the video
        await pool.query(`
          DELETE FROM videos
          WHERE id = $1
        `, [id]);
      } catch (fallbackError) {
        console.error("Fallback deletion failed:", fallbackError);
        throw new Error(`Failed to delete video with ID ${id}`);
      }
    }
  }
  
  // COMMENT METHODS
  async getVideoComments(videoId: number): Promise<Comment[]> {
    return await db
      .select()
      .from(comments)
      .where(eq(comments.videoId, videoId))
      .orderBy(comments.createdAt);
  }
  
  async getVideoSectionComments(videoId: number, section: string): Promise<Comment[]> {
    return await db
      .select()
      .from(comments)
      .where(
        and(
          eq(comments.videoId, videoId),
          eq(comments.section, section)
        )
      )
      .orderBy(comments.createdAt);
  }
  
  async createComment(data: InsertComment & { userId: number }): Promise<Comment> {
    const [comment] = await db.insert(comments).values(data).returning();
    return comment;
  }
  
  // COMMENT LIKE METHODS
  async likeComment(commentId: number, userId: number): Promise<CommentLike> {
    // Check if like already exists
    const [existingLike] = await db
      .select()
      .from(commentLikes)
      .where(
        and(
          eq(commentLikes.commentId, commentId),
          eq(commentLikes.userId, userId)
        )
      );
      
    if (existingLike) {
      return existingLike;
    }
    
    const [like] = await db.insert(commentLikes).values({
      commentId,
      userId
    }).returning();
    
    return like;
  }
  
  async unlikeComment(commentId: number, userId: number): Promise<void> {
    await db
      .delete(commentLikes)
      .where(
        and(
          eq(commentLikes.commentId, commentId),
          eq(commentLikes.userId, userId)
        )
      );
  }
  
  async getCommentLikes(commentId: number): Promise<CommentLike[]> {
    return await db
      .select()
      .from(commentLikes)
      .where(eq(commentLikes.commentId, commentId));
  }
  
  async isCommentLiked(commentId: number, userId: number): Promise<boolean> {
    const [like] = await db
      .select()
      .from(commentLikes)
      .where(
        and(
          eq(commentLikes.commentId, commentId),
          eq(commentLikes.userId, userId)
        )
      );
      
    return !!like;
  }
}