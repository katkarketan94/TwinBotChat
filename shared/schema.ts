import { z } from "zod";

// Customer Profile Data Models
export const customerProfileSchema = z.object({
  customer_id: z.string().optional(),
  city: z.string(),
  age_band: z.string(),
  income_band: z.string(),
  gender: z.string(),
  occupation: z.string().optional(),
  online_tenure_years: z.number().optional(),
  planning_style_index: z.number().optional(),
  total_grocery_spend_num: z.number().optional(),
  online_grocery_spend_num: z.number().optional(),
  favorite_app: z.string().optional(),
});

export type CustomerProfile = z.infer<typeof customerProfileSchema>;

// Twin Generation Request
export const twinPreferencesSchema = z.object({
  city: z.string().optional(),
  age_band: z.string().optional(),
  gender: z.string().optional(),
  income_band: z.string().optional(),
});

export type TwinPreferences = z.infer<typeof twinPreferencesSchema>;

// Twin Generation Response
export const twinResponseSchema = z.object({
  success: z.boolean(),
  profile_text: z.string(),
  profile_dict: customerProfileSchema,
  relaxed_filters: z.boolean(),
});

export type TwinResponse = z.infer<typeof twinResponseSchema>;

// Demographic Options
export const demographicOptionsSchema = z.object({
  cities: z.array(z.string()),
  age_bands: z.array(z.string()),
  genders: z.array(z.string()),
  income_bands: z.array(z.string()),
});

export type DemographicOptions = z.infer<typeof demographicOptionsSchema>;

// Chat Message
export const chatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
  timestamp: z.number(),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

// Chat Request
export const chatRequestSchema = z.object({
  message: z.string(),
  context: z.object({
    has_profile: z.boolean(),
    profile_text: z.string().optional(),
  }).optional(),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

// Chat Response
export const chatResponseSchema = z.object({
  message: z.string(),
});

export type ChatResponse = z.infer<typeof chatResponseSchema>;
