import type { Express } from "express";
import { createServer, type Server } from "http";
import { twinEngine } from "./twin-engine";
import { chatWithAI } from "./openai-client";
import { 
  twinPreferencesSchema, 
  chatRequestSchema,
  generatePersonaRequestSchema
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
      if (!preferences.city && !preferences.age_band && !preferences.gender && !preferences.income_band && !preferences.occupation) {
        return res.status(400).json({ error: 'Please provide at least one preference' });
      }

      const result = twinEngine.generatePersona(preferences);
      const syntheticProfile = result.full_profile;
      const displayProfile = result.display_profile;
      const qualitativeMatch = result.qualitative_match;

      // Helper function to convert fee_switch_threshold_num to INR range
      const convertFeeThresholdToRange = (threshold: number): string => {
        if (threshold >= 25) return 'INR 25-30';
        if (threshold >= 20) return 'INR 20-25';
        if (threshold >= 15) return 'INR 15-20';
        if (threshold >= 10) return 'INR 10-15';
        return 'INR 5-10';
      };

      // Build profile_dict for frontend compatibility
      // Include demographics, key behavioral fields, and ALL numeric features from synthetic profile
      const profile_dict: any = {
        name: twinEngine.generateRealisticName(displayProfile.demographics.gender),
        city: displayProfile.demographics.city,
        age_band: displayProfile.demographics.age_band,
        income_band: displayProfile.demographics.income_band,
        gender: displayProfile.demographics.gender,
        occupation: displayProfile.demographics.occupation,
      };

      // Add ALL numeric features from the synthetic profile (for debug mode)
      for (const [key, value] of Object.entries(syntheticProfile)) {
        if (typeof value === 'number' && !isNaN(value)) {
          profile_dict[key] = value;
        }
      }

      // Add formatted delivery fee threshold for easier debugging
      if (syntheticProfile.fee_switch_threshold_num !== undefined) {
        profile_dict['fee_switch_threshold_inr_range'] = convertFeeThresholdToRange(syntheticProfile.fee_switch_threshold_num);
      }

      // Add qualitative match data for frontend
      profile_dict['qual_match_quality'] = qualitativeMatch.match_quality;
      profile_dict['qual_respondents_count'] = qualitativeMatch.top_matches.length;
      if (qualitativeMatch.top_matches.length > 0) {
        profile_dict['qual_top_respondent'] = qualitativeMatch.top_matches[0];
      }

      res.json({
        success: true,
        profile_text: result.persona_description,
        profile_dict: profile_dict,
        chat_system_prompt: result.chat_system_prompt,
        qualitative_match: qualitativeMatch,
        relaxed_filters: result.metadata.relaxed_filters,
      });
    } catch (error: any) {
      console.error('Error generating twin:', error);
      res.status(500).json({ error: error.message || 'Failed to generate customer twin' });
    }
  });

  // Generate Persona (External API endpoint)
  app.post('/api/generate-persona', (req, res) => {
    try {
      const request = generatePersonaRequestSchema.parse(req.body);
      const demographics = request.demographics;
      
      // Check if at least one demographic is provided
      if (!demographics.city && !demographics.age_band && !demographics.gender && !demographics.income_band && !demographics.occupation) {
        return res.status(400).json({ error: 'Please provide at least one demographic filter' });
      }

      const result = twinEngine.generatePersona(demographics);
      const displayProfile = result.display_profile;
      const personaName = twinEngine.generateRealisticName(displayProfile.demographics.gender);
      const personaBio = result.persona_description.substring(0, 500); // First 500 chars as bio
      
      // Generate unique persona ID
      const personaId = `persona-${Date.now()}-${Math.random().toString(36).substring(7)}`;

      res.json({
        persona: {
          id: personaId,
          name: personaName,
          bio: personaBio,
          demographics: {
            city: displayProfile.demographics.city,
            age_band: displayProfile.demographics.age_band,
            gender: displayProfile.demographics.gender,
            income_band: displayProfile.demographics.income_band,
            occupation: displayProfile.demographics.occupation,
          },
          chat_endpoint: `/chat/${personaId}`,
        },
      });
    } catch (error: any) {
      console.error('Error generating persona:', error);
      res.status(500).json({ error: error.message || 'Failed to generate persona' });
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
