# Customer Twin Chatbot Application

## Overview

This is a full-stack web application that generates synthetic customer profiles (digital twins) based on demographic preferences and enables conversational AI interaction to explore customer insights. Users can filter by demographics (city, age, gender, income), generate realistic customer profiles from a dataset of 3,610 customers, and chat with an AI assistant to understand shopping behaviors, spending patterns, and customer characteristics.

The application combines data science (customer similarity matching), conversational AI (OpenAI GPT-4o), and a modern web interface to provide data-driven insights for business intelligence and customer analysis.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework:** React 18 with TypeScript, using Vite as the build tool
- **Routing:** Wouter (lightweight client-side routing)
- **UI Components:** Shadcn UI library (Radix UI primitives) with the "new-york" style preset
- **Styling:** Tailwind CSS with custom design system based on Material Design principles
- **State Management:** TanStack Query (React Query) for server state management
- **Form Handling:** React Hook Form with Zod validation via @hookform/resolvers

**Design System:**
- Material Design-inspired approach optimized for data-heavy conversational interfaces
- Typography: Inter/Roboto font family with tabular numbers for financial data
- Two-column responsive layout (40% chat, 60% profile on desktop; stacked on mobile)
- Custom color system using HSL variables with light/dark mode support
- Spacing based on Tailwind's 2/4/6/8 unit system

**Key UI Patterns:**
- Chat interface with distinct user/bot message bubbles (rounded corners, different alignments)
- Customer profile cards with grid-based demographic information
- Form-based demographic selection with dropdowns
- Scrollable areas for chat history and profile content

### Backend Architecture

**Technology Stack:**
- **Runtime:** Node.js with TypeScript (ESNext modules)
- **Framework:** Express.js for REST API
- **AI Integration:** OpenAI API (GPT-4o model) for conversational capabilities
- **Data Processing:** Custom TwinEngine class for customer similarity matching
- **Validation:** Zod schemas shared between frontend and backend

**Core Components:**

1. **TwinEngine (server/twin-engine.ts):**
   - Loads customer data from CSV files (`features_smart_with_segments.csv` with 3,610 customers and 97 numeric features)
   - Implements k-nearest neighbors algorithm using scikit-learn patterns (ported to TypeScript)
   - Performs demographic filtering and similarity-based customer selection
   - Uses StandardScaler for feature normalization
   - Handles relaxed matching when exact demographic matches aren't available
   - **Flexible path resolution for development and production:**
     - Development: `path.join(__dirname, 'data', 'customers.csv')`
     - Production: `path.join(process.cwd(), 'server', 'data', 'customers.csv')`
     - Fallback: `path.join(process.cwd(), 'dist', 'server', 'data', 'customers.csv')`
   - Logs which path is being used for debugging

2. **OpenAI Client (server/openai-client.ts):**
   - Configured to use GPT-4o model (latest OpenAI model available)
   - Provides context-aware chat responses based on generated customer profiles
   - System prompts tailored for customer insights analysis
   - Detailed error messages for API issues (quota exceeded, invalid key, rate limits)
   - Supports fallback to OPENAI_API_KEY_NEW or OPENAI_API_KEY environment variables
   - Throws proper errors for transparent error handling

3. **API Routes (server/routes.ts):**
   - `GET /api/options` - Returns available demographic filter options (cities, age bands, genders, income bands)
   - `POST /api/generate-twin` - Generates customer profile based on demographic preferences
   - `POST /api/chat` - Processes chat messages with AI assistant and returns insights

**Development vs Production:**
- Development mode (server/index-dev.ts): Vite middleware integration with HMR
- Production mode (server/index-prod.ts): Serves pre-built static assets
- Custom logging middleware for API request tracking
- Flexible path resolution ensures CSV data is found in both environments

**Build & Deployment:**
- Frontend built by Vite to `dist/public/`
- Backend bundled by esbuild to `dist/index.js`
- CSV data file copied to `dist/server/data/customers.csv` via `copy-csv-to-dist.js` script
- Use `npm run build` to build, then `npm start` to run in production

### Data Storage Solutions

**Current Implementation:**
- In-memory storage using Map data structures (MemStorage class)
- CSV-based customer dataset with 3,610 customers and 97 numeric features
- No persistent database for user data or chat history

**Database Configuration (Prepared but Not Active):**
- Drizzle ORM configured for PostgreSQL
- Connection setup for Neon serverless database via @neondatabase/serverless
- Schema definitions in shared/schema.ts using Zod
- Migration system configured (drizzle-kit) but database features not implemented

**Data Models:**
- Customer profiles with 10+ key attributes (demographics, spending, app usage)
- Twin preferences for filtering (city, age_band, gender, income_band)
- Chat messages with role-based structure (user/assistant)

### Authentication and Authorization

**Current State:**
- No authentication system implemented
- User schema defined in shared/schema.ts but not actively used
- Session management prepared (connect-pg-simple) but not configured

**Prepared Infrastructure:**
- User model with username/password fields defined
- Storage interface includes getUserByUsername and createUser methods
- Express session middleware available in dependencies

### External Dependencies

**AI Services:**
- **OpenAI API:** GPT-4o model for conversational AI and customer insights analysis
  - Requires OPENAI_API_KEY_NEW or OPENAI_API_KEY environment variable
  - Configured for 1024 max completion tokens
  - Used for context-aware customer profile discussions
  - Shows clear error messages for quota/billing issues

**Database Services (Configured but Inactive):**
- **Neon PostgreSQL:** Serverless PostgreSQL via @neondatabase/serverless
  - Requires DATABASE_URL environment variable
  - Drizzle ORM as the query builder
  - Migration files stored in ./migrations directory

**UI Component Libraries:**
- Radix UI primitives (@radix-ui/*) for accessible components
- Lucide React for icons
- cmdk for command menu functionality
- date-fns for date manipulation
- vaul for drawer components

**Development Tools:**
- Replit-specific plugins for development experience (@replit/vite-plugin-*)
- TypeScript for type safety across the stack
- ESBuild for production bundling
- PostCSS with Tailwind and Autoprefixer

**Build and Deployment:**
- Vite for frontend development and building
- Express serves static files in production
- Environment-based configuration (NODE_ENV)
- Port configuration via environment variables for deployment flexibility

## Recent Changes (Nov 23, 2025)

### Fixed Deployment & AI Integration
1. **CSV Data Update:** Replaced customer dataset with features_smart_with_segments.csv containing 3,610 customers and 97 numeric features for more accurate twin generation

2. **OpenAI Model Fix:** Updated from non-existent "gpt-5" to "gpt-4o" (latest available OpenAI model)
   - AI chat now generates detailed, contextual customer insights
   - Supports fallback API key variable (OPENAI_API_KEY_NEW)

3. **CSV Path Resolution:** Implemented flexible path resolution that works in both development and production
   - Checks multiple possible CSV file locations
   - Logs which path is being used for debugging
   - Ensures CSV data is found during both local development and cloud deployment

4. **Build Script:** Created copy-csv-to-dist.js script to ensure CSV file is available in production build
   - Automatically copies data files to dist/server/data/ during build
   - Run before deployment to ensure CSV is in the build output

5. **Frontend Error Display:** Updated to show actual error messages from backend
   - Users see specific OpenAI errors (quota, invalid key, rate limits)
   - Clear error handling in chat interface

## Known Limitations

- No persistent data storage (all chat history and profiles are in-memory)
- Customer profiles are generated based on nearest-neighbor matching from the CSV dataset
- No user authentication or multi-user support
- Chat requires valid OpenAI API key with available quota/credits
- No database integration yet (prepared but not active)
