import { pgTable, text, serial, integer, timestamp, boolean, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const prompts = pgTable("prompts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sections: json("sections").$type<string[]>().notNull(), // ["Rose", "Thorn"]
  createdAt: timestamp("created_at").defaultNow(),
});

export const groups = pgTable("groups", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  waffleDay: integer("waffle_day").notNull(), // 0=Sun to 6=Sat
  currentPromptId: integer("current_prompt_id").references(() => prompts.id),
  promptMode: text("prompt_mode").notNull().default("single"), // "single", "rotate", "random", "firstWaffler"
  promptIds: json("prompt_ids").$type<number[]>(), // Array of prompt IDs for "single" or "rotate" modes
  inviteCode: text("invite_code").notNull(),
  isPrivate: boolean("is_private").notNull().default(false),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const groupMembers = pgTable("group_members", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").references(() => groups.id),
  userId: integer("user_id").references(() => users.id),
  role: text("role").notNull().default("member"), // "admin" or "member"
  joinedAt: timestamp("joined_at").defaultNow(),
});

export const videos = pgTable("videos", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id").references(() => groups.id),
  userId: integer("user_id").references(() => users.id),
  promptId: integer("prompt_id").references(() => prompts.id),
  videoUrl: text("video_url").notNull(),
  expiresAt: timestamp("expires_at"), // Optional, if videos expire
  postedAt: timestamp("posted_at").defaultNow(),
  processing: boolean("processing").default(false), // To track video processing state
  sectionId: text("section_id"), // Store the section ID (e.g., "rose", "thorn")
  sectionName: text("section_name"), // Store the readable section name (e.g., "Rose", "Thorn")
});

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  videoId: integer("video_id").references(() => videos.id),
  userId: integer("user_id").references(() => users.id),
  section: text("section").notNull(), // e.g., "Rose" or "Thorn"
  text: text("text").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const commentLikes = pgTable("comment_likes", {
  id: serial("id").primaryKey(),
  commentId: integer("comment_id").references(() => comments.id),
  userId: integer("user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertPromptSchema = createInsertSchema(prompts).pick({
  name: true,
  sections: true,
});

export const insertGroupSchema = createInsertSchema(groups).pick({
  name: true,
  description: true,
  waffleDay: true,
  promptMode: true,
  promptIds: true,
  isPrivate: true,
});

export const insertGroupMemberSchema = createInsertSchema(groupMembers).pick({
  groupId: true,
  userId: true,
  role: true,
});

export const insertVideoSchema = createInsertSchema(videos).pick({
  videoUrl: true,
  groupId: true,
  promptId: true,
  userId: true,
  expiresAt: true,
  processing: true,
  sectionId: true,
  sectionName: true,
});

export const insertCommentSchema = createInsertSchema(comments).pick({
  videoId: true,
  section: true,
  text: true,
});

export const insertCommentLikeSchema = createInsertSchema(commentLikes).pick({
  commentId: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertPrompt = z.infer<typeof insertPromptSchema>;
export type InsertGroup = z.infer<typeof insertGroupSchema>;
export type InsertGroupMember = z.infer<typeof insertGroupMemberSchema>;
export type InsertVideo = z.infer<typeof insertVideoSchema>;
export type InsertComment = z.infer<typeof insertCommentSchema>;
export type InsertCommentLike = z.infer<typeof insertCommentLikeSchema>;

export type User = typeof users.$inferSelect;
export type Prompt = typeof prompts.$inferSelect;
export type Group = typeof groups.$inferSelect;
export type GroupMember = typeof groupMembers.$inferSelect;
export type Video = typeof videos.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type CommentLike = typeof commentLikes.$inferSelect;
