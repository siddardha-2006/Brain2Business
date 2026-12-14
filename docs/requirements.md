# Requirements Specification — Brain to Business (B2B)

> **Source of Truth:** [README.md](../README.md)
> **Scope:** Functional, non-functional, security, phased delivery, and acceptance requirements for the B2B Event Puzzle Platform.

---

## 1. Functional Requirements

### 1.1 Public & Authentication
- **FR-AUTH-01:** Provide a public landing page (`/`) presenting the B2B brand and clear entry points for **Admin Login** (`/admin/login`) and **Team Login** (`/team/login`).
- **FR-AUTH-02:** Authenticate Admins (`POST /api/auth/admin/login`) and Teams (`POST /api/auth/team/login`) independently.
- **FR-AUTH-03:** Return generic login error messages that do not reveal whether a username exists.
- **FR-AUTH-04:** Provide authenticated session inspection (`GET /api/auth/me`) and logout (`POST /api/auth/logout`).
- **FR-AUTH-05:** Enforce active account status (`isActive: true`) during authentication and protected requests.

### 1.2 Admin Panel Features
- **FR-ADM-01 (Dashboard):** Display a concise event overview: total registered teams, total questions, questions grouped by stage, stage completion overview, leaderboard preview, and event status (if event controls are enabled).
- **FR-ADM-02 (Team CRUD):** Admins can create teams (`name`, `members[]`, `logoUrl`, `username`, `password`, `isActive`), view team details, edit team metadata, and activate/deactivate teams (preferring deactivation over permanent deletion to preserve records).
- **FR-ADM-03 (Credential Reset):** Admins can reset a team's password via a dedicated secure endpoint (`POST /api/admin/teams/:id/reset-password`).
- **FR-ADM-04 (Question CRUD):** Admins can create, edit, delete/archive, publish, and unpublish questions.
- **FR-ADM-05 (Question Organization):** Admins can assign each question to a stage (`easy`, `medium`, `hard`, `bonus`), set `order` within that stage, and preview the question as a team would see it.
- **FR-ADM-06 (Question Media):** Admins can attach an optional `imageUrl` (direct HTTPS image URL or Google Drive share link) and accessible `imageAlt` text.
- **FR-ADM-07 (Leaderboard & Inspection):** Admins can view the full leaderboard (`/admin/leaderboard`, `GET /api/admin/leaderboard`) and inspect any individual team's detailed progress and score (`GET /api/admin/teams/:id/progress`).
- **FR-ADM-08 (Event Configuration):** Admins can control event activation/stage availability where permitted via `EventSettings`.

### 1.3 Team Panel & Puzzle Progression
- **FR-TEAM-01 (Dashboard):** Logged-in teams see only their own team name, logo, member names, own score, overall stage progress, stage cards (with difficulty labels and status), and a CTA for the currently available stage.
- **FR-TEAM-02 (Data Isolation):** Teams must never see other teams' scores, answers, credentials, or private progress.
- **FR-TEAM-03 (Within-Stage Navigation):** Teams can freely switch between published questions within their currently unlocked stage (`easy`, `medium`, `hard`, or `bonus`).
- **FR-TEAM-04 (Question Display & Submission):** Teams can view question text, optional image (with fallback on load failure), and answer controls matching the configured `answerType`, and submit answers (`POST /api/team/questions/:id/submit`).
- **FR-TEAM-05 (Sequential Stage Locking):**
  - `easy` is available after login when the event is active.
  - `medium` is locked until the backend confirms `easy` completion.
  - `hard` is locked until the backend confirms `medium` completion.
  - `bonus` is locked until the backend confirms completion of `easy`, `medium`, and `hard`.
- **FR-TEAM-06 (Locked State Feedback):** Locked stages must remain inaccessible and display a clear explanation of the prerequisite stage(s).

---

## 2. Non-Functional Requirements

### 2.1 Security
- **NFR-SEC-01:** Hash all passwords with `bcrypt` before saving; never store plaintext passwords or expose `passwordHash` in API responses.
- **NFR-SEC-02:** Use short-lived JWTs or secure sessions; prefer `HttpOnly`, `Secure`, `SameSite` cookies where deployment architecture allows.
- **NFR-SEC-03:** Protect every protected API route with server-side `authenticate` and `authorizeRole` middleware—UI hiding/route guards alone are insufficient.
- **NFR-SEC-04:** Derive `teamId` exclusively from the verified token/session, never from request body/params.
- **NFR-SEC-05:** Validate stage access and answer correctness strictly on the server; never expose `Question.answerConfig` to team clients.
- **NFR-SEC-06:** Validate and sanitize all request inputs; validate image URL protocols and reject `javascript:`, `data:`, and other unsupported schemes.
- **NFR-SEC-07:** Configure explicit CORS (`CLIENT_URL`), HTTPS in production, and rate-limiting on login and answer-submission endpoints.
- **NFR-SEC-08:** Log important admin actions and answer submissions without logging passwords or sensitive tokens.

### 2.2 Responsiveness, Motion & Accessibility
- **NFR-UX-01:** Fully responsive across desktop, tablet, and mobile viewports.
- **NFR-UX-02:** Maintain accessible color contrast across all four difficulty-stage themes (`Easy`, `Medium`, `Hard`, `Bonus`).
- **NFR-UX-03:** Respect `prefers-reduced-motion` for all GSAP animations; animations must not block buttons, inputs, or puzzle solving.
- **NFR-UX-04:** Support keyboard navigation and provide `imageAlt` text and graceful image error fallbacks.

### 2.3 Maintainability & Modularity
- **NFR-ARCH-01:** Encapsulate stage progression (`stageProgressService.js`), answer validation (`answerValidationService.js`), and score/ranking (`leaderboardService.js`) in backend services so pending rules can be plugged in without rewriting routes/controllers.
- **NFR-ARCH-02:** Use one consistent CSS methodology across the React frontend.

---

## 3. Pending / Configurable Rules Matrix

The following 12 areas are **explicitly unfinalized** in `README.md` Section 17 and must remain modular/configurable:

1. **Scoring** (points per question, partial credit, negative marking, stage bonuses)
2. **Answer validation** (exact text, case sensitivity, accepted alternatives, numeric tolerance, MCQ)
3. **Attempts** (unlimited vs. capped attempts per question)
4. **Question/stage completion condition** (all correct vs. all attempted vs. other)
5. **Hints** (availability and score impact)
6. **Time limits** (per-question, per-stage, or global event timer)
7. **Penalties** (wrong answers, hints, timeouts, repeated attempts)
8. **Tie-breakers** (submission time, accuracy, completion time, etc.)
9. **Leaderboard visibility** (admin-only, public, or team-visible)
10. **Admin overrides** (manual stage unlock, progress reset, score adjustment)
11. **Event lifecycle** (registration, start, pause, resume, end behavior)
12. **Bonus stage** (question count, eligibility nuances, scoring)

---

## 4. Phased Implementation Plan

| Phase | Name | Key Deliverables |
|---|---|---|
| **1** | Foundation & Branding | React/Vite + Express scaffolding, MongoDB connection, B2B SVG logo, global design system, landing page, route structure |
| **2** | Authentication & Roles | `Admin` & `Team` models, bcrypt + JWT/cookie auth, `authenticate` & `authorizeRole` middleware, route guards |
| **3** | Admin Management | Team CRUD + deactivation + password reset, Question CRUD + stage/order/publish + Drive/HTTPS image validation & preview |
| **4** | Team Puzzle Experience | Team dashboard, Easy/Medium/Hard/Bonus pages, within-stage question navigation, submission UI, server-side stage prerequisite checks |
| **5** | Progress & Leaderboard | `Submission` & `TeamProgress` persistence, stage completion & unlock logic (incl. Bonus after 1–3), Admin leaderboard, private team score view |
| **6** | Motion & Polish | GSAP timelines & `gsap.context()`, difficulty themes, loading/empty/error/locked states, keyboard nav, mobile QA, `prefers-reduced-motion` |
| **7** | Testing & Deployment | Role/isolation tests, direct URL locked-stage bypass tests, invalid/repeated submissions, broken image URLs, production deploy (Vercel/Netlify + Render/Railway + Atlas) |

---

## 5. Acceptance Criteria (Release Readiness Checklist)

### Admin
- [ ] Admin can log in securely.
- [ ] Admin can add, edit, and deactivate teams.
- [ ] Admin can store team member names and a team logo URL.
- [ ] Admin can add, edit, order, publish, and archive questions.
- [ ] Admin can add question images using supported links (HTTPS / Google Drive).
- [ ] Admin can view the leaderboard and individual team progress.

### Team
- [ ] Each team can log in using its own credentials.
- [ ] Each team sees its own team details and score only.
- [ ] Teams can switch between questions in their currently unlocked stage.
- [ ] Teams cannot access a later stage before completing the preceding stage.
- [ ] Stage access is enforced by the backend, not only by the UI.
- [ ] Stage 2 unlocks after Stage 1 completion.
- [ ] Stage 3 unlocks after Stage 2 completion.
- [ ] Bonus unlocks only after all three main stages are completed.

### Experience & Reliability
- [ ] Each difficulty stage has a distinct, coherent visual theme.
- [ ] GSAP animations are smooth and do not block essential interactions.
- [ ] The site works on desktop and mobile.
- [ ] Loading, empty, locked, and error states are handled.
- [ ] No correct answers, password hashes, or other teams' private data are exposed to team clients.
