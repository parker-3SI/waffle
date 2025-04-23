import express, { Request, Response } from 'express';
import { storage } from '../storage';
import { z } from 'zod';
import { insertUserSchema } from '@shared/schema';

const router = express.Router();

// Debug logging function
function log(...args: any[]) {
  console.log('[Users API]', ...args);
}

// Get all users (for admin/development purposes)
router.get('/', async (req: Request, res: Response) => {
  try {
    const users = await storage.getAllUsers();
    
    // Map users to remove sensitive data
    const safeUsers = users.map(user => ({
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt
    }));
    
    res.json(safeUsers);
  } catch (error) {
    log('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Create a test user (for development purposes)
router.post('/create-test', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const testUserSchema = insertUserSchema.extend({
      password: z.string().min(6)
    });
    
    const userData = testUserSchema.parse(req.body);
    
    // Check if username is already taken
    const existingUser = await storage.getUserByUsername(userData.username);
    if (existingUser) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    
    // Create user
    const newUser = await storage.createUser({
      ...userData
    });
    
    // Return user without sensitive data
    const { password, ...safeUser } = newUser;
    
    res.status(201).json(safeUser);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid user data', details: error.errors });
    }
    
    log('Error creating test user:', error);
    res.status(500).json({ error: 'Failed to create test user' });
  }
});

export default router;