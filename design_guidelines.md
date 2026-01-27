# ElectroPlan Design Guidelines

## Brand Identity

**Purpose**: Professional field tool for electricians to transform PDF plans into live work maps. Must work flawlessly offline on construction sites.

**Aesthetic Direction**: **Industrial Precision**
- Clean, utilitarian, high-contrast for outdoor visibility
- Blueprint-inspired accents (subtle grid patterns, technical line weights)
- Confidence through clarity: large touch targets, bold status indicators, minimal decoration
- Professional credibility: this is CAD-grade precision, not a consumer app

**Memorable Element**: The radial marker placement menu - a signature interaction that feels like using professional drafting tools. Fast, tactile, muscle-memory friendly.

## Navigation Architecture

**Root Navigation**: Bottom Tab Bar (5 tabs)
- Dashboard (SF Symbol: chart.bar.fill) - Default tab
- Plans (SF Symbol: doc.text.image) 
- Library (SF Symbol: square.grid.2x2)
- Team (SF Symbol: person.2.fill)
- Settings (SF Symbol: gear)

**Core Action**: Add Marker - Floating Action Button (FAB) overlays Plan Viewer, positioned bottom-right above tab bar.

## Screen-by-Screen Specifications

### 1. Dashboard
**Purpose**: Control center - surface problems and today's priorities

**Layout**:
- Header: Transparent, large title "Dashboard", right button: filter icon
- Scrollable content, top inset: headerHeight + Spacing.xl
- Sections: "Problems" card, "Today" card, "Quick Actions" grid
- Bottom inset: tabBarHeight + Spacing.xl

**Components**:
- Problem list items: compact cards with floor badge, element icon, status chip, deviation/issue indicator
- Quick action grid: 2×2 buttons (Add Marker, Add Issue, Search, Last Plan) with icons + labels
- Empty state illustration if no problems

### 2. Plans List
**Purpose**: Access project plan sheets

**Layout**:
- Header: Default nav, title "Plans", right button: upload icon (permission-gated)
- Scrollable list, top inset: Spacing.xl, bottom inset: tabBarHeight + Spacing.xl
- List items: floor name, revision number, thumbnail preview, last modified

**Components**:
- Thumbnail cards with subtle border, tap to open Plan Viewer
- Empty state: "No plans uploaded" with upload prompt

### 3. Plan Viewer (CORE SCREEN)
**Purpose**: Interactive PDF with marker overlay

**Layout**:
- Header: Transparent, back button, plan name, right buttons: filter + sync status
- PDF canvas fills screen with pinch-zoom, pan
- Marker overlay layer: SVG icons positioned at x/y coordinates
- FAB bottom-right: "+" to add marker
- Bottom inset for FAB: tabBarHeight + Spacing.xl + 16 (FAB doesn't overlap tab bar)
- Top inset for transparent header: headerHeight + Spacing.xl

**Components**:
- Markers: SVG icon (24×24 default, scales with zoom) + status ring (4px stroke, color-coded)
- Long-press radial menu: 6 favorite element types in circle, center icon shows selected
- Filter chip bar (sticky below header): System/Status/Deviation toggles
- Offline indicator: small pill top-center below header
- Sync status: animated icon in header if syncing

**Interactions**:
- Tap marker → Marker Details bottom sheet slides up
- Long-press blank area → Radial menu appears
- Drag marker (actual mode) → semi-transparent during drag, snaps on release

### 4. Marker Details (Bottom Sheet)
**Purpose**: View/edit marker with minimal taps

**Layout**:
- Swipe handle at top
- Header: Element icon (40×40) + name + auto code, close button
- Status chip (large, current status)
- Status flow progress bar: horizontal steps with checkmarks
- Planned/Actual toggle switch
- Form fields (schema-driven): assignee, notes, cable type, test result
- Photo gallery (horizontal scroll)
- Deviation section (conditional): badge + note field
- History collapse (last 5 changes)
- Bottom action buttons: Delete (destructive) / Save (primary)

**Components**:
- Status chips: pill-shaped, bold text, status color background
- Progress steps: horizontal line with circular nodes, completed = filled, current = ring, future = outline
- Photo thumbnails: 80×80, tap to fullscreen, "+" to add
- Permission-gated actions hidden for viewer/worker roles

### 5. Library
**Purpose**: Browse and customize element types

**Layout**:
- Header: Default nav, title "Library", right button: "+" to add custom type
- Grouped list by System (POWER, LAN, WIFI, etc.)
- Top inset: Spacing.xl, bottom inset: tabBarHeight + Spacing.xl

**Components**:
- System section headers: bold, uppercase, system color accent
- Element type rows: icon preview + localized name + status flow badge
- Tap row → Element Type Detail screen (stack navigation)

### 6. Team
**Purpose**: Manage project members and permissions

**Layout**:
- Header: Default nav, title "Team", right button: "Invite" (permission-gated)
- List of members, top inset: Spacing.xl, bottom inset: tabBarHeight + Spacing.xl

**Components**:
- Member cards: avatar (40×40) + name + role badge
- Role badges: small pills (OWNER, FOREMAN, WORKER, VIEWER)
- Swipe actions: Edit role (admin only), Remove (admin only)

### 7. Settings
**Purpose**: App preferences and account

**Layout**:
- Header: Default nav, title "Settings"
- Grouped settings list, top inset: Spacing.xl, bottom inset: tabBarHeight + Spacing.xl

**Sections**:
- Language: EN / CS / UA (radio buttons)
- Appearance: Light / Dark / System
- Offline Storage: cache size display + "Clear cache" button
- Account: Email display, Logout (destructive), Delete Account (nested, double confirmation)

## Color Palette

**Background**:
- bg.primary: #FFFFFF (light) / #0A0A0A (dark)
- bg.secondary: #F5F5F5 (light) / #1C1C1E (dark)
- bg.elevated: #FFFFFF (light) / #2C2C2E (dark)

**System Colors** (for status/system badges):
- POWER: #FF6B35 (safety orange)
- LAN: #2E86DE (data blue)
- WIFI: #5F27CD (wireless purple)
- CCTV: #00D2D3 (surveillance cyan)
- ALARM: #EE5A6F (alert red)
- IPVD: #6C5CE7 (intercom violet)
- AV: #FD79A8 (media pink)
- GEN: #A8A8A8 (neutral gray)

**Status Colors**:
- Planned: #A8A8A8 (neutral gray)
- In Progress: #FFB142 (amber)
- Completed: #26DE81 (success green)
- Issue: #EE5A6F (error red)
- Deviation: #FF6B35 (warning orange)

**Text**:
- text.primary: #000000 (light) / #FFFFFF (dark)
- text.secondary: #6C6C70 (light) / #98989D (dark)
- text.tertiary: #C7C7CC (light) / #48484A (dark)

**Accent**:
- accent.primary: #FF6B35 (blueprint orange - used for FAB, primary actions, radial menu)

**Semantic**:
- success: #26DE81
- error: #EE5A6F
- warning: #FFB142

## Typography

**Font**: System font (SF Pro on iOS, Roboto on Android) for maximum legibility in field conditions.

**Type Scale**:
- Hero: 34pt, Bold (Dashboard section headers)
- Title: 28pt, Bold (Screen titles)
- Headline: 17pt, Semibold (Card headers, list items)
- Body: 15pt, Regular (Default text)
- Caption: 13pt, Regular (Secondary info, timestamps)
- Label: 11pt, Medium, Uppercase (Badges, system labels)

## Visual Design

- **Icons**: Feather icons for UI actions, custom SVG for electrical elements (see Assets)
- **Shadows**: FAB only - shadowOffset: (0, 2), shadowOpacity: 0.15, shadowRadius: 4
- **Borders**: 1px strokes for cards, use bg.secondary color for subtle separation
- **Corner Radius**: 12px for cards, 8px for buttons/chips, 20px for FAB
- **Touch Targets**: Minimum 44×44pt for all interactive elements (critical for gloved hands)
- **Status Rings**: 4px stroke around marker icons, color matches current status
- **Radial Menu**: 6 evenly-spaced icons at 80px radius from touch point, 40×40pt icons, semi-transparent backdrop

## Assets to Generate

**App Identity**:
- `icon.png` (1024×1024) - Orange electrical bolt on blueprint grid background
- `splash-icon.png` (1024×1024) - Simplified version of app icon

**Empty States** (512×512, simple line illustrations, use accent.primary color):
- `empty-problems.png` - Checkmark in circle, used in Dashboard when no problems
- `empty-plans.png` - Rolled blueprint, used in Plans list when empty
- `empty-today.png` - Calendar with checkmark, used in Dashboard Today section
- `empty-library.png` - Grid of element icons, used in Library (rare)

**Electrical Element Icons** (SVG, 24×24 base, monochrome for overlay coloring):
Generate ALL icons listed in i18n translations (PWR_SKT_1, PWR_SKT_2, LAN_RJ45_1, CCTV_DOME, ALM_PIR, etc.) - approximately 40 unique electrical symbols in clean technical line style. These are rendered as overlay markers on plans.

**System Badges** (optional, can use text):
- 8 system icons (POWER, LAN, WIFI, CCTV, ALARM, IPVD, AV, GEN) - simple 16×16 monochrome symbols

**Quality Note**: Electrical element SVGs must be precise, recognizable at small sizes, and match European electrical drawing conventions (IEC 60617 standard where applicable). Avoid overly detailed American symbols.