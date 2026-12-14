# Brain to Business (B2B)

## Event Puzzle Platform --- MERN Stack Project Specification

A multi-stage, team-based puzzle event platform for **Brain to
Business**. The application has two role-based areas: an **Admin Panel**
for managing the event and a **Team Panel** where registered teams solve
puzzles, progress through difficulty-based stages, and view their own
scores.

> **Project status:** Initial product specification. The detailed
> scoring rules, answer-validation rules, timers, hints, penalties, and
> event-specific mechanics will be finalized later. Build these as
> configurable modules rather than hard-coding assumptions.

------------------------------------------------------------------------

## 1. Project Goals

Build a visually engaging, responsive event platform that:

-   Represents the event with a distinctive symbolic **B2B** logo.
-   Separates administrator and team experiences.
-   Lets admins manage teams, questions, question images, and the
    leaderboard.
-   Gives each team a secure login and a private team dashboard.
-   Organizes puzzles into three sequential difficulty stages: Easy,
    Medium, and Hard.
-   Prevents teams from jumping ahead to a locked stage.
-   Unlocks a Bonus Stage only after the team completes all three main
    stages.
-   Uses GSAP animations to make transitions and interactions feel
    polished without compromising usability.

## 2. Technology Stack

### Frontend

-   React.js
-   Vite
-   React Router
-   GSAP (GreenSock Animation Platform) for page transitions, reveals,
    micro-interactions, and stage unlock animations
-   Axios for API requests
-   CSS Modules, plain CSS, or Tailwind CSS (choose one styling approach
    and use it consistently)
-   Context API or another lightweight state-management solution for
    authentication and session state

### Backend

-   Node.js
-   Express.js
-   MongoDB
-   Mongoose
-   JWT-based authentication
-   bcrypt for password hashing
-   `multer` only if the project later needs direct image uploads

### Development and deployment

-   Git and GitHub
-   Environment variables using `.env`
-   MongoDB Atlas or a self-hosted MongoDB instance
-   Frontend hosting such as Vercel or Netlify
-   Backend hosting such as Render, Railway, or another
    Node.js-compatible host

Use compatible, currently maintained package versions when
implementation begins.

------------------------------------------------------------------------

## 3. User Roles and Access Control

There are two application roles.

### 3.1 Admin

Admins authenticate through the admin login and can access
event-management features:

-   Create, edit, publish, unpublish, and delete questions.
-   Assign each question to a stage and arrange its order.
-   Add question images using a Google Drive share link or a direct
    HTTPS image URL.
-   Add and manage teams.
-   Store team name, member names, team logo URL, and team login
    credentials.
-   View the event leaderboard and team progress.
-   View individual team details and scores.
-   Control stage availability and event configuration where permitted.

Admin-only API endpoints must be protected by server-side authorization
middleware. Hiding admin controls in the React UI is not sufficient
security.

### 3.2 Team

Each team has its own login credentials and private team workspace.

A logged-in team can:

-   View its own team name, logo, and member details.
-   View only its own score and progress.
-   Open questions that are currently available to that team.
-   Move between questions within the currently unlocked stage, subject
    to the event rules.
-   Submit answers and see the resulting status or feedback supported by
    the finalized rules.
-   See locked stages, with a clear explanation that the preceding stage
    must be completed first.
-   Access the Bonus Stage only after completing all three main stages.

A team must never be able to read another team's score, answers,
credentials, or private progress by changing a URL, request parameter,
or API payload.

------------------------------------------------------------------------

## 4. Application Structure and Navigation

The application should have a public entry page and two protected areas.

``` text
Public Landing Page
    |
    +-- Admin Login ------> Admin Dashboard
    |                         |
    |                         +-- Team Management
    |                         +-- Question Management
    |                         +-- Image / Media Management
    |                         +-- Leaderboard
    |                         +-- Event Settings
    |
    +-- Team Login -------> Team Dashboard
                              |
                              +-- Team Overview
                              +-- Stage 1: Easy
                              +-- Stage 2: Medium (locked initially)
                              +-- Stage 3: Hard (locked initially)
                              +-- Bonus Stage (locked initially)
```

Suggested routes:

  Route                  Access   Purpose
  ---------------------- -------- -----------------------------
  `/`                    Public   Event landing page
  `/admin/login`         Public   Admin authentication
  `/admin`               Admin    Admin dashboard
  `/admin/teams`         Admin    Manage teams
  `/admin/questions`     Admin    Manage questions
  `/admin/leaderboard`   Admin    Full leaderboard
  `/team/login`          Public   Team authentication
  `/team/dashboard`      Team     Team overview and own score
  `/team/stage/easy`     Team     Easy stage
  `/team/stage/medium`   Team     Medium stage
  `/team/stage/hard`     Team     Hard stage
  `/team/stage/bonus`    Team     Bonus stage

Route guards must verify authentication and role. The backend must
independently verify authorization on every protected API request.

------------------------------------------------------------------------

## 5. Visual Identity and UI Direction

### 5.1 B2B symbolic logo

Create a custom, compact emblem that communicates **Brain to Business**
through the text **B2B**.

Suggested design direction:

-   Make the characters `B2B` the central visual element.
-   Integrate a subtle brain/neural-network, idea-to-execution, or
    connected-nodes motif.
-   Keep the logo legible at small sizes, including the browser favicon
    and mobile header.
-   Provide a primary full logo and a simplified icon-only version.
-   Avoid a generic business-building or lightbulb stock icon. The mark
    should be recognizable as the event's identity.

The logo should be implemented as an SVG or another scalable asset so it
remains crisp at different sizes.

### 5.2 Overall visual language

The platform should feel like a modern challenge arena rather than a
generic admin template.

-   Use a strong visual hierarchy and readable typography.
-   Use dark surfaces with controlled gradients, highlights, and accent
    colors.
-   Keep cards, buttons, progress indicators, and question content
    consistent.
-   Use clear visual states for active, completed, available, and locked
    content.
-   Make the interface responsive for desktop, tablet, and mobile.
-   Ensure animations do not obstruct puzzle solving or delay essential
    actions.

### 5.3 Difficulty-based stage themes

Each stage should have its own visual identity while remaining part of
the same B2B design system.

  -----------------------------------------------------------------------
  Stage             Difficulty        Suggested visual  UI behavior
                                      direction         
  ----------------- ----------------- ----------------- -----------------
  Stage 1           Easy              Calm cyan / aqua  Welcoming,
                                      accents, brighter simple, low
                                      surfaces          visual intensity

  Stage 2           Medium            Blue / indigo     More focused,
                                      accents, deeper   progressively
                                      contrast          stronger visual
                                                        emphasis

  Stage 3           Hard              Violet / magenta  High-stakes
                                      or restrained red challenge
                                      accents, darker   atmosphere
                                      surfaces          

  Bonus             Bonus             Gold / amber      Special unlock
                                      accents with a    reveal and
                                      distinctive       celebratory
                                      premium treatment details
  -----------------------------------------------------------------------

These are initial design directions, not fixed brand constraints.
Maintain sufficient contrast and accessible text colors in every theme.

------------------------------------------------------------------------

## 6. Team Experience and Stage Progression

### 6.1 Team dashboard

After successful login, show:

-   Team logo and team name.
-   Member names.
-   Team's own score.
-   Overall progress through the stages.
-   Stage cards with difficulty labels and status.
-   A clear call to action for the currently available stage.

Do not show other teams' scores or private information in the team
dashboard.

### 6.2 Stage 1 --- Easy

-   Available to a team after login, once the event is active.
-   Contains the questions assigned to the Easy stage.
-   Teams can navigate between questions within this stage.
-   Show question text and its optional image.
-   Display answer controls according to the answer format configured
    for that question.
-   Track completion and score on the server.

### 6.3 Stage 2 --- Medium

-   Locked by default.
-   Unlock only when the backend confirms that the team has completed
    Stage 1 under the finalized completion rules.
-   Until unlocked, show a locked state and explain the prerequisite.
-   Once unlocked, allow navigation between Medium-stage questions.
-   Do not allow the team to jump to Stage 3 while Stage 2 remains
    incomplete.

### 6.4 Stage 3 --- Hard

-   Locked until Stage 2 is completed.
-   Uses the Hard-stage visual theme.
-   Allows navigation between questions within the stage.
-   Completion is determined by server-side event rules.

### 6.5 Bonus Stage

-   Locked by default.
-   Unlock only after the team has completed Stages 1, 2, and 3.
-   Display a distinct unlock animation and bonus-stage visual
    treatment.
-   Bonus questions and scoring behavior will be specified later.

### 6.6 Important distinction: question navigation vs stage progression

Teams may switch between questions inside their currently unlocked
stage. They must not be able to manually switch to a later locked stage.

The frontend should visually disable or lock unavailable stages, but the
backend is the authority. Every question fetch and answer submission
must validate that the requested stage is unlocked for the authenticated
team.

A team should not be able to unlock a stage by editing local storage,
React state, a URL, or a request body.

------------------------------------------------------------------------

## 7. Admin Panel Requirements

### 7.1 Admin dashboard

Show a concise event overview, such as:

-   Total registered teams.
-   Total questions.
-   Questions grouped by stage.
-   Stage completion overview.
-   Leaderboard preview.
-   Event status, if event controls are implemented.

### 7.2 Team management

Admins should be able to:

-   Add a team.
-   Edit team information.
-   View team details.
-   Activate or deactivate a team account.
-   Reset team credentials through a secure process.
-   View team progress and score.

Team fields:

  -----------------------------------------------------------------------
  Field                               Description
  ----------------------------------- -----------------------------------
  Team name                           Display name of the team

  Members                             One or more member names

  Team logo URL                       Google Drive share link or direct
                                      HTTPS image URL

  Username                            Unique team login identifier

  Password                            Plain password accepted during
                                      creation, then securely hashed
                                      before storage

  Account status                      Active or inactive
  -----------------------------------------------------------------------

Do not store plaintext passwords in MongoDB. Never return password
hashes in API responses.

### 7.3 Question management

Admins should be able to:

-   Create a question.
-   Edit a question.
-   Delete or archive a question.
-   Assign a question to Easy, Medium, Hard, or Bonus.
-   Set question order within its stage.
-   Add an optional question image.
-   Preview the question as a team would see it.
-   Publish or unpublish a question.

Initial question fields:

  -----------------------------------------------------------------------
  Field                               Description
  ----------------------------------- -----------------------------------
  Title                               Optional internal question title

  Question text                       Main question content

  Stage                               Easy, Medium, Hard, or Bonus

  Image URL                           Optional image URL

  Image alt text                      Accessible description of the image

  Question order                      Position within the stage

  Answer type                         To be finalized

  Correct answer / validation data    To be finalized; must remain
                                      private to the server

  Status                              Draft, published, or archived
  -----------------------------------------------------------------------

The final answer format may be text, multiple choice, numeric, or
another format. Keep answer validation modular until the event rules are
decided.

### 7.4 Question images and team logos

Support the following image sources:

1.  A direct HTTPS image URL.
2.  A Google Drive share link, provided the file is accessible for
    viewing.

Important implementation notes:

-   A Google Drive sharing page URL is not always a direct image URL.
-   Validate and normalize supported Drive links on the server, or ask
    admins to provide a direct image URL when the file cannot be
    embedded reliably.
-   Do not assume every URL ending in an image extension is safe or
    accessible.
-   Validate URL protocols and reject `javascript:`, `data:`, and other
    unsupported schemes.
-   Provide a fallback image or graceful error state when an image
    cannot load.
-   Add descriptive alt text for question images.

Direct uploads can be added later if required; they are not mandatory
for the first version.

### 7.5 Leaderboard

The admin leaderboard should display all teams and their scores.

Potential columns:

-   Rank
-   Team name and logo
-   Score
-   Stage progress
-   Completion status

The exact ranking formula, tie-break rules, and score visibility policy
are intentionally left open until the scoring pattern is finalized.

------------------------------------------------------------------------

## 8. Suggested MongoDB Data Models

These are initial schema proposals. Refine them when the scoring and
answer rules are agreed.

### 8.1 Team

``` js
{
  name: String,
  members: [String],
  logoUrl: String,
  username: String,
  passwordHash: String,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 8.2 Admin

``` js
{
  username: String,
  passwordHash: String,
  role: "admin",
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 8.3 Question

``` js
{
  title: String,
  questionText: String,
  stage: "easy" | "medium" | "hard" | "bonus",
  imageUrl: String,
  imageAlt: String,
  order: Number,
  answerType: String,
  answerConfig: Object,
  status: "draft" | "published" | "archived",
  createdAt: Date,
  updatedAt: Date
}
```

`answerConfig` is a server-private field. Never include correct answers
or validation secrets in team-facing question responses.

### 8.4 TeamProgress

``` js
{
  teamId: ObjectId,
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

### 8.5 Submission

``` js
{
  teamId: ObjectId,
  questionId: ObjectId,
  submittedAnswer: Object,
  isCorrect: Boolean,
  awardedScore: Number,
  submittedAt: Date
}
```

Store only the information required by the finalized rules. Consider
whether multiple attempts are allowed before choosing a unique index or
submission model.

### 8.6 EventSettings (optional but recommended)

``` js
{
  eventName: "Brain to Business",
  isActive: Boolean,
  stageOrder: ["easy", "medium", "hard", "bonus"],
  updatedAt: Date
}
```

Keep stage prerequisites and event activation configurable where
practical. Do not let a client directly modify these settings.

------------------------------------------------------------------------

## 9. Backend API Design

Use REST APIs under a common prefix such as `/api`.

### Authentication

  Method   Endpoint                  Access          Purpose
  -------- ------------------------- --------------- -----------------------------
  POST     `/api/auth/admin/login`   Public          Admin login
  POST     `/api/auth/team/login`    Public          Team login
  POST     `/api/auth/logout`        Authenticated   Logout / clear session
  GET      `/api/auth/me`            Authenticated   Get current account details

### Admin --- teams

  ---------------------------------------------------------------------------------------------
  Method            Endpoint                                Access            Purpose
  ----------------- --------------------------------------- ----------------- -----------------
  POST              `/api/admin/teams`                      Admin             Create team

  GET               `/api/admin/teams`                      Admin             List teams

  GET               `/api/admin/teams/:id`                  Admin             Get team details

  PATCH             `/api/admin/teams/:id`                  Admin             Update team

  DELETE            `/api/admin/teams/:id`                  Admin             Deactivate or
                                                                              remove team

  POST              `/api/admin/teams/:id/reset-password`   Admin             Reset team
                                                                              password
  ---------------------------------------------------------------------------------------------

Prefer deactivation over permanent deletion if event records must be
retained.

### Admin --- questions

  ----------------------------------------------------------------------------------
  Method            Endpoint                     Access            Purpose
  ----------------- ---------------------------- ----------------- -----------------
  POST              `/api/admin/questions`       Admin             Create question

  GET               `/api/admin/questions`       Admin             List and filter
                                                                   questions

  GET               `/api/admin/questions/:id`   Admin             Get question
                                                                   details

  PATCH             `/api/admin/questions/:id`   Admin             Update question

  DELETE            `/api/admin/questions/:id`   Admin             Delete or archive
                                                                   question
  ----------------------------------------------------------------------------------

### Admin --- leaderboard and progress

  ---------------------------------------------------------------------------------------
  Method            Endpoint                          Access            Purpose
  ----------------- --------------------------------- ----------------- -----------------
  GET               `/api/admin/leaderboard`          Admin             Get all teams and
                                                                        scores

  GET               `/api/admin/teams/:id/progress`   Admin             Inspect one
                                                                        team's progress
  ---------------------------------------------------------------------------------------

### Team --- event and puzzles

  -------------------------------------------------------------------------------------------
  Method            Endpoint                              Access            Purpose
  ----------------- ------------------------------------- ----------------- -----------------
  GET               `/api/team/me`                        Team              Get own team
                                                                            profile

  GET               `/api/team/progress`                  Team              Get own stage
                                                                            progress and
                                                                            score

  GET               `/api/team/stages/:stage/questions`   Team              Get questions in
                                                                            an unlocked stage

  GET               `/api/team/questions/:id`             Team              Get one permitted
                                                                            question

  POST              `/api/team/questions/:id/submit`      Team              Submit an answer

  GET               `/api/team/score`                     Team              Get own score
                                                                            only
  -------------------------------------------------------------------------------------------

The exact submission endpoint behavior and response format must be
completed after the scoring rules are defined.

------------------------------------------------------------------------

## 10. Authentication and Security Requirements

Security is essential because teams compete and must not access each
other's information.

-   Hash passwords using bcrypt before storing them.
-   Use short-lived JWT access tokens or a secure session strategy.
-   Prefer `HttpOnly`, `Secure`, and appropriate `SameSite` cookies for
    browser authentication where deployment architecture permits.
-   Configure CORS with explicit trusted frontend origins.
-   Validate and sanitize all incoming request data.
-   Apply authentication and role-based authorization middleware.
-   Derive the team identity from the authenticated session/token, not
    from a client-supplied `teamId`.
-   Never trust client-submitted scores, stage status, or completion
    flags.
-   Validate stage access and answer submissions on the server.
-   Never send correct answers or private answer-validation data to the
    frontend.
-   Rate-limit login and answer-submission endpoints.
-   Use generic login errors that do not reveal whether a username
    exists.
-   Keep secrets and database credentials in environment variables.
-   Use HTTPS in production.
-   Log important admin actions and answer submissions without logging
    passwords or sensitive tokens.

------------------------------------------------------------------------

## 11. GSAP Animation and Interaction Plan

Use GSAP to improve the experience, not to add unnecessary motion.

Suggested animation opportunities:

### Landing page

-   B2B logo reveal.
-   Subtle animated background elements.
-   Smooth entrance of event title and login choices.

### Team dashboard

-   Staggered reveal of team information and stage cards.
-   Animated progress indicators.
-   Smooth hover and focus feedback.

### Stage transitions

-   Stage-specific color and background transitions.
-   Question panel entrance and exit.
-   Subtle progress updates when a question is completed.
-   Locked-stage interaction that communicates the prerequisite without
    allowing navigation.

### Stage unlock

-   A short, celebratory unlock sequence when the backend confirms a
    stage is available.
-   Bonus-stage reveal after all three main stages are completed.

### Admin panel

-   Smooth dashboard card reveals.
-   Modal and drawer transitions.
-   Subtle leaderboard row updates.

Implementation rules:

-   Use GSAP timelines for coordinated sequences.
-   Use `gsap.context()` inside React effects and revert animations
    during cleanup.
-   Avoid animating layout-heavy properties when transforms and opacity
    will work.
-   Respect `prefers-reduced-motion`.
-   Keep buttons and controls usable while animations run.
-   Never use animation state as proof of stage completion; use
    server-confirmed state.

------------------------------------------------------------------------

## 12. Suggested Frontend Component Structure

``` text
src/
├── assets/
│   ├── logo/
│   └── images/
├── components/
│   ├── common/
│   │   ├── Button.jsx
│   │   ├── Modal.jsx
│   │   ├── Loader.jsx
│   │   └── ProtectedRoute.jsx
│   ├── branding/
│   │   └── B2BLogo.jsx
│   ├── team/
│   │   ├── TeamHeader.jsx
│   │   ├── TeamScore.jsx
│   │   ├── StageCard.jsx
│   │   ├── StageProgress.jsx
│   │   └── QuestionViewer.jsx
│   └── admin/
│       ├── AdminSidebar.jsx
│       ├── TeamForm.jsx
│       ├── TeamTable.jsx
│       ├── QuestionForm.jsx
│       ├── QuestionTable.jsx
│       └── LeaderboardTable.jsx
├── context/
│   └── AuthContext.jsx
├── layouts/
│   ├── AdminLayout.jsx
│   └── TeamLayout.jsx
├── pages/
│   ├── LandingPage.jsx
│   ├── admin/
│   │   ├── AdminLogin.jsx
│   │   ├── AdminDashboard.jsx
│   │   ├── TeamsPage.jsx
│   │   ├── QuestionsPage.jsx
│   │   └── LeaderboardPage.jsx
│   └── team/
│       ├── TeamLogin.jsx
│       ├── TeamDashboard.jsx
│       ├── EasyStage.jsx
│       ├── MediumStage.jsx
│       ├── HardStage.jsx
│       └── BonusStage.jsx
├── services/
│   └── api.js
├── hooks/
├── styles/
│   ├── global.css
│   └── themes.css
├── utils/
└── App.jsx
```

The exact structure can evolve, but keep admin, team, shared components,
API services, and animation logic separated.

------------------------------------------------------------------------

## 13. Suggested Backend Folder Structure

``` text
server/
├── config/
│   └── db.js
├── controllers/
│   ├── authController.js
│   ├── teamController.js
│   ├── questionController.js
│   ├── progressController.js
│   └── leaderboardController.js
├── middleware/
│   ├── authenticate.js
│   ├── authorizeRole.js
│   ├── validateRequest.js
│   └── errorHandler.js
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
│   ├── stageProgressService.js
│   ├── answerValidationService.js
│   └── leaderboardService.js
├── utils/
├── app.js
└── server.js
```

Keep stage progression, answer validation, and score calculation in
backend services so that later rule changes do not require rewriting
route handlers.

------------------------------------------------------------------------

## 14. Environment Variables

Example backend `.env`:

``` env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

Example frontend `.env`:

``` env
VITE_API_BASE_URL=http://localhost:5000/api
```

Never commit real `.env` files, secrets, database credentials, or
production tokens to Git. Provide `.env.example` files with placeholder
values.

------------------------------------------------------------------------

## 15. Development Phases

Build the project in small, testable phases.

### Phase 1 --- Foundation and branding

-   Initialize the React/Vite frontend and Express backend.
-   Connect MongoDB.
-   Create the B2B logo and global design system.
-   Build the landing page and responsive layouts.
-   Set up route structure.

### Phase 2 --- Authentication and roles

-   Create admin and team models.
-   Implement secure login.
-   Add authentication and role guards.
-   Verify that teams cannot access admin routes and admins can access
    admin tools.

### Phase 3 --- Admin management

-   Build team creation and editing.
-   Support member names and team logo URLs.
-   Build question creation and editing.
-   Support question images and stage assignment.
-   Add question ordering and publish status.

### Phase 4 --- Team puzzle experience

-   Build the team dashboard.
-   Build Easy, Medium, Hard, and Bonus stage interfaces.
-   Add question navigation within the current unlocked stage.
-   Add question display and answer submission UI.
-   Implement server-side stage prerequisite checks.

### Phase 5 --- Progress and leaderboard

-   Persist submissions and progress.
-   Implement stage completion.
-   Unlock the next stage only after server-confirmed completion.
-   Unlock Bonus only after all three main stages are completed.
-   Build the admin leaderboard and private team score view.

### Phase 6 --- Motion and polish

-   Add GSAP animations.
-   Add difficulty-based themes.
-   Add loading, empty, error, and locked states.
-   Test keyboard navigation, mobile responsiveness, and reduced-motion
    behavior.

### Phase 7 --- Testing and deployment

-   Test role permissions and cross-team data isolation.
-   Test direct URL access to locked stages.
-   Test invalid submissions and repeated requests.
-   Test image URL failures.
-   Deploy frontend and backend.
-   Configure production environment variables, CORS, HTTPS, and
    database access.

------------------------------------------------------------------------

## 16. Acceptance Criteria

The first release is ready for event testing when all of the following
are true:

### Admin

-   [ ] Admin can log in securely.
-   [ ] Admin can add, edit, and deactivate teams.
-   [ ] Admin can store team member names and a team logo URL.
-   [ ] Admin can add, edit, order, publish, and archive questions.
-   [ ] Admin can add question images using supported links.
-   [ ] Admin can view the leaderboard and team progress.

### Team

-   [ ] Each team can log in using its own credentials.
-   [ ] Each team sees its own team details and score only.
-   [ ] Teams can switch between questions in their currently unlocked
    stage.
-   [ ] Teams cannot access a later stage before completing the
    preceding stage.
-   [ ] Stage access is enforced by the backend, not only by the UI.
-   [ ] Stage 2 unlocks after Stage 1 completion.
-   [ ] Stage 3 unlocks after Stage 2 completion.
-   [ ] Bonus unlocks only after all three main stages are completed.

### Experience and reliability

-   [ ] Each difficulty stage has a distinct, coherent visual theme.
-   [ ] GSAP animations are smooth and do not block essential
    interactions.
-   [ ] The site works on desktop and mobile.
-   [ ] Loading, empty, locked, and error states are handled.
-   [ ] No correct answers, password hashes, or other teams' private
    data are exposed to team clients.

------------------------------------------------------------------------

## 17. Rules to Finalize Later

Do not invent or hard-code these event rules before they are provided.

1.  **Scoring:** points per question, partial credit, negative marking,
    and stage bonuses.
2.  **Answer validation:** exact text matching, case sensitivity,
    accepted alternatives, numeric tolerance, or multiple-choice
    behavior.
3.  **Attempts:** unlimited or limited attempts per question.
4.  **Question completion:** whether a stage requires every question to
    be correct, every question to be attempted, or another condition.
5.  **Hints:** whether hints exist and whether they affect score.
6.  **Time limits:** per-question, per-stage, or overall event timer.
7.  **Penalties:** wrong answers, hints, timeouts, or repeated attempts.
8.  **Tie-breakers:** submission time, accuracy, completion time, or
    another rule.
9.  **Leaderboard visibility:** admin-only, public, or visible to teams.
10. **Admin controls:** whether admins can manually unlock stages, reset
    progress, or adjust scores.
11. **Event lifecycle:** registration, start, pause, resume, and end
    behavior.
12. **Bonus stage:** number of questions, eligibility, and scoring.

Design the data model and services so these rules can be introduced
without major architectural changes.

------------------------------------------------------------------------

## 18. Final Build Instruction

Create **Brain to Business (B2B)** as a complete, production-minded MERN
application, not just a static UI mockup.

Prioritize:

1.  Correct role separation and secure authentication.
2.  Reliable admin management of teams, questions, and images.
3.  Strict server-side stage progression and team data isolation.
4.  A polished, difficulty-responsive puzzle experience.
5.  GSAP motion that supports the experience rather than distracting
    from it.
6.  Modular scoring and answer-validation services that can be finalized
    later.

Use realistic seed data for local development, but never ship default
production credentials. Keep the scoring system clearly marked as
**pending event rules** until the organizer supplies the final scoring
pattern.
