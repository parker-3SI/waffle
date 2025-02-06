import { users, groups, groupMembers, videos, type User, type InsertUser, type Group, type GroupMember, type Video } from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Group methods
  getGroups(): Promise<Group[]>;
  createGroup(group: Omit<Group, "id" | "createdAt">): Promise<Group>;
  joinGroup(groupId: number, userId: number): Promise<GroupMember>;
  getGroupMembers(groupId: number): Promise<GroupMember[]>;
  isGroupMember(groupId: number, userId: number): Promise<boolean>;

  // Video methods
  getGroupVideos(groupId: number): Promise<Video[]>;
  createVideo(video: Omit<Video, "id" | "postedAt">): Promise<Video>;

  sessionStore: session.Store;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private groups: Map<number, Group>;
  private groupMembers: Map<number, GroupMember>;
  private videos: Map<number, Video>;
  sessionStore: session.Store;
  currentId: number;

  constructor() {
    this.users = new Map();
    this.groups = new Map();
    this.groupMembers = new Map();
    this.videos = new Map();
    this.currentId = 1;
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000, // 24h
    });
  }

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
    const user: User = { ...insertUser, id, createdAt: new Date() };
    this.users.set(id, user);
    return user;
  }

  async getGroups(): Promise<Group[]> {
    return Array.from(this.groups.values());
  }

  async createGroup(data: Omit<Group, "id" | "createdAt">): Promise<Group> {
    const id = this.currentId++;
    const group: Group = { 
      ...data, 
      id, 
      createdAt: new Date() 
    };
    this.groups.set(id, group);

    // Auto-join creator to the group
    await this.joinGroup(id, data.createdBy);

    return group;
  }

  async joinGroup(groupId: number, userId: number): Promise<GroupMember> {
    const id = this.currentId++;
    const member: GroupMember = {
      id,
      groupId,
      userId,
      joinedAt: new Date()
    };
    this.groupMembers.set(id, member);
    return member;
  }

  async getGroupMembers(groupId: number): Promise<GroupMember[]> {
    return Array.from(this.groupMembers.values())
      .filter(member => member.groupId === groupId);
  }

  async isGroupMember(groupId: number, userId: number): Promise<boolean> {
    return Array.from(this.groupMembers.values())
      .some(member => member.groupId === groupId && member.userId === userId);
  }

  async getGroupVideos(groupId: number): Promise<Video[]> {
    return Array.from(this.videos.values())
      .filter(video => video.groupId === groupId)
      .sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime());
  }

  async createVideo(data: Omit<Video, "id" | "postedAt">): Promise<Video> {
    const id = this.currentId++;
    const video: Video = {
      ...data,
      id,
      postedAt: new Date()
    };
    this.videos.set(id, video);
    return video;
  }
}

export const storage = new MemStorage();