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
  planned_monthly_freq_num: z.number().optional(),
  total_grocery_spend_num: z.number().optional(),
  online_grocery_spend_num: z.number().optional(),
  favorite_app: z.string().optional(),
  // App frequency fields
  frequency_app_zepto_num: z.number().optional(),
  frequency_app_swiggy_num: z.number().optional(),
  frequency_app_bigbasket_num: z.number().optional(),
  frequency_app_jiomart_num: z.number().optional(),
  frequency_app_blinkit_num: z.number().optional(),
  frequency_app_dunzo_num: z.number().optional(),
  frequency_app_flipkart_grocery_num: z.number().optional(),
  frequency_app_amazon_fresh_num: z.number().optional(),
  frequency_app_bbnow_num: z.number().optional(),
  frequency_app_bbdaily_num: z.number().optional(),
  frequency_app_country_delight_num: z.number().optional(),
  frequency_app_milkbasket_num: z.number().optional(),
  qual_match_quality: z.string().optional(),
  qual_respondents_count: z.number().optional(),
}).passthrough();

export type CustomerProfile = z.infer<typeof customerProfileSchema>;

// Twin Generation Request
export const twinPreferencesSchema = z.object({
  city: z.string().optional(),
  age_band: z.string().optional(),
  gender: z.string().optional(),
  income_band: z.string().optional(),
  occupation: z.string().optional(),
});

export type TwinPreferences = z.infer<typeof twinPreferencesSchema>;

// Behavioral Filters (for future use / external API)
export const behavioralFiltersSchema = z.object({
  zepto_user: z.boolean().optional(),
  churned: z.boolean().optional(),
  churn_reason: z.string().optional(),
}).passthrough();

export type BehavioralFilters = z.infer<typeof behavioralFiltersSchema>;

// Generate Persona Request (External API format)
export const generatePersonaRequestSchema = z.object({
  demographics: twinPreferencesSchema,
  behavioral_filters: behavioralFiltersSchema.optional(),
});

export type GeneratePersonaRequest = z.infer<typeof generatePersonaRequestSchema>;

// Generate Persona Response
export const generatePersonaResponseSchema = z.object({
  persona: z.object({
    id: z.string(),
    name: z.string(),
    bio: z.string(),
    demographics: z.object({
      city: z.string(),
      age_band: z.string(),
      gender: z.string(),
      income_band: z.string(),
      occupation: z.string().optional(),
    }),
    chat_endpoint: z.string(),
  }),
});

export type GeneratePersonaResponse = z.infer<typeof generatePersonaResponseSchema>;

// Qualitative respondent match
export const respondentMatchSchema = z.object({
  age: z.number(),
  gender: z.string(),
  location: z.string(),
  income_L: z.number(),
  weight: z.number(),
  distance: z.number().optional(),
  key_insights: z.array(z.string()).optional(),
});

export type RespondentMatch = z.infer<typeof respondentMatchSchema>;

// Twin qualitative result
export const twinResultSchema = z.object({
  top_matches: z.array(respondentMatchSchema),
  match_quality: z.string(),
});

export type TwinResult = z.infer<typeof twinResultSchema>;

// Twin Generation Response
export const twinResponseSchema = z.object({
  success: z.boolean(),
  profile_text: z.string(),
  profile_dict: customerProfileSchema,
  relaxed_filters: z.boolean(),
  chat_system_prompt: z.string().optional(),
  qualitative_match: twinResultSchema.optional(),
});

export type TwinResponse = z.infer<typeof twinResponseSchema>;

// Demographic Options
export const demographicOptionsSchema = z.object({
  cities: z.array(z.string()),
  age_bands: z.array(z.string()),
  genders: z.array(z.string()),
  income_bands: z.array(z.string()),
  occupations: z.array(z.string()),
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
    chat_system_prompt: z.string().optional(),
  }).optional(),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

// Chat Response
export const chatResponseSchema = z.object({
  message: z.string(),
});

export type ChatResponse = z.infer<typeof chatResponseSchema>;
