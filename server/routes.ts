import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { z } from "zod";
import { insertGroupSchema, insertVideoSchema } from "@shared/schema";

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  // Groups
  app.get("/api/groups", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const groups = await storage.getGroups();

    // For each group, check if user is a member
    const groupsWithMembership = await Promise.all(
      groups.map(async (group) => ({
        ...group,
        isMember: await storage.isGroupMember(group.id, req.user!.id)
      }))
    );

    res.json(groupsWithMembership);
  });

  app.post("/api/groups", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const data = insertGroupSchema.parse(req.body);
    const group = await storage.createGroup({
      ...data,
      createdBy: req.user.id,
    });
    res.status(201).json(group);
  });

  app.post("/api/groups/:groupId/join", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const groupId = parseInt(req.params.groupId);
    await storage.joinGroup(groupId, req.user.id);
    res.sendStatus(200);
  });

  // Videos
  app.get("/api/groups/:groupId/videos", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const groupId = parseInt(req.params.groupId);
    const videos = await storage.getGroupVideos(groupId);
    res.json(videos);
  });

  app.post("/api/groups/:groupId/videos", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const groupId = parseInt(req.params.groupId);
    const data = insertVideoSchema.parse(req.body);
    const video = await storage.createVideo({
      ...data,
      groupId,
      userId: req.user.id,
    });
    res.status(201).json(video);
  });

  const httpServer = createServer(app);
  return httpServer;
}