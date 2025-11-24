# Customer Twin Chatbot Application

## Overview

This is a full-stack web application that generates **unified digital twins** combining quantitative customer data with qualitative interview insights. Users select demographic preferences (city, age, gender, income) to generate realistic customer personas with both statistical profiles and real customer voice. The system enables conversational AI interaction to explore customer shopping behaviors, preferences, and decision-making patterns.

The application combines:
- **Quantitative Analysis**: Synthetic profile generation from 3,610 customers with 468 numeric features using weighted averaging
- **Qualitative Insights**: Real interview transcripts from 25 IDI respondents matched by demographics
- **Conversational AI**: OpenAI GPT-4o for natural, authentic customer interactions

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework:** React 18 with TypeScript, using Vite as the build tool
- **Routing:** Wouter (lightweight client-side routing)
- **UI Components:** Shadcn UI library (Radix UI primitives) with the "new-york" style preset
- **Styling:** Tailwind CSS with custom design system
- **State Management:** TanStack Query (React Query) for server state management
- **Form Handling:** React Hook Form with Zod validation

**Key Features:**
- Chat interface with distinct user/bot message bubbles
- Customer profile cards with demographic and spending information
- Form-based demographic selection with dropdowns
- Debug mode toggle for accessing technical fields
- Tab-based layout (Chat/Profile) on mobile, side-by-side on desktop

### Backend Architecture - Unified Quant + Qual System

**Technology Stack:**
- **Runtime:** Node.js with TypeScript (ESNext modules)
- **Framework:** Express.js for REST API
- **AI Integration:** OpenAI API (GPT-4o model)
- **Data Processing:** Custom hybrid engine combining quantitative and qualitative twin generation
- **Validation:** Zod schemas shared between frontend and backend

**Core Components:**

#### 1. Quantitative Twin Engine (TwinEngine in server/twin-engine.ts)
- Loads customer data from CSV: `server/data/customers.csv` (3,610 customers, 468 numeric features)
- Implements k-nearest neighbors with weighted averaging
- Normalizes features by standard deviation
- Applies relaxed demographic filtering (±10 years age, ±500k income)
- Generates synthetic spending patterns and behavioral profiles
- **Output:** Full quantitative profile with all 468 features

#### 2. Qualitative Twin Engine (QualTwinEngine in server/qual-twin.ts)
- Reads interview transcripts from Excel: `VOC_1105_-_E-groceries_VoC_research_-_Transcripts.xlsx` (25 respondents)
- Extracts and normalizes respondent demographics (age, city tier, income, gender)
- Calculates weighted distances using 4D matching:
  - Age similarity (40% weight): normalized Euclidean distance
  - Income similarity (30% weight): normalized Euclidean distance
  - City tier match (20% weight): binary exact match
  - Gender match (10% weight): binary exact match
- Finds top-3 closest respondents as qualitative matches
- Assigns similarity weights (inverse distance formula)
- Evaluates match quality: excellent/good/fair/weak
- **Output:** Matched respondents with insights and influence weights

#### 3. Unified Persona Assembly
- Combines quantitative spine (demographics, spending, behavior) with qualitative voice (real customer insights)
- Extracts key insights from matched respondents' transcripts
- Generates system prompt incorporating both dimensions
- Returns complete persona object with all data

**API Routes:**

- `GET /api/options` - Returns demographic filter options
- `POST /api/generate-twin` - Generates unified persona with both quant and qual data (Internal use)
  - Input: Demographics (city, age_band, gender, income_band, occupation)
  - Output: 
    - `profile_text`: Quantitative profile description
    - `profile_dict`: All numeric features (468) + qualitative metadata (for debug mode)
    - `chat_system_prompt`: Combined quant+qual system prompt for AI
    - `qualitative_match`: Matched respondents with insights and weights
- `POST /api/generate-persona` - **External API endpoint for persona generation**
  - Input: 
    ```json
    {
      "demographics": {
        "city": "Mumbai",
        "gender": "Male",
        "age_band": "26-30 years",
        "income_band": "INR 10,00,001 to 15,00,000",
        "occupation": "Salaried"
      },
      "behavioral_filters": {
        "zepto_user": true,
        "churned": true,
        "churn_reason": "pricing"
      }
    }
    ```
  - Output:
    ```json
    {
      "persona": {
        "id": "persona-1763979365378-g5npao",
        "name": "Parth Bose",
        "bio": "Full persona description (first 500 characters)",
        "demographics": {
          "city": "Mumbai",
          "age_band": "26-30 years",
          "gender": "Male",
          "income_band": "INR 10,00,001 to 15,00,000",
          "occupation": "Salaried"
        },
        "chat_endpoint": "/chat/persona-1763979365378-g5npao"
      }
    }
    ```
  - Notes: `behavioral_filters` are optional and can be stored for future filtering use
- `POST /api/chat` - Processes user messages with AI assistant

**System Prompt Generation:**
The unified system prompt includes:
1. Quantitative spine: Demographics, spending patterns, shopping behavior
2. Qualitative voice: 3 matched respondent profiles with weighted influence
3. Instructions for blending quant consistency with qual authenticity
4. Cultural context for Indian e-grocery market

### Data & Matching Strategy

**Quantitative Data:**
- 3,610 customer records from e-grocery transaction database
- 468 numeric features covering:
  - Demographics (age, income, occupation)
  - App preferences (preferred2yrs_* fields for 14 apps)
  - Spending patterns (by app and category)
  - Delivery preferences (fee thresholds, delivery time tolerance)
  - Shopping behavior (frequency, planning style, channel preference)
  - Quality ratings (brand, price, delivery, customer service per app)
  - Reasons for switching/not using apps

**Qualitative Data:**
- 25 in-depth interview (IDI) respondents with transcripts
- Extracted demographics: Age, Gender, Location (City), Income Level
- Interview insights: App usage, shopping behaviors, pain points, preferences
- Weighted matching ensures diverse perspectives based on demographic proximity

**Matching Algorithm:**
1. Normalize numeric features (age, income) by range
2. Calculate weighted Euclidean distance to all respondents
3. Sort by distance (closest = best match)
4. Inverse distance weighting for top-3 respondents
5. Determine match quality based on best distance score

### Debug Mode

**Feature:** Toggle-enabled debug mode on frontend allows querying any numeric field from profile_dict

**Accessible Fields:**
- All 468 quantitative features from the CSV (e.g., `preferred2yrs_Zepto`, `Zepto_delivery_charge_num`)
- Qualitative metadata (e.g., `qual_match_quality`, `qual_respondents_count`)
- Formatted fields (e.g., `fee_switch_threshold_inr_range`)

**Usage:**
1. Generate a persona
2. Enable debug mode toggle
3. Ask questions using field names: "What is your preferred2yrs_Swiggy?" or "What is your qual_match_quality?"
4. Response format: `[DEBUG] field_name: value`

### Authentication and Authorization

**Current State:**
- No authentication system implemented
- Open access to all API endpoints
- Session management prepared but not activated

### External Dependencies

**AI Services:**
- **OpenAI API:** GPT-4o model for conversational persona interaction
  - Requires OPENAI_API_KEY_NEW or OPENAI_API_KEY environment variable
  - Max completion tokens: 350
  - Temperature: 0.8 for natural variation

**Data Files:**
- CSV: `server/data/customers.csv` - 3,610 customer records
- Excel: `attached_assets/VOC_1105_-_E-groceries_VoC_research_-_Transcripts_1763971029913.xlsx` - Interview transcripts

**UI Component Libraries:**
- Radix UI primitives, Lucide React icons, Shadcn components
- Date-fns, cmdk, vaul, framer-motion

**Build & Deployment:**
- Vite for frontend with hot module replacement
- Express serves static files in production
- Environment-based configuration (NODE_ENV)

## Recent Changes (Nov 24, 2025)

### Unified Quant + Qual Persona System
1. **Created Qualitative Twin Engine (qual-twin.ts)**
   - Reads and processes interview transcripts from Excel file
   - Implements weighted demographic matching (age, income, city tier, gender)
   - Finds top-3 closest respondents per demographic profile
   - Assigns similarity weights via inverse distance formula

2. **Integrated with Quantitative Engine**
   - Modified twin-engine.ts to initialize QualTwinEngine
   - Updated generatePersona() to generate both quant and qual data
   - Created buildUnifiedChatSystemPrompt() combining both dimensions

3. **System Prompt Enhancement**
   - Now includes real respondent insights with influence weights
   - Balances quantitative consistency with qualitative authenticity
   - Instructions for AI to draw from real customer voice

4. **API Response Expansion**
   - Returns `qualitative_match` object with matched respondents
   - Includes `qual_match_quality`, `qual_respondents_count` in profile_dict
   - All data available for debug mode querying

5. **Debug Mode Compatibility**
   - Debug mode still works with all existing numeric fields
   - New qualitative metadata fields also queryable
   - No breaking changes to existing debug functionality

6. **External API Endpoint: POST /api/generate-persona**
   - New standardized REST API for external integration
   - Accepts demographics and optional behavioral_filters
   - Returns persona with unique ID, name, bio, demographics, and chat_endpoint
   - Supports integration with external systems for persona generation

## Technical Implementation Details

**Demographic Mapping:**
```
Age Band → Numeric Age (midpoint)
  "26-30 years" → 28

Income Band → Lakhs (midpoint)
  "INR 10,00,001 to 15,00,000" → 12.5L

City → Tier (1/2/3)
  "Mumbai" → Tier 1
  "Pune" → Tier 2
  "Jaipur" → Tier 3
```

**Match Quality Scale:**
- excellent: Distance ≤ 0.15
- good: Distance 0.15-0.30
- fair: Distance 0.30-0.50
- weak: Distance > 0.50

## Known Limitations

- Excel interview transcripts must be at expected path for qualitative matching
- If Excel file not found, system gracefully falls back to weak matching
- No persistent data storage (all profiles are in-memory)
- Chat history limited to session memory
- OpenAI API key required for conversational functionality
- Limited to 3 top respondent matches per generation

## Future Enhancements

- Database integration for persistent persona storage and chat history
- More respondent transcripts for richer qualitative matching
- Additional weighting dimensions (occupation, shopping category preferences)
- Qualitative transcription extraction improvements
- User authentication and personalized persona collections

