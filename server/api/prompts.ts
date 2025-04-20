import express from 'express';
import { z } from 'zod';
import { storage } from '../storage';
import { insertPromptSchema } from '@shared/schema';

const router = express.Router();

// Middleware to ensure a user is available in dev mode
const ensureUser = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Get all prompts
router.get('/', ensureUser, async (req, res) => {
  try {
    const prompts = await storage.getPrompts();
    res.json(prompts);
  } catch (error) {
    console.error('Error fetching prompts:', error);
    res.status(500).json({ error: 'Failed to fetch prompts' });
  }
});

// Get a specific prompt by ID
router.get('/:promptId', ensureUser, async (req, res) => {
  try {
    const promptId = parseInt(req.params.promptId);
    if (isNaN(promptId)) {
      return res.status(400).json({ error: 'Invalid prompt ID' });
    }
    
    const prompt = await storage.getPrompt(promptId);
    if (!prompt) {
      return res.status(404).json({ error: 'Prompt not found' });
    }
    
    res.json(prompt);
  } catch (error) {
    console.error('Error fetching prompt:', error);
    res.status(500).json({ error: 'Failed to fetch prompt' });
  }
});

// Create a custom prompt
router.post('/', ensureUser, async (req, res) => {
  try {
    // Validate the schema
    const validationSchema = insertPromptSchema.extend({
      sections: z.array(z.string().min(1)).min(1).max(5),
    });
    
    const data = validationSchema.parse(req.body);
    
    const prompt = await storage.createPrompt(data);
    
    res.status(201).json(prompt);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid prompt data', details: error.errors });
    }
    
    console.error('Error creating prompt:', error);
    res.status(500).json({ error: 'Failed to create prompt' });
  }
});

export default router;