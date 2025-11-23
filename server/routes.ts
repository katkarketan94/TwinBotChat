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

      const result = twinEngine.generatePersona(preferences);
      const syntheticProfile = result.full_profile;
      const displayProfile = result.display_profile;

      // Build profile_dict for frontend compatibility
      const profile_dict: any = {
        name: `${displayProfile.demographics.gender === 'Male' ? 'Mr.' : 'Ms.'} ${displayProfile.demographics.city.split(' ')[0]}`,
        city: displayProfile.demographics.city,
        age_band: displayProfile.demographics.age_band,
        income_band: displayProfile.demographics.income_band,
        gender: displayProfile.demographics.gender,
        occupation: displayProfile.demographics.occupation,
        online_tenure_years: syntheticProfile.online_tenure_years,
        planning_style_index: syntheticProfile.planning_style_index,
        total_grocery_spend_num: syntheticProfile.total_grocery_spend_num,
        online_grocery_spend_num: syntheticProfile.online_grocery_spend_num,
      };

      // Add app preference fields
      const appFields = [
        'preferred2yrs_Swiggy',
        'preferred2yrs_Bigbasket',
        'preferred2yrs_JioMart',
        'preferred2yrs_Grofers',
        'preferred2yrs_Dunzo',
        'preferred2yrs_Flipkart_grocery',
        'preferred2yrs_Amazon_Fresh',
        'preferred2yrs_BBDaily',
        'preferred2yrs_Country_Delight',
        'preferred2yrs_Milkbasket',
        'preferred2yrs_Zepto',
        'preferred2yrs_Dmart'
      ];

      for (const field of appFields) {
        profile_dict[field] = syntheticProfile[field] || 0;
      }

      res.json({
        success: true,
        profile_text: result.persona_description,
        profile_dict: profile_dict,
        chat_system_prompt: result.chat_system_prompt,
        relaxed_filters: result.metadata.relaxed_filters,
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
