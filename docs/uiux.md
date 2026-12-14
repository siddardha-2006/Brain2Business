# UI/UX Specification — Brain to Business (B2B)

> **Source of Truth:** [README.md](../README.md)
> **Design Goal:** A modern, responsive, dark-surface challenge arena—not a generic admin template—with difficulty-responsive stage theming and purposeful GSAP motion.

---

## 1. Brand Identity: Symbolic `B2B` Logo

- **Core Concept:** Compact custom emblem communicating **Brain to Business** with the letters **`B2B`** as the central visual element.
- **Visual Motif:** Subtle brain / neural-network, idea-to-execution, or connected-nodes geometry integrated into the `B2B` mark.
- **Deliverable Variants:**
  1. **Primary Full Logo** (for landing hero, headers, login screens).
  2. **Simplified Icon-Only Mark** (for browser favicon and compact mobile headers).
- **Technical & Aesthetic Rules:**
  - Implement as scalable **SVG** (`src/assets/logo/` + `src/components/branding/B2BLogo.jsx`) so it stays crisp at all resolutions.
  - Must remain legible at small sizes (16×16 / 32×32 favicon and mobile nav).
  - **Avoid** generic business-building or lightbulb stock icons.

---

## 2. Visual Language & Design System

- **Surface & Contrast:** Dark surfaces with controlled gradients, subtle highlights, and high-contrast readable typography (accessible contrast across every stage theme).
- **Consistency:** Choose **one** styling system (`Tailwind CSS`, `CSS Modules`, or plain `CSS`) and apply consistent tokens via `styles/global.css` and `styles/themes.css`.
- **Component Cohesion:** Shared primitives (`Button`, `Modal`, `Loader`, `ProtectedRoute`) and consistent card, badge, and progress-indicator grammar across Admin and Team panels.
- **Explicit Visual States:** Every interactive view must clearly differentiate:
  - `Available` (actionable CTA)
  - `Active` (currently focused stage/question)
  - `Completed` (clear completion badge/indicator)
  - `Locked` (muted/locked treatment + prerequisite explanation)
  - `Loading`, `Empty`, and `Error` states (including broken image fallback).
- **Responsiveness:** Mobile-first / fluid layouts tested across desktop, tablet, and mobile viewports.

---

## 3. Difficulty-Based Stage Themes

Each stage shares the core B2B design system while shifting accent palette, surface depth, and visual intensity (treated as initial design directions that maintain accessible text contrast):

| Stage | Difficulty | Visual Direction | UI Behavior & Atmosphere |
|---|---|---|---|
| **Stage 1** | `Easy` | Monochrome charcoal & crisp white accents | Black-and-white 3D tile grid, throwable `Puzzle 1` heading, 9-piece `?` jigsaw |
| **Stage 2** | `Medium` | Deep ocean & electric blue water theme | Interactive fluid shallow-water canvas waves & splashes, 9-move auto-solving 3D Rubik's Cube, 9 `?` buttons |
| **Stage 3** | `Hard` | Stark jet-black noir & bright white rim highlights | High-stakes challenge atmosphere |
| **Bonus** | `Bonus` | Platinum & luminous pure white contrast | Special unlock reveal and celebratory details |

---

## 4. Key Screen Specifications

### 4.1 Public & Authentication
- **Landing Page (`/`):** Custom B2B logo reveal, event title, concise event intro, subtle animated backdrop, and clear dual entry points (`Team Login`, `Admin Login`).
- **Login Pages (`/team/login`, `/admin/login`):** Clean, focused credential forms, inline validation, generic auth error messages (no username-existence leaks), and loading states on submit.

### 4.2 Team Experience
- **Persistent Team Navbar ([TeamLayout.jsx](file:///c:/Users/ramuk/OneDrive/Videos/Pictures/Desktop/B2B_Event_Platform/client/src/layouts/TeamLayout.jsx)):** Appears across all puzzle stage pages showing team profile (logo, name, `@username`, members), live-updated questions solved counter, current puzzle stage indicator (`Puzzle 1 · Easy`, `Puzzle 2 · Medium`, etc.), unlocked stage pills, and Sign Out.
- **Stage Workspaces (`EasyStage`, `MediumStage`, `HardStage`, `BonusStage`):**
  - `JigsawBoard`: Always renders 9 interlocking puzzle pieces (`01`–`09`), mapping 1-to-1 to the stage's ordered questions (missing slots display as inactive placeholders).
  - Clicking any piece opens a focused `Modal` containing a 1–9 piece switcher (`Prev`/`Next` + numbered tabs) and `QuestionViewer` (prompt, optional image + `imageAlt`, modular answer input, submit button, and server feedback).
  - Locked-stage guard view if accessed prematurely via URL, with a button back to the active unlocked stage.
  - Celebratory unlock modal when the server confirms all 9 pieces are solved and unlocks the next stage.

### 4.3 Admin Panel
- **Admin Layout (`AdminLayout` + `AdminSidebar`):** Responsive sidebar/drawer navigation across Dashboard, Teams, Questions, Leaderboard.
- **Admin Dashboard (`/admin`):** Summary cards (total teams, total questions, questions per stage, stage completion overview, event status) + leaderboard preview.
- **Teams Page (`/admin/teams`):** `TeamTable` + `TeamForm` modal/drawer for create/edit, member tags/list, logo URL preview, active/inactive toggle, password reset trigger, and per-team progress inspection.
- **Questions Page (`/admin/questions`):** `QuestionTable` (filterable by stage/status) + `QuestionForm` (stage, order, title, text, image URL + live team-style preview, `imageAlt`, answer type/config, publish/draft/archive status).
- **Leaderboard Page (`/admin/leaderboard`):** `LeaderboardTable` showing Rank, Team name & logo, Score, Stage progress, and Completion status (noting ranking/tie-break formulas remain configurable).

---

## 5. GSAP Animation & Interaction Plan

### 5.1 Motion Opportunities
- **3D Tiled Gradient Backdrop (`AnimatedBackdrop`):** Stage-themed CSS 3D perspective tile matrix (`z`, `rotationX`, `rotationY`, staggered sine wave), drifting radial gradient aurora orbs, and floating 3D perimeter shapes across Landing, Auth, Stage, and Admin views.
- **Landing Page:** B2B logo reveal, 3D tiled ambient backdrop, staggered entrance of title and login cards.
- **Team Dashboard:** Staggered reveal of team header and stage cards, animated progress indicator fill, subtle hover/focus micro-interactions.
- **Stage Transitions:** Theme color/backdrop transitions, smooth question panel entrance/exit, progress update pulse on completion, gentle shake/feedback on locked-stage click explaining prerequisites.
- **Stage Unlock & Bonus Reveal:** Short celebratory unlock sequence *only* after backend confirmation; distinct premium reveal for Bonus Stage after Stages 1–3 complete.
- **Admin Panel:** Crisp dashboard card reveals, modal/drawer transitions, subtle leaderboard row updates.

### 5.2 Strict GSAP Engineering Rules
1. Use **GSAP timelines** (`gsap.timeline()`) for coordinated sequences.
2. Always wrap React animations in `@gsap/react` (`useGSAP`) or `gsap.context()` inside `useEffect`/`useLayoutEffect` and call `ctx.revert()` on unmount (essential for React 19 StrictMode).
3. Animate GPU-friendly properties (`transform`, `opacity`)—avoid layout-thrashing properties (`width`, `height`, `top`, `left`).
4. Respect `window.matchMedia('(prefers-reduced-motion: reduce)')`—skip or minimize motion when enabled.
5. Never block pointer/keyboard interaction while an entrance animation is running.
6. **Never** use animation completion or local UI state as proof of stage completion; drive unlocks strictly from server state.
