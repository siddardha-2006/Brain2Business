# Information Architecture — Brain to Business (B2B)

> **Source of Truth:** [README.md](../README.md)
> **Purpose:** Define the site map, navigation hierarchy, user journeys, data visibility boundaries, media rules, and domain vocabulary.

---

## 1. Site Map & Route Matrix

```text
Public Landing Page (/)
├── Admin Login (/admin/login) ──> Admin Dashboard (/admin)
│                                    ├── Team Management (/admin/teams)
│                                    ├── Question Management (/admin/questions)
│                                    └── Leaderboard (/admin/leaderboard)
│                                    (+ Event Settings / Image previews within admin flows)
└── Team Login (/team/login) ────> Team Dashboard (/team/dashboard)
                                     ├── Stage 1: Easy (/team/stage/easy)
                                     ├── Stage 2: Medium (/team/stage/medium) [Locked initially]
                                     ├── Stage 3: Hard (/team/stage/hard)     [Locked initially]
                                     └── Bonus Stage (/team/stage/bonus)      [Locked initially]
```

| Route | Access Level | Layout | Primary Purpose |
|---|---|---|---|
| `/` | Public | Public | Brand showcase, event overview, Admin/Team login entry |
| `/admin/login` | Public | Public | Admin credential login |
| `/admin` | Admin only | `AdminLayout` | Event metrics, stage overview, leaderboard preview |
| `/admin/teams` | Admin only | `AdminLayout` | Create, edit, activate/deactivate teams, reset passwords |
| `/admin/questions` | Admin only | `AdminLayout` | Create, edit, order, publish/archive questions + image preview |
| `/admin/leaderboard` | Admin only | `AdminLayout` | Full ranked team standings and progress inspection |
| `/team/login` | Public | Public | Team credential login |
| `/team/dashboard` | Team only | `TeamLayout` | Team identity, own score, stage progression map, active CTA |
| `/team/stage/easy` | Team only (unlocked) | `TeamLayout` | Solve Easy stage puzzles |
| `/team/stage/medium` | Team only (unlocked) | `TeamLayout` | Solve Medium stage puzzles (prerequisite: Easy complete) |
| `/team/stage/hard` | Team only (unlocked) | `TeamLayout` | Solve Hard stage puzzles (prerequisite: Medium complete) |
| `/team/stage/bonus` | Team only (unlocked) | `TeamLayout` | Solve Bonus stage puzzles (prerequisite: Easy, Medium & Hard complete) |

---

## 2. Core User Flows

### 2.1 Team Puzzle & Stage Progression Flow
1. **Login:** Team visits `/` → `/team/login` → authenticates with assigned username & password.
2. **Direct Stage Entry:** Immediately after login (and via `/team/dashboard`), the app resolves the team's active unlocked stage and enters `/team/stage/:activeStage` showing **only** the 9-piece (3×3) interlocking jigsaw puzzle—all surrounding chrome disappears.
3. **Piece Switching & Solving:** Team clicks any of the 9 jigsaw pieces to open a focused question modal with a 1–9 piece switcher (`Prev`/`Next` + tabs), inspects text/images, and submits answers.
4. **Server Confirmation & Unlock:** Upon meeting stage completion criteria (confirmed by backend `TeamProgress`), the next stage transitions from `locked` to `available` and presents a focused unlock prompt to enter the next stage's 9-piece jigsaw.
5. **Direct URL Guarding:** If a team manually navigates to `/team/stage/medium` while `medium` is `locked`, both the UI route guard and backend API reject access and guide them back to their active puzzle.
6. **Bonus Unlock:** Only after `easy`, `medium`, and `hard` are all marked `completed` on the server does `bonus` unlock.

### 2.2 Admin Event Management Flow
1. **Setup:** Admin logs in at `/admin/login` → verifies event status on `/admin`.
2. **Authoring Content:** On `/admin/questions`, creates questions, attaches optional HTTPS/Drive images + `imageAlt`, assigns stage (`easy`/`medium`/`hard`/`bonus`) and `order`, previews team rendering, and sets status to `published`.
3. **Onboarding Teams:** On `/admin/teams`, creates team accounts with `name`, `members`, optional `logoUrl`, `username`, and initial `password`.
4. **Live Monitoring:** Monitors `/admin/leaderboard` and inspects individual team progress; deactivates teams or resets passwords if needed.

---

## 3. Data Visibility & Isolation Matrix

| Data Entity / Field | Public (`/`) | Team (Self) | Team (Other Teams) | Admin |
|---|---|---|---|---|
| Event branding & login links | Visible | Visible | N/A | Visible |
| Team `name`, `members`, `logoUrl`, `username` | Hidden | Own only | **Never visible** | All teams |
| Team `passwordHash` | **Never visible** | **Never visible** | **Never visible** | **Never visible** |
| Team `totalScore` & `stageStatus` | Hidden* | Own only | **Never visible** | All teams |
| Leaderboard (all teams ranked) | Hidden* | Hidden* | **Never visible** | Full access |
| `Question` (`title`, `questionText`, `imageUrl`, `imageAlt`, `order`, `answerType`) | Hidden | Published & unlocked stage only | N/A | All statuses & stages |
| `Question.answerConfig` (answers / secrets) | **Never visible** | **Never visible** | **Never visible** | Server / Admin authoring only |
| `Submission` history | Hidden | Own feedback per rules | **Never visible** | Inspectable |

*\*Leaderboard visibility to teams/public is listed in `README.md` Section 17 as a pending rule; default to Admin-only until explicitly changed.*

---

## 4. Image & Media Information Rules

Supported sources for **Question Images** and **Team Logos**:
1. **Direct HTTPS Image URL** (e.g., `https://...`).
2. **Google Drive Share Link** (must be publicly viewable; normalized on the server into an embeddable image URL when supported, or flagged to the admin if unreliable).

**Mandatory Safeguards:**
- Reject unsafe URL schemes (`javascript:`, `data:`, non-HTTPS where disallowed).
- Do not assume a file-extension suffix guarantees a valid/safe image.
- Always pair question images with descriptive `imageAlt` text.
- Render a graceful fallback image or error banner when an image fails to load.

---

## 5. Domain Glossary

| Term | Definition |
|---|---|
| **B2B** | *Brain to Business* — the multi-stage team puzzle event and brand identity. |
| **Stage** | Difficulty tier of puzzles: `easy` (Stage 1), `medium` (Stage 2), `hard` (Stage 3), or `bonus` (Bonus Stage). |
| **Stage Status** | Per-team server state for each stage: `locked`, `available`, or `completed`. |
| **Question Status** | Authoring lifecycle state: `draft` (hidden from teams), `published` (visible when stage unlocked), `archived` (retired). |
| **Within-Stage Navigation** | Moving freely among questions inside an already-unlocked stage (allowed). |
| **Stage Progression** | Advancing from one stage to the next (strictly gated by server-confirmed completion). |
| **Pending Event Rules** | Scoring, validation, attempts, hints, timers, penalties, tie-breakers, and lifecycle rules awaiting final organizer specification. |
