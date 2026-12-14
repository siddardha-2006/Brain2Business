# Agent Memory — Brain to Business (B2B)

> **Purpose:** Shared persistent context, non-negotiable guardrails, architectural decisions, and open rule placeholders for any agent or developer working on the **Brain to Business (B2B)** Event Puzzle Platform.
> **Source of Truth:** [README.md](../README.md)
> **Project Status:** Initial product specification (pre-implementation; no application code exists yet).

---

## 1. Project Identity & Core Concept

- **Name:** Brain to Business (`B2B`)
- **Type:** Multi-stage, team-based puzzle event platform.
- **Stack:** MERN (`MongoDB` + `Mongoose 9`, `Express 5`, `React 19` + `Vite 8` + `React Router 7`, `Node.js 26 LTS`) + `GSAP 3.15` (`@gsap/react`) + `Axios`.
- **Two Role-Based Areas:**
  1. **Admin Panel:** Event, team, question, media, and leaderboard management.
  2. **Team Panel:** Private team workspace with sequential difficulty-based puzzle stages (`Easy` → `Medium` → `Hard` → `Bonus`).

---

## 2. Hard Invariants (Never Violate)

1. **Server-Side Authority:** Never trust client-supplied `teamId`, scores, stage statuses, or completion flags. Derive team identity strictly from the authenticated JWT/session on the backend.
2. **Cross-Team Data Isolation:** A team must *never* see another team's score, answers, credentials, or progress—neither in UI nor via URL manipulation, query parameters, or API payloads.
3. **Secret & Validation Privacy:**
   - Never store plaintext passwords in MongoDB (hash with `bcrypt`).
   - Never return `passwordHash` in any API response.
   - Never send `Question.answerConfig` (correct answers or validation secrets) to team-facing endpoints or frontend state.
4. **Sequential Stage Enforcement:**
   - Stage 1 (`easy`) is available after login when the event is active.
   - Stage 2 (`medium`) unlocks *only* after backend-confirmed completion of Stage 1.
   - Stage 3 (`hard`) unlocks *only* after backend-confirmed completion of Stage 2.
   - `bonus` stage unlocks *only* after backend-confirmed completion of all three main stages (`easy`, `medium`, `hard`).
   - Teams *can* navigate freely between questions *within* their currently unlocked stage, but cannot jump ahead to a locked stage.
5. **Do Not Invent Unfinalized Rules:** Scoring, answer-validation logic, attempt limits, completion definitions, hints, timers, penalties, tie-breakers, leaderboard visibility policy, manual admin overrides, and event lifecycle states are **explicitly deferred**. Build them as modular services/configs—never hard-code assumptions.
6. **GSAP & UX Discipline:**
   - Use `gsap.context()` inside React effects with proper cleanup/revert.
   - Prefer `transform` and `opacity`; respect `prefers-reduced-motion`.
   - Never treat animation state as proof of stage completion—always rely on server-confirmed state.
   - Animations must never block essential interactions or puzzle solving.
7. **Media & URL Safety:**
   - Support direct HTTPS image URLs and Google Drive share links (validate and normalize Drive links server-side).
   - Reject unsafe protocols (`javascript:`, `data:`, etc.).
   - Provide fallback image / error state and accessible `alt` text.
8. **Environment Hygiene:** Never commit `.env` files, real secrets, DB credentials, or default production credentials. Always provide `.env.example`.

---

## 3. Deferred / Pending Event Rules (Do Not Hard-Code)

Mark these areas clearly as **Pending Event Rules** in code and UI until finalized by the organizer:

| # | Domain | Open Questions | Design Impact |
|---|---|---|---|
| 1 | **Scoring** | Points per question, partial credit, negative marking, stage bonuses | Isolate in `leaderboardService.js` / scoring module |
| 2 | **Answer Validation** | Exact text, case sensitivity, alternatives, numeric tolerance, MCQ, or custom | Isolate in `answerValidationService.js`; keep `Question.answerConfig` generic `Object` |
| 3 | **Attempts** | Unlimited vs. limited attempts per question | Do not lock `Submission` unique index to `(teamId, questionId)` prematurely |
| 4 | **Stage Completion** | All questions correct vs. all attempted vs. threshold | Isolate in `stageProgressService.js` |
| 5 | **Hints** | Existence and score impact | Reserve extensibility on `Question` and `Submission` |
| 6 | **Time Limits** | Per-question, per-stage, or overall event timer | Keep `EventSettings` extensible |
| 7 | **Penalties** | Wrong answers, hints, timeouts, repeated attempts | Handled inside scoring service |
| 8 | **Tie-Breakers** | Submission time, accuracy, completion time, etc. | Handled inside `leaderboardService.js` |
| 9 | **Leaderboard Visibility** | Admin-only vs. public vs. team-visible | Default to **Admin-only** until specified; keep team view isolated |
| 10 | **Admin Controls** | Manual stage unlock, progress reset, score adjustment | Keep admin override hooks decoupled in `stageProgressService.js` |
| 11 | **Event Lifecycle** | Registration, start, pause, resume, end behavior | Use `EventSettings.isActive` (and extensible status) |
| 12 | **Bonus Stage** | Question count, eligibility, scoring rules | Keep `bonus` stage logic configurable |

---

## 4. Technical Decisions & Conventions (Baseline from README)

- **Team Post-Login UI Decision:** Immediately after Team login, redirect directly into the active unlocked stage showing **only** the 3×3 (9-piece) interlocking SVG jigsaw puzzle (`JigsawBoard`). No navbar, dashboard cards, score counters, or progress bars are displayed; clicking any piece opens a focused question modal with direct 1–9 piece switching. Stages always render 9 slots (inactive placeholders if `<9` questions are published).
- **Styling:** Plain CSS (`styles/global.css` + `styles/themes.css`) with CSS custom properties for stage theming.
- **State Management:** React `Context API` (e.g., `AuthContext.jsx`) or another lightweight store for auth/session state.
- **Auth Transport & Deployment:** Prefer `HttpOnly`, `Secure` cookies with explicit CORS (`CLIENT_URL`, `credentials: true`) and short-lived JWTs. For cross-domain **Vercel + Render** hosting, use `app.set("trust proxy", 1)` on Express, `sameSite: "none"` + `secure: true` in production (`sameSite: "lax"` in local HTTP dev), and `vercel.json` SPA rewrites.
- **Runtime Pinning:** Pin Node 26 LTS (`"engines": { "node": ">=26.0.0 <27.0.0" }`) so local, Render, and Vercel runtimes stay aligned.
- **Account Deletion:** Prefer soft deactivation (`isActive: false`) over hard deletion for teams so event/submission records remain intact.
- **Question Lifecycle:** `draft` | `published` | `archived` — teams only see `published` questions in unlocked stages.
- **File Uploads:** `multer` is **not** required for v1; only add if direct image uploads are requested later.

---

## 5. Communication & Hand-off Protocol Between Agents

- **Before implementing a module:** Check [requirements.md](./requirements.md) for acceptance criteria and [architecture.md](./architecture.md) for exact endpoints, models, and service boundaries.
- **Before designing UI or animations:** Check [uiux.md](./uiux.md) for stage themes, B2B SVG logo rules, component hierarchy, and GSAP constraints.
- **Before modifying routes or access checks:** Check [information.md](./information.md) for the route map and data-visibility matrix.
- **When blocked by an unfinalized rule:** Implement a clean, documented placeholder or strategy pattern in the corresponding service (`answerValidationService.js`, `stageProgressService.js`, `leaderboardService.js`), label it `Pending Event Rules`, and do **not** invent arbitrary scoring/penalty numbers as final business logic.
- **Update this file** whenever a pending rule is finalized, a styling system is chosen, or a major architectural decision is locked in.
