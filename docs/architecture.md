# Architecture Specification — Brain to Business (B2B)

> **Source of Truth:** [README.md](../README.md)
> **Architecture Style:** Decoupled MERN SPA + REST API with server-authoritative progression and modular rule services.

---

## 1. High-Level System Topology

```text
+-----------------------------------+        HTTPS / JSON (+ Cookies / JWT)       +-----------------------------------+
|         Frontend (SPA)            | ------------------------------------------> |          Backend (API)            |
|  React.js + Vite + React Router   |                                             |     Node.js + Express.js          |
|  GSAP + Axios + Context API       | <------------------------------------------ |  Middleware -> Controllers ->       |
|  Hosted on Vercel / Netlify       |     Sanitized DTOs (No Secrets/Answers)     |  Modular Services -> Mongoose       |
+-----------------------------------+                                             +-----------------+-----------------+
                                                                                                    |
                                                                                                    v
                                                                                  +-----------------------------------+
                                                                                  |        MongoDB / Atlas            |
                                                                                  |  Admin, Team, Question,           |
                                                                                  |  TeamProgress, Submission,        |
                                                                                  |  EventSettings                    |
                                                                                  +-----------------------------------+
```

### Architectural Principles
1. **Strict Client/Server Trust Boundary:** The React frontend handles presentation, GSAP animations, and route guards for UX, while Express middleware and services enforce authentication, RBAC (`admin` vs. `team`), stage unlocking, answer validation, and scoring.
2. **Modular Rule Services:** Pending event rules (scoring, validation, completion criteria, tie-breakers) live exclusively inside `server/services/` so route handlers and schemas do not need structural rewrites when rules are finalized.
3. **Zero Secret Leakage:** Projections/DTOs explicitly omit `passwordHash` and `Question.answerConfig` on team-facing responses.

---

## 2. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend Core** | React 19 (`^19.3.1`) + Vite 8 (`^8.4.2`) | Component UI and fast build/dev tooling |
| **Routing** | React Router v7 (`^7.18.7`) | Public, Admin, and Team route trees + `ProtectedRoute` guards |
| **State** | React Context API (`AuthContext.jsx`) | Auth session and user/team role state |
| **HTTP Client** | Axios (`^1.22.0`, `services/api.js`) | Centralized API client (`withCredentials: true`) |
| **Animation** | GSAP (`^3.15.1`) + `@gsap/react` (`^2.1.2`) | Timelines, `useGSAP` / `gsap.context()`, stage transitions, unlock reveals |
| **Styling** | CSS Modules, plain CSS, or Tailwind CSS v4 (`^4.3.5`) | Pick **one** consistently across the frontend |
| **Backend Core** | Node.js 26 LTS + Express 5 (`^5.3.0`) | REST API server under `/api` (native async error handling) |
| **Database** | MongoDB + Mongoose 9 (`^9.13.4`) | Document persistence and schema validation |
| **Security** | JWT (`^9.0.3`) + `bcrypt` (`^6.0.0`) + `cors` + `express-rate-limit` (`^8.7.6`) + `zod` (`^4.6.7`) | Password hashing, cookie auth, validation, rate limiting |
| **Media (Deferred)** | `multer` (optional, future only) | Direct uploads only if HTTPS/Drive links prove insufficient later |

---

## 3. Repository & Folder Structure

### 3.1 Frontend (`src/`)
```text
src/
├── assets/
│   ├── logo/                   # Custom B2B SVG logo (full + icon-only)
│   └── images/
├── components/
│   ├── common/                 # Button, Modal, Loader, ProtectedRoute
│   ├── branding/               # B2BLogo
│   ├── team/                   # TeamHeader, TeamScore, StageCard, StageProgress, QuestionViewer
│   └── admin/                  # AdminSidebar, TeamForm, TeamTable, QuestionForm, QuestionTable, LeaderboardTable
├── context/
│   └── AuthContext.jsx
├── layouts/
│   ├── AdminLayout.jsx
│   └── TeamLayout.jsx
├── pages/
│   ├── LandingPage.jsx
│   ├── admin/                  # AdminLogin, AdminDashboard, TeamsPage, QuestionsPage, LeaderboardPage
│   └── team/                   # TeamLogin, TeamDashboard, EasyStage, MediumStage, HardStage, BonusStage
├── services/
│   └── api.js
├── hooks/
├── styles/                     # global.css, themes.css
├── utils/
└── App.jsx
```

### 3.2 Backend (`server/`)
```text
server/
├── config/
│   └── db.js                   # MongoDB connection setup
├── controllers/
│   ├── authController.js
│   ├── teamController.js
│   ├── questionController.js
│   ├── progressController.js
│   └── leaderboardController.js
├── middleware/
│   ├── authenticate.js         # Verify JWT / cookie session -> attach user/role
│   ├── authorizeRole.js        # Enforce "admin" or "team" role
│   ├── validateRequest.js      # Input & URL sanitization/validation
│   └── errorHandler.js         # Centralized safe error responses
├── models/
│   ├── Admin.js
│   ├── Team.js
│   ├── Question.js
│   ├── TeamProgress.js
│   ├── Submission.js
│   └── EventSettings.js
├── routes/
│   ├── authRoutes.js
│   ├── adminRoutes.js
│   └── teamRoutes.js
├── services/
│   ├── stageProgressService.js     # Stage lock/unlock & completion rules
│   ├── answerValidationService.js  # Modular answer checking against answerConfig
│   └── leaderboardService.js       # Score aggregation & ranking rules
├── utils/                      # URL/Drive link normalizer, logger, etc.
├── app.js
└── server.js
```

---

## 4. Data Models (Initial Mongoose Schemas)

> **Note:** Treat these as baseline schemas designed for extensibility when Section 17 rules are finalized.

### 4.1 `Admin`
```js
{
  username: String,       // unique
  passwordHash: String,   // bcrypt hash; never returned
  role: "admin",
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 4.2 `Team`
```js
{
  name: String,
  members: [String],
  logoUrl: String,        // validated HTTPS or normalized Drive URL
  username: String,       // unique
  passwordHash: String,   // bcrypt hash; never returned
  isActive: Boolean,      // false = soft-deactivated
  createdAt: Date,
  updatedAt: Date
}
```

### 4.3 `Question`
```js
{
  title: String,          // optional internal title
  questionText: String,
  stage: "easy" | "medium" | "hard" | "bonus",
  imageUrl: String,       // optional
  imageAlt: String,       // accessible alt text
  order: Number,          // ordering within stage
  answerType: String,     // e.g. text, mcq, numeric (pending finalization)
  answerConfig: Object,   // SERVER-PRIVATE validation config; strip from team DTOs
  status: "draft" | "published" | "archived",
  createdAt: Date,
  updatedAt: Date
}
```

### 4.4 `TeamProgress`
```js
{
  teamId: ObjectId,       // ref Team
  stageStatus: {
    easy: "locked" | "available" | "completed",
    medium: "locked" | "available" | "completed",
    hard: "locked" | "available" | "completed",
    bonus: "locked" | "available" | "completed"
  },
  completedQuestionIds: [ObjectId],
  totalScore: Number,
  updatedAt: Date
}
```

### 4.5 `Submission`
```js
{
  teamId: ObjectId,
  questionId: ObjectId,
  submittedAnswer: Object,
  isCorrect: Boolean,
  awardedScore: Number,
  submittedAt: Date
}
```
*Design caution:* Do not enforce a unique index on `(teamId, questionId)` until attempt-limit rules (single vs. multiple attempts) are finalized.

### 4.6 `EventSettings` (Recommended)
```js
{
  eventName: "Brain to Business",
  isActive: Boolean,
  stageOrder: ["easy", "medium", "hard", "bonus"],
  updatedAt: Date
}
```

---

## 5. REST API Contract (`/api`)

### 5.0 Health Check
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Render deployment health check (`200 OK`) |

### 5.1 Authentication (`/api/auth`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/admin/login` | Public | Authenticate admin; issue session/cookie |
| `POST` | `/api/auth/team/login` | Public | Authenticate team; issue session/cookie |
| `POST` | `/api/auth/logout` | Authenticated | Clear session/cookie |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated account & role |

### 5.2 Admin — Teams (`/api/admin/teams`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/admin/teams` | Admin | Create team (hash password server-side) |
| `GET` | `/api/admin/teams` | Admin | List all teams (no `passwordHash`) |
| `GET` | `/api/admin/teams/:id` | Admin | Get single team details |
| `PATCH` | `/api/admin/teams/:id` | Admin | Update team info or active status |
| `DELETE` | `/api/admin/teams/:id` | Admin | Deactivate (preferred) or remove team |
| `POST` | `/api/admin/teams/:id/reset-password` | Admin | Securely reset team password |

### 5.3 Admin — Questions (`/api/admin/questions`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/admin/questions` | Admin | Create question |
| `GET` | `/api/admin/questions` | Admin | List and filter questions |
| `GET` | `/api/admin/questions/:id` | Admin | Get full question details (admin view) |
| `PATCH` | `/api/admin/questions/:id` | Admin | Update question, order, or publish status |
| `DELETE` | `/api/admin/questions/:id` | Admin | Archive (or delete) question |

### 5.4 Admin — Leaderboard & Progress
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/admin/leaderboard` | Admin | Full leaderboard across all teams |
| `GET` | `/api/admin/teams/:id/progress` | Admin | Inspect one team's progress and score |

### 5.5 Team — Profile, Stages & Puzzles (`/api/team`)
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/team/me` | Team | Own team profile only (from token) |
| `GET` | `/api/team/progress` | Team | Own `stageStatus`, `completedQuestionIds`, `totalScore` |
| `GET` | `/api/team/stages/:stage/questions` | Team | Published questions for `:stage` **if unlocked for this team** |
| `GET` | `/api/team/questions/:id` | Team | Single published question **if its stage is unlocked** (no `answerConfig`) |
| `POST` | `/api/team/questions/:id/submit` | Team | Submit answer; validated & scored server-side |
| `GET` | `/api/team/score` | Team | Own score only |

---

## 6. Request Lifecycle & Security Controls

1. **Proxy & Cross-Origin Setup (Render + Vercel):**
   - Configure `app.set("trust proxy", 1)` in Express so `req.secure` and `express-rate-limit` v8 read Render's load-balancer headers accurately.
   - Configure `cors({ origin: process.env.CLIENT_URL, credentials: true })` and Axios `withCredentials: true`.
   - Deploy `vercel.json` SPA rewrites (`/(.*)` → `/index.html`) for React Router deep links.
2. **Auth Flow:** `authenticate` verifies JWT (in production across Vercel ↔ Render: `httpOnly: true`, `secure: true`, `sameSite: "none"`; in local dev: `sameSite: "lax"`) and confirms `isActive === true`.
3. **Role Flow:** `authorizeRole("admin")` or `authorizeRole("team")` blocks cross-role access with HTTP `403`.
4. **Stage Guard Flow (Team Requests):**
   - Extract `teamId` from `req.user` (never `req.body` or `req.params`).
   - Check `EventSettings.isActive` and `TeamProgress.stageStatus[stage]`.
   - Reject `locked` stage reads or submissions with HTTP `403`.
5. **Answer Submission Flow:**
   - Verify question exists, is `published`, and belongs to an unlocked stage.
   - Delegate validation to `answerValidationService.js`.
   - Persist `Submission`, update `TeamProgress` via `stageProgressService.js`, evaluate stage completion and next-stage unlock (`easy` → `medium` → `hard`; `easy && medium && hard` → `bonus`).
   - Return sanitized feedback (pending finalized rules).
6. **Hardening & Express 5 Notes:** Express 5 forwards rejected async route promises to `errorHandler.js` automatically. Rate-limit `/api/auth/*/login` and `/api/team/questions/:id/submit`; sanitize inputs with Zod v4; enforce strict URL protocol allowlists (`https:` / normalized Drive) on `logoUrl` and `imageUrl`; log admin mutations and submissions without secrets.
