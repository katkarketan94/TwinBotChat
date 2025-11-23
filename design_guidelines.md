# Design Guidelines: Digital Twin Chatbot Application

## Design Approach
**System-Based:** Material Design principles adapted for data-heavy conversational interface. Focus on clarity, hierarchy, and efficient data presentation.

## Core Design Elements

### A. Typography
- **Primary Font:** Inter or Roboto via Google Fonts CDN
- **Headings:** Font weight 600, sizes: text-2xl (profile headers), text-lg (section titles)
- **Body Text:** Font weight 400, text-base for chat messages and profile data
- **Labels:** Font weight 500, text-sm for data field labels
- **Numeric Data:** Tabular numbers (font-feature-settings: 'tnum') for financial/statistical values

### B. Layout System
**Spacing Primitives:** Tailwind units of 2, 4, 6, and 8 (p-4, gap-6, m-8, etc.)
- Component padding: p-4 to p-6
- Section spacing: space-y-6
- Card gaps: gap-4
- Container max-width: max-w-6xl

**Grid Structure:**
- Desktop: Two-column split (chat: 40%, profile: 60%) using grid-cols-5
- Mobile: Single column, stacked layout
- Chat column: col-span-2, fixed height with scrollable area
- Profile column: col-span-3, scrollable content

### C. Component Library

**Chat Interface:**
- Message bubbles with rounded-2xl corners
- User messages: align right, max-w-md
- Bot messages: align left, max-w-lg, distinct visual treatment
- Input field: Full-width with rounded-xl, shadow-sm
- Send button: Integrated into input field (absolute positioning)
- Typing indicator: Three animated dots

**Customer Profile Cards:**
- Section cards with rounded-xl borders
- Demographic info: Grid layout (grid-cols-2 gap-4)
- Financial metrics: Highlight boxes with subtle background
- App usage data: Horizontal stat bars or badge list
- Shopping preferences: Icon + text combinations

**Form Elements (Demographic Selection):**
- Dropdown selects with clear labels above
- Generate button: Primary action, full-width on mobile
- Form container: Sticky or collapsible on mobile

**Data Display:**
- Key-value pairs: Two-column layout with labels and values
- Numeric highlights: Larger text-xl for important metrics
- Percentage displays: Progress bars or inline badges
- Lists: Bullet points with consistent spacing

### D. Page Structure

**Main Application Layout:**
1. **Header (h-16):** App title, minimal navigation
2. **Main Container (flex h-[calc(100vh-4rem)]):**
   - Left: Chat interface with scrollable message area
   - Right: Customer profile display with scrollable content
3. **Mobile:** Stack vertically, tabs or accordion for chat/profile switching

**Chat Section:**
- Messages container: Scrollable, flex-col-reverse for auto-scroll
- Message timestamps: text-xs, muted
- Avatar icons: Small circular (w-8 h-8) for bot messages

**Profile Section:**
- Profile header with generated customer ID
- Demographic summary card (first view)
- Financial behavior section
- Shopping patterns section
- App usage analytics
- Relaxed filters warning badge (if applicable)

### E. Interactive States
- Buttons: Scale on hover (hover:scale-105), subtle shadow
- Input focus: Ring accent, scale border
- Loading: Skeleton screens for profile data, pulse animation
- Empty states: Centered messages with icons

### F. Responsive Behavior
- Desktop (lg+): Side-by-side layout
- Tablet (md): Reduce profile column size
- Mobile: Stack layout, tab navigation between chat/profile

## Images
**No hero image required.** This is a utility application.

**Avatar/Icons:**
- Bot avatar: Use icon library (chatbot icon or AI symbol)
- User avatar: Simple initials or generic user icon
- Profile section icons: Shopping cart, calendar, graph icons from Heroicons

**Placeholder for Profile:**
- If no twin generated: Empty state illustration or icon placeholder

---

**Design Philosophy:** Clean, professional interface prioritizing data readability and conversational flow. Minimal decorative elements, maximum information clarity.