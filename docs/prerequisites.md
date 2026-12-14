# Prerequisites & Environment Setup — Brain to Business (B2B)

> **Source of Truth:** [README.md](../README.md)
> **Last Version Audit:** December 2026 (verified against npm & Render/Vercel platform support).
> **Purpose:** Verified runtime versions, package baselines, environment variables, and Render/Vercel deployment compatibility requirements.

---

## 1. Local & Cloud Runtime Prerequisites

| Requirement | Verified Version / Standard | Render & Vercel Compatibility Notes |
|---|---|---|
| **Node.js** | **v26 LTS** (`26.x`, e.g., `>=26.0.0 <27.0.0`) *(Node 24 LTS also supported; Node 20 is EOL)* | **Vercel** defaults to Node 26. **Render** defaults to Node 24.24.0 unless pinned—explicitly pin `"engines": { "node": ">=26.0.0 <27.0.0" }` in `package.json` (plus `.node-version` / `NODE_VERSION` on Render) so local, Render, and Vercel match. |
| **npm** | Bundled with Node 26 LTS | Use `package-lock.json` for deterministic installs on Render & Vercel. |
| **Git & GitHub** | Current | Never commit `.env`, secrets, or production credentials. |
| **MongoDB** | MongoDB Atlas (or self-hosted MongoDB) | Compatible with Mongoose `9.x`. Configure Atlas network access for Render outbound IPs. |
| **Modern Browser** | Chrome / Edge / Firefox / Safari | Test desktop + mobile viewports, `prefers-reduced-motion`, and cross-origin cookies. |

---

## 2. Verified Current Package Baselines (December 2026)

### 2.1 Frontend (`client/` — Vite + React)
| Package | Verified Stable Version | Notes |
|---|---|---|
| `react` / `react-dom` | `^19.3.1` | Current React 19 release |
| `vite` | `^8.4.2` | Scaffold with `npm create vite@latest` (`create-vite@9.4.0`) |
| `react-router` / `react-router-dom` | `^7.18.7` | React Router v7 (`react-router` is primary; `react-router-dom` re-exports/bridges DOM APIs) |
| `gsap` | `^3.15.1` | Core animation engine |
| `@gsap/react` | `^2.1.2` | Official React hook (`useGSAP`) built around `gsap.context()` for React 19 StrictMode cleanup |
| `axios` | `^1.22.0` | HTTP client (`withCredentials: true` for cookie auth) |
| `tailwindcss` *(if chosen)* | `^4.3.5` | Only if Tailwind is selected as the single styling approach (vs. CSS Modules / plain CSS) |

### 2.2 Backend (`server/` — Node + Express 5)
| Package | Verified Stable Version | Notes |
|---|---|---|
| `express` | `^5.3.0` | Express 5 is current default (native async error rejection handling; Node 18+ required) |
| `mongoose` | `^9.13.4` | Current Mongoose v9 line |
| `jsonwebtoken` | `^9.0.3` | JWT signing & verification |
| `bcrypt` | `^6.0.0` | Native password hashing (`bcryptjs@^3.0.3` is a zero-native-build fallback if needed) |
| `cors` | `^2.8.6` | Explicit trusted origin + `credentials: true` |
| `dotenv` | `^18.0.10` | Environment variable loading |
| `cookie-parser` | `^1.4.7` | Cookie parsing for `HttpOnly` JWT cookies |
| `express-rate-limit` | `^8.7.6` | Rate limiting for login & submission endpoints (requires `trust proxy` on Render) |
| `zod` | `^4.6.7` | Request payload & URL schema validation |
| `multer` | **Not installed initially** | Only add later if direct file uploads are requested |

---

## 3. Environment Variables

Provide `.env.example` files in version control with placeholder values only.

### 3.1 Backend (`server/.env`)
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

### 3.2 Frontend (`client/.env`)
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 4. Render & Vercel Deployment Compatibility Checklist

### 4.1 Vercel (Frontend SPA)
- **Root / Output:** Set project root to `client/` (if monorepo), Build Command `npm run build`, Output Directory `dist`.
- **SPA Routing (`client/vercel.json`):** Required so deep routes (`/team/stage/easy`, `/admin/questions`, etc.) do not return `404` on browser refresh:
  ```json
  {
    "rewrites": [
      { "source": "/(.*)", "destination": "/index.html" }
    ]
  }
  ```
- **Env Vars:** Set `VITE_API_BASE_URL` to `https://<your-render-service>.onrender.com/api`.

### 4.2 Render (Backend API)
- **Proxy Trust:** Render terminates TLS at its load balancer. Express **must** set:
  ```js
  app.set("trust proxy", 1);
  ```
  This is required for `Secure` cookies (`req.secure`) and accurate client IP detection in `express-rate-limit` v8.
- **Node Version Pin:** Add `"engines": { "node": ">=26.0.0 <27.0.0" }` to `server/package.json` (and/or `NODE_VERSION=26` in Render env vars) so Render matches Vercel/local Node 26 LTS.
- **Health Check:** Expose `GET /api/health` returning `200 OK` for Render health checks.
- **Build & Start Commands:** Build `npm install`, Start `node server.js` (or `npm start`), with `Root Directory` set to `server` if monorepo.

### 4.3 Cross-Origin Cookie Auth (Vercel ↔ Render)
- Because `*.vercel.app` and `*.onrender.com` are different domains (cross-site):
  - **Backend cookie options (production):** `{ httpOnly: true, secure: true, sameSite: "none" }` (in local `http://localhost` dev: `{ httpOnly: true, secure: false, sameSite: "lax" }`).
  - **Backend CORS:** `cors({ origin: process.env.CLIENT_URL, credentials: true })` — never use `origin: "*"` with credentials.
  - **Frontend Axios:** `withCredentials: true` on the Axios instance.
  - **Browser caveat:** Some browsers restrict third-party cookies across unrelated domains (`vercel.app` ↔ `onrender.com`). If a custom domain is available later (e.g., `b2b.yourdomain.com` + `api.b2b.yourdomain.com`), cookies become first-party (`sameSite: "lax"`).

---

## 5. Media & Pre-Implementation Decisions

- **Media URLs:** Direct HTTPS image URLs or publicly viewable Google Drive share links (validated/normalized server-side).
- **Pending Choices:**
  1. Confirm single frontend styling system (`Tailwind CSS v4`, `CSS Modules`, or plain `CSS`).
  2. Prepare local dev seed scripts (never ship default production credentials).
  3. Keep the 12 organizer rules in [memory.md](./memory.md) Section 3 clearly marked as `Pending Event Rules`.
