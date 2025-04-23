import type { Express } from "express";
import { createServer, type Server } from "http";
// Import setupAuth but don't use it during development
// import { setupAuth } from "./auth";
import { storage } from "./storage";
import groupsRouter from "./api/groups";
import videosRouter from "./api/videos";
import promptsRouter from "./api/prompts";
import commentsRouter from "./api/comments";
import usersRouter from "./api/users";
import { WebSocketServer } from "ws";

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

  // Register API routers
  app.use("/api/groups", groupsRouter);
  app.use("/api/videos", videosRouter);
  app.use("/api/prompts", promptsRouter);
  app.use("/api", commentsRouter);
  app.use("/api/users", usersRouter);

  // Create HTTP server
  const httpServer = createServer(app);
  
  // Set up WebSocket server for real-time notifications
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    
    // Send welcome message
    ws.send(JSON.stringify({
      type: 'welcome',
      data: { message: 'Connected to Weekly Waffle WebSocket server' }
    }));
    
    // Handle messages from client
    ws.on('message', (message) => {
      try {
        const parsedMessage = JSON.parse(message.toString());
        console.log('Received message:', parsedMessage);
        
        // Process message based on type
        switch (parsedMessage.type) {
          case 'subscribe':
            // Handle group subscription
            if (parsedMessage.data && parsedMessage.data.groupId) {
              // In a real implementation, we'd store this subscription
              ws.send(JSON.stringify({
                type: 'subscribed',
                data: { 
                  groupId: parsedMessage.data.groupId,
                  message: `Subscribed to group ${parsedMessage.data.groupId}` 
                }
              }));
            }
            break;
            
          default:
            console.log('Unknown message type:', parsedMessage.type);
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    });
    
    // Handle disconnection
    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });
  
  // Broadcast function (can be used elsewhere to send notifications)
  // Store this in a global or shared context if needed
  const broadcast = (message: any) => {
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  };
  
  return httpServer;
}