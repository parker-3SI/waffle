import type { Express } from "express";
import { createServer, type Server } from "http";
// Import setupAuth but don't use it during development
// import { setupAuth } from "./auth";
import { storage } from "./storage";
import { z } from "zod";
import { insertGroupSchema, insertVideoSchema } from "@shared/schema";

// Development mock user
const DEV_USER = { 
  id: 1, 
  username: "testuser",
  password: "hashed_password",
  avatarUrl: null,
  createdAt: new Date() 
};

export function registerRoutes(app: Express): Server {
  // Skip setupAuth during development
  // setupAuth(app);

  // Development-only middleware to mock authentication
  app.use((req, res, next) => {
    // @ts-ignore - Add our mock user to req object for development
    req.user = DEV_USER;
    // @ts-ignore - Mock isAuthenticated method
    req.isAuthenticated = () => true;
    next();
  });

  // Set up a simple /api/user endpoint to return the mock user
  app.get("/api/user", (req, res) => {
    res.json(DEV_USER);
  });

  // Groups
  app.get("/api/groups", async (req, res) => {
    // Skip auth check during development
    // if (!req.isAuthenticated()) return res.sendStatus(401);
    const groups = await storage.getGroups();

    // For each group, check if user is a member
    const groupsWithMembership = await Promise.all(
      groups.map(async (group) => ({
        ...group,
        isMember: await storage.isGroupMember(group.id, DEV_USER.id)
      }))
    );

    res.json(groupsWithMembership);
  });

  app.post("/api/groups", async (req, res) => {
    // Skip auth check during development
    // if (!req.isAuthenticated()) return res.sendStatus(401);
    const data = insertGroupSchema.parse(req.body);
    const group = await storage.createGroup({
      ...data,
      description: data.description || null,
      createdBy: DEV_USER.id,
    });
    res.status(201).json(group);
  });

  app.post("/api/groups/:groupId/join", async (req, res) => {
    // Skip auth check during development
    // if (!req.isAuthenticated()) return res.sendStatus(401);
    const groupId = parseInt(req.params.groupId);
    await storage.joinGroup(groupId, DEV_USER.id);
    res.sendStatus(200);
  });

  // Videos
  app.get("/api/groups/:groupId/videos", async (req, res) => {
    // Skip auth check during development
    // if (!req.isAuthenticated()) return res.sendStatus(401);
    const groupId = parseInt(req.params.groupId);
    const videos = await storage.getGroupVideos(groupId);
    res.json(videos);
  });

  app.post("/api/groups/:groupId/videos", async (req, res) => {
    // Skip auth check during development
    // if (!req.isAuthenticated()) return res.sendStatus(401);
    const groupId = parseInt(req.params.groupId);
    const data = insertVideoSchema.parse(req.body);
    const video = await storage.createVideo({
      ...data,
      description: data.description || null,
      groupId,
      userId: DEV_USER.id,
    });
    res.status(201).json(video);
  });

  const httpServer = createServer(app);
  return httpServer;
}