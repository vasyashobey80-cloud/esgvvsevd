# ElectroPlan

## Overview

ElectroPlan is a mobile-first field application for electricians that transforms PDF construction plans into interactive work maps. The app enables on-site electrical teams to overlay markers on plan sheets, track installation progress through status workflows, and work seamlessly offline on construction sites.

The core value proposition is providing a professional-grade tool that competes with Fieldwire/PlanGrid but specializes in electrical systems (power + low-voltage) with electric-specific logic, status tracking, and deviation management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Client Architecture (React Native / Expo)
- **Framework**: Expo SDK 54 with React Native 0.81, targeting iOS, Android, and web
- **Navigation**: React Navigation v7 with native stack navigators nested inside bottom tab navigator
- **State Management**: React Query for server state, React Context for app-wide state (language preferences)
- **Styling**: Custom theming system with light/dark mode support, consistent design tokens in `constants/theme.ts`
- **Offline Storage**: AsyncStorage for local persistence of plans, markers, team data, and problems
- **Animations**: React Native Reanimated for smooth UI interactions
- **Internationalization**: i18n-js with support for English, Czech, and Ukrainian

### Server Architecture (Express)
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM for schema definition and migrations
- **API Pattern**: REST endpoints prefixed with `/api`
- **Storage Layer**: Abstract `IStorage` interface with in-memory implementation (prepared for database integration)

### Directory Structure
- `client/` - React Native mobile app code
  - `components/` - Reusable UI components
  - `screens/` - Screen-level components
  - `navigation/` - Stack and tab navigators
  - `hooks/` - Custom React hooks
  - `lib/` - Utilities (i18n, data types, storage, API client)
  - `contexts/` - React Context providers
  - `constants/` - Theme and design tokens
- `server/` - Express backend
- `shared/` - Shared schema definitions (Drizzle + Zod)
- `migrations/` - Database migration files

### Key Design Decisions

**Offline-First Approach**: The app stores all critical data locally using SQLite (expo-sqlite) for plans, markers, photos, and problems. AsyncStorage is only used for settings (language/theme preferences). This ensures electricians can work without internet on construction sites. Server sync will use a local event queue (local_events table) for push/pull pattern.

**Language Switching**: The i18n system uses language-dependent keys on all navigators (RootStackNavigator, MainTabNavigator, and all stack navigators) to force complete re-renders when the language changes. This ensures tab bar labels, headers, and all UI text update immediately when users switch between English, Czech, and Ukrainian.

**Electrical System Taxonomy**: Domain-specific system codes (POWER, LAN, WIFI, CCTV, ALARM, IPVD, AV, GEN) with associated colors, element types, and status workflows. This specialization differentiates from general-purpose construction apps.

**Overlay-Based Plan Viewing**: PDF plans are not edited directly. Instead, the app stores an overlay layer of markers with coordinates and metadata, preserving the original plans while enabling rich interactivity.

**Premium UX Focus**: Large touch targets, haptic feedback, smooth animations, and high contrast for outdoor visibility. The radial marker placement menu is designed as a signature interaction.

**Status Flow Rules**: Each element type (outlet, switch, sensor, etc.) has its own status workflow defined in `client/lib/data.ts`. Status transitions are validated by `client/lib/status-rules.ts` which checks requirements (e.g., photo needed for completion, prerequisite statuses). Status colors are standardized across the app.

**Feature Flags**: The app uses a modular feature flag system (`client/lib/feature-flags.ts`) to toggle features:
- `RADIAL_MENU_ENABLED`: Quick marker placement with system preselection (enabled by default)
- `PDF_VIEWER_ENABLED`: PDF rendering using WebView + PDF.js

**Copy Mode**: PlanViewerScreen includes a Copy Mode (toggle with copy icon in toolbar). When enabled and a marker is selected, tapping empty space creates a duplicate marker with the same element type at the new position. New markers start with "planned" status.

**Planned/Actual View Toggle**: Markers track both planned coordinates (plannedX, plannedY) and actual coordinates (x, y). The toolbar includes an eye icon to toggle between viewing planned positions (original design layout) and actual positions (where markers were moved during installation). Edit mode is disabled when viewing planned positions.

**Demo Data System**: Settings screen includes a Demo Data section with:
- Load demo data button: Creates 3 sample plans with 14 markers of various systems and statuses
- Reset all data button: Clears all plans, markers, photos, and problems from SQLite
- Current data display: Shows count of plans and markers in the database

**Multi-Page PDF Support**: Markers include a `pageIndex` field to track which page they belong to. The PlanViewerScreen supports page navigation for multi-page PDF plans.

**Deviation Tracking**: Markers can be flagged with deviations requiring a minimum 5-character reason. Validation occurs in MarkerDetailsScreen with translations for all supported languages.

**Dashboard Problem Detection**: The dashboard queries identify three types of problems:
1. Markers with status !== 'completed'
2. Markers with deviation flags
3. Markers missing required photos

**Premium UI Enhancements (Production-Ready Features)**:
- **ProgressRing Component**: Animated circular progress indicator with spring animations, used on Dashboard stats and ProjectsScreen cards
- **FilterBar Component**: Inline filter chips for system and status filtering in Plan Viewer
- **MarkerListView Component**: Alternative list view of markers with search, system/status badges, and tap-to-navigate
- **PhotoViewer Component**: Full-screen photo viewer with pinch-to-zoom, pan gestures, and swipe-to-close
- **SkeletonLoader Component**: Shimmer-animated loading placeholders for cards and lists
- **SyncBadge Component**: Animated sync status indicator with rotating icon, pulse effects, and contextual messaging
- **EmptyState Component**: Type-based empty states with BounceIn animations and MiniEmptyState variant
- **Multi-Select Mode**: Bulk marker selection with checkmark overlays, select all/clear actions, and batch status updates
- **Share Plan**: Capture plan view as image using react-native-view-shot and share via expo-sharing
- **Quick Actions**: Long-press marker quick action menu for status changes with validation
- **Layer Toggles**: System visibility controls (show/hide POWER, LAN, WIFI, etc.) in toolbar
- **Haptic Feedback**: Context-appropriate haptics throughout (light for taps, medium for actions, heavy for confirmations)

## Backend API (Production-Ready)

### Authentication Endpoints
- `POST /api/auth/register` - Register new user (email, password, name)
- `POST /api/auth/login` - Login and receive session token
- `POST /api/auth/logout` - Logout and invalidate session
- `GET /api/auth/me` - Get current user profile
- `PATCH /api/auth/me` - Update user profile

### Projects Endpoints
- `GET /api/projects` - List all projects for current user
- `POST /api/projects` - Create new project
- `GET /api/projects/:projectId` - Get project details with stats
- `PATCH /api/projects/:projectId` - Update project
- `DELETE /api/projects/:projectId` - Delete project (owner only)

### Team Endpoints
- `GET /api/projects/:projectId/members` - List team members
- `POST /api/projects/:projectId/invite` - Invite member by email
- `POST /api/invitations/:token/accept` - Accept team invitation
- `PATCH /api/projects/:projectId/members/:userId` - Update member role
- `DELETE /api/projects/:projectId/members/:userId` - Remove member

### Plan Sheets Endpoints
- `GET /api/projects/:projectId/plans` - List plan sheets
- `POST /api/projects/:projectId/plans` - Create plan sheet
- `GET /api/plans/:planId` - Get plan details
- `PATCH /api/plans/:planId` - Update plan
- `DELETE /api/plans/:planId` - Delete plan

### Markers Endpoints
- `GET /api/plans/:planId/markers` - Get markers for plan
- `GET /api/projects/:projectId/markers` - Get all markers for project
- `GET /api/markers/:markerId` - Get marker with photos
- `POST /api/plans/:planId/markers` - Create marker
- `PATCH /api/markers/:markerId` - Update marker
- `POST /api/markers/batch-update` - Batch update multiple markers
- `DELETE /api/markers/:markerId` - Delete marker

### Photos Endpoints
- `GET /api/markers/:markerId/photos` - Get photos for marker
- `POST /api/markers/:markerId/photos` - Upload photo
- `DELETE /api/photos/:photoId` - Delete photo

### Problems Endpoints
- `GET /api/projects/:projectId/problems` - List problems
- `POST /api/projects/:projectId/problems` - Create problem
- `GET /api/problems/:problemId` - Get problem details
- `PATCH /api/problems/:problemId` - Update/resolve problem

### Sync Endpoints (Offline Support)
- `GET /api/projects/:projectId/sync?since=` - Get sync events since timestamp
- `POST /api/projects/:projectId/sync` - Push offline events

### Audit & Stats Endpoints
- `GET /api/projects/:projectId/audit` - Get audit logs (admin only)
- `GET /api/projects/:projectId/stats` - Get project statistics
- `GET /api/health` - API health check

### Security Features
- Session-based authentication with 30-day expiry
- Role-based access control (OWNER_ADMIN, FOREMAN, WORKER, VIEWER)
- Rate limiting (500 req/15min general, 20 req/15min for auth)
- Helmet security headers
- CORS with Replit domain whitelisting
- Audit logging for all changes

## External Dependencies

### Database
- PostgreSQL via Drizzle ORM (schema in `shared/schema.ts`)
- Tables: users, sessions, projects, project_members, plan_sheets, markers, photos, problems, sync_events, audit_logs, invitations
- Connection configured through `DATABASE_URL` environment variable

### Frontend Services
- Expo managed workflow for builds and development
- SQLite (expo-sqlite) for offline data persistence (plans, markers, photos, problems)
- AsyncStorage only for settings (language, theme preferences)
- Expo Image Picker for photo attachments
- Expo Haptics for tactile feedback
- Expo Localization for device language detection

### Development Environment
- Metro bundler proxied through Replit domain for mobile development
- Express server runs on port 5000 with CORS configured for Replit domains
- TypeScript with strict mode enabled
- ESLint with Expo config and Prettier for code quality