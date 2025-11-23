import type { Express } from "express";
import { createServer, type Server } from "http";
import { twinEngine } from "./twin-engine";
import { chatWithAI } from "./openai-client";
import { 
  twinPreferencesSchema, 
  chatRequestSchema 
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get demographic options
  app.get('/api/options', (req, res) => {
    try {
      const options = twinEngine.getOptions();
      res.json(options);
    } catch (error: any) {
      console.error('Error getting options:', error);
      res.status(500).json({ error: error.message || 'Failed to get options' });
    }
  });

  // Generate customer twin
  app.post('/api/generate-twin', (req, res) => {
    try {
      const preferences = twinPreferencesSchema.parse(req.body);
      
      // Check if at least one preference is provided
      if (!preferences.city && !preferences.age_band && !preferences.gender && !preferences.income_band) {
        return res.status(400).json({ error: 'Please provide at least one preference' });
      }

      const result = twinEngine.generateTwin(preferences);
      
      console.log('Twin generation result:', JSON.stringify({
        has_profile_text: !!result.profile_text,
        has_profile_dict: !!result.profile_dict,
        profile_text_length: result.profile_text?.length,
        relaxed: result.relaxed_filters
      }));
      
      res.json({
        success: true,
        profile_text: result.profile_text,
        profile_dict: result.profile_dict,
        relaxed_filters: result.relaxed_filters,
      });
    } catch (error: any) {
      console.error('Error generating twin:', error);
      res.status(500).json({ error: error.message || 'Failed to generate customer twin' });
    }
  });

  // Chat endpoint
  app.post('/api/chat', async (req, res) => {
    try {
      const { message, context } = chatRequestSchema.parse(req.body);
      
      const response = await chatWithAI(message, context);
      
      res.json({ message: response });
    } catch (error: any) {
      console.error('Error in chat:', error);
      res.status(500).json({ error: error.message || 'Failed to process chat message' });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
