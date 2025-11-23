# Customer Twin Chatbot Application

## Overview

This is a full-stack web application that generates synthetic customer profiles (digital twins) based on demographic preferences and enables conversational AI interaction to explore customer insights. Users can filter by demographics (city, age, gender, income), generate realistic customer profiles from a dataset, and chat with an AI assistant to understand shopping behaviors, spending patterns, and customer characteristics.

The application combines data science (customer similarity matching), conversational AI (OpenAI GPT-5), and a modern web interface to provide data-driven insights for business intelligence and customer analysis.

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
- **AI Integration:** OpenAI API (GPT-5 model) for conversational capabilities
- **Data Processing:** Custom TwinEngine class for customer similarity matching
- **Validation:** Zod schemas shared between frontend and backend

**Core Components:**

1. **TwinEngine (server/twin-engine.ts):**
   - Loads customer data from CSV files
   - Implements k-nearest neighbors algorithm using scikit-learn patterns (ported to TypeScript)
   - Performs demographic filtering and similarity-based customer selection
   - Uses StandardScaler for feature normalization
   - Handles relaxed matching when exact demographic matches aren't available
   - **Flexible path resolution:** Supports both development and production environments by checking multiple CSV path locations:
     - Development: `path.join(__dirname, 'data', 'customers.csv')`
     - Production: `path.join(process.cwd(), 'server', 'data', 'customers.csv')`
     - Fallback: `path.join(process.cwd(), 'dist', 'server', 'data', 'customers.csv')`

2. **OpenAI Client (server/openai-client.ts):**
   - Configured to use GPT-5 model (latest as of August 2025)
   - Provides context-aware chat responses based on generated customer profiles
   - System prompts tailored for customer insights analysis
   - Detailed error messages for API issues (quota exceeded, invalid key, rate limits)
   - Throws proper errors instead of silently falling back

3. **API Routes (server/routes.ts):**
   - `GET /api/options` - Returns available demographic filter options
   - `POST /api/generate-twin` - Generates customer profile based on preferences
   - `POST /api/chat` - Processes chat messages with AI assistant

**Development vs Production:**
- Development mode (server/index-dev.ts): Vite middleware integration with HMR
- Production mode (server/index-prod.ts): Serves pre-built static assets
- Custom logging middleware for API request tracking
- Flexible path resolution ensures CSV data is found in both environments

### Data Storage Solutions

**Current Implementation:**
- In-memory storage using Map data structures (MemStorage class)
- CSV-based customer dataset loaded at startup
- No persistent database for user data or chat history

**Database Configuration (Prepared but Not Active):**
- Drizzle ORM configured for PostgreSQL
- Connection setup for Neon serverless database via @neondatabase/serverless
- Schema definitions in shared/schema.ts using Zod
- Migration system configured (drizzle-kit) but database features not implemented

**Data Models:**
- Customer profiles with 10+ attributes (demographics, spending, app usage)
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
- **OpenAI API:** GPT-5 model for conversational AI and customer insights analysis
  - Requires OPENAI_API_KEY environment variable
  - Configured for 1024 max completion tokens
  - Used for context-aware customer profile discussions
  - Shows clear error messages for quota/billing issues

**Database Services (Configured but Inactive):**
- **Neon PostgreSQL:** Serverless PostgreSQL via @neondatabase/serverless
  - Requires DATABASE_URL environment variable
  - Drizzle ORM as the query builder
  - Migration files stored in ./migrations directory

**Python Backend Integration (Attached Assets):**
- Flask-based twin generation API (twin_api.py)
- Pandas, scikit-learn, NumPy for data processing
- Flask-CORS for cross-origin requests
- Alternative implementation available for deployment on Replit/Render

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

### Fixed Deployment Issues
1. **CSV Path Resolution:** Updated twin-engine.ts to use flexible path resolution that works in both development and production
   - Checks multiple possible CSV file locations
   - Provides clear error messages if file is not found
   - Logs which path is being used for debugging

2. **OpenAI API Error Handling:** Improved error messages in openai-client.ts
   - Now throws detailed error messages for API issues (quota exceeded, invalid key, rate limits)
   - Shows actionable error messages to users in the chat interface
   - Logs full error details for debugging

3. **Frontend Error Display:** Updated home.tsx to show actual error messages from the backend
   - Error messages are now displayed in the chat instead of generic fallback text
   - Users can see specific issues (e.g., quota exceeded, invalid API key)

## Known Limitations

- No persistent data storage (all chat history and profiles are in-memory)
- Customer profiles are generated based on nearest-neighbor matching from the CSV dataset
- No user authentication or multi-user support
- Chat requires valid OpenAI API key with available quota
