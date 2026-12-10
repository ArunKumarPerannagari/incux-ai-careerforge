# IncuX AI CareerForge
## 🚀 Live Demo

[Visit IncuX AI CareerForge](https://incux-ai-careerforge-client.vercel.app)

**Tagline:** *Forge Your Skills. Shape Your Future.*

IncuX AI CareerForge is a production-oriented, AI-powered Job Readiness and Career Development Platform built for college students, fresh graduates, and placement administration teams. It unifies structured technical, aptitude, and communication preparation, AI-generated assessments, adaptive mock interviews, private resume diagnostics, personalized career roadmaps, an isolated coding arena, company-oriented preparation, verified job discovery, and deterministic Job Readiness Scoring.

---

## Key Capabilities

### Student Workspace
- **Job Readiness Score Engine:** Deterministic weighted indicator across Technical (25%), Coding (20%), Mock Interviews (20%), Aptitude (15%), Communication (10%), and Resume (10%). Unassessed pillars remain transparently labeled as `"Not assessed"` with dynamic weight renormalization rather than being penalized as `0%`.
- **Job Preparation Hub:** 18 structured modules across Technical (Java, Python, C/C++, OOP, DSA, DBMS/SQL, OS, CN, Software Engineering, Web Development, AI Fundamentals), Aptitude (Quantitative, Logical, Verbal, Cryptarithmetic/Puzzles), and Communication (Professional English, Group Discussions, HR/STAR Behavioral) with lessons, code examples, concept checks, and streak tracking.
- **AI Assessment Center:** Generates timed or untimed topic drills via Google Gemini (or **Local Practice Mode** fallback), enforces server-side grading, auto-submits on timer expiration, displays verification notices, and provides full attempt review with topic accuracy breakdowns.
- **AI Mock Interview Platform:** Consent-gated Technical, HR, Behavioral (STAR), Role-Specific, and Company-Oriented interviews with one-by-one prompts, contextual follow-ups, optional Web Speech API voice input, 4-dimension evaluation, improved answer coaching, and resumable/reviewable session history.
- **AI Resume Studio:** Secure in-memory PDF/DOCX parsing (`pdf-parse` + `mammoth`) with strict 5MB cap and magic-byte validation, structure diagnostics, JD keyword comparison, skill gaps, estimated compatibility disclaimer, private history, and a standalone **Professional Summary Generator**.
- **Personalized AI Career Roadmap:** 4-week study plan calibrated to target role, weekly available hours, and readiness skill gaps with interactive task & milestone completion.
- **Coding Arena:** Split-pane Monaco Editor supporting Python, JavaScript, Java, C++, and C, backed by an isolated remote Judge0 client (or clearly labeled non-executing **Simulated Practice Runner** when `JUDGE0_API_URL` is unconfigured), test case inspection, AI hints, and submission history.
- **Company-Oriented Prep & Job Discovery:** Dedicated prep tracks (TCS, Infosys, Wipro, Accenture, Capgemini, Deloitte) with clear separation between general verified guidance and AI practice prompts, plus skill-matched job discovery and application tracking (`saved`, `applied`, `interview_scheduled`, `selected`, `rejected`) with notes.
- **AI Career Mentor:** Context-aware coaching strictly scoped to the authenticated student's own non-confidential progress metrics.

### Placement Administrator Portal (`/admin`)
- **Strict Portal Separation:** Admin accounts authenticate via `/admin/login`; public registration strictly provisions `student` accounts only.
- **Analytics & Cohort Directory:** Live KPIs, category performance charts, cohort search/filtering by college, department, and graduation year, account activation/suspension, and deep-dive student inspection (assessments, authorized interview reports, preparation progress, coding submissions, and job applications).
- **Content & Job Management:** Full CRUD for learning modules, lessons, curated MCQ questions, coding challenges, and verified job listings.
- **Reporting & Audit Trail:** Date-filtered CSV and PDF institutional readiness exports (`GET /api/admin/reports/export`) and access audit logs.

---

## Architecture & Technology Stack

```text
+-------------------------------------------------------------------+
|               Client (React 18 + TypeScript + Vite)               |
|  Tailwind CSS, Framer Motion, Recharts, Monaco Editor, Lucide     |
+---------------------------------+---------------------------------+
                                  | REST JSON (HttpOnly JWT Cookie + CSRF Header)
                                  v
+-------------------------------------------------------------------+
|                Express.js + TypeScript API Server                 |
|  Helmet, CORS, Rate Limiters, Zod Validation, Mongo Sanitization  |
+--------+----------------+-----------------+---------------+-------+
         |                |                 |               |
         v                v                 v               v
+--------------+  +---------------+  +------------+  +--------------+
| Domain       |  | Deterministic |  | Gemini AI  |  | Isolated     |
| Controllers  |  | Readiness &   |  | Service    |  | Judge0       |
| & RBAC       |  | Grader        |  | (Zod JSON) |  | Client       |
+------+-------+  +-------+-------+  +------------+  +--------------+
       |                  |
       v                  v
+-------------------------------------------------------------------+
|                   MongoDB Atlas / Mongoose ODM                    |
|  18 Indexed Collections (mongodb-memory-server fallback in dev)   |
+-------------------------------------------------------------------+
```

- **Frontend:** React 18, TypeScript, Vite 5, Tailwind CSS 3, Framer Motion, Recharts, Monaco Editor (`@monaco-editor/react` + bundled Vite workers), Lucide React
- **Backend:** Node.js, Express.js, TypeScript, Mongoose 8, Zod, Helmet, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `multer`, `pdf-parse`, `mammoth`, `pdfkit`
- **Testing:** Vitest, Supertest, Testing Library, `mongodb-memory-server`, Playwright

---

## Local Setup & Development

1. **Copy environment template:**
   ```bash
   cp .env.example .env
   ```
2. **Install dependencies:**
   ```bash
   npm install
   npm --prefix server install
   npm --prefix client install
   ```
3. **Start API + Vite Client in development mode:**
   ```bash
   npm run dev
   ```
   - **Frontend:** `http://localhost:5173`
   - **Backend Health:** `http://localhost:5000/api/health`
   - On initial boot with an empty database, `server/src/scripts/seed.ts` seeds 18 learning modules, 36 lessons, curated questions, 3 coding problems, 6 company tracks, 3 sample job listings, and demo credentials:
     - **Demo Student:** `aarav.sharma@example.edu` / `StudentForge!2026`
     - **Demo Admin:** `admin@incux.ai` / `AdminForge!2026`

---

## Environment Variables

| Variable | Purpose | Default / Notes |
| --- | --- | --- |
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` |
| `PORT` | Express API port | `5000` |
| `CLIENT_ORIGIN` | Comma-separated allowed CORS origins | `http://localhost:5173` |
| `MONGODB_URI` | MongoDB Atlas URI | Optional in dev (`mongodb-memory-server` fallback); **required** in production |
| `JWT_SECRET` | JWT signing secret (min 16 chars) | Must be rotated in production (`dev-only...` rejected in production) |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `COOKIE_SECRET` | Cookie parser secret (min 16 chars) | Must be rotated in production |
| `GEMINI_API_KEY` | Google Gemini API key | Optional; enables live Gemini generation (otherwise Local Practice Mode) |
| `GEMINI_MODEL` | Gemini model ID | `gemini-2.0-flash` |
| `JUDGE0_API_URL` | Isolated Judge0 API URL | Optional; enables live sandboxed execution (otherwise Simulated Practice Runner) |
| `JUDGE0_API_KEY` | Judge0 auth / RapidAPI key | Optional |
| `SEED_ADMIN_EMAIL` / `PASSWORD` / `NAME` | Initial admin seed credentials | Dev/seed provisioning only |

---

## API Overview

Base URL: `/api` (Protected routes require `HttpOnly` JWT cookie `incux_token` and `X-CSRF-Token` header on state-changing requests.)

- **System:** `GET /api/health`
- **Auth:** `POST /auth/student/register`, `POST /auth/student/login`, `POST /auth/admin/login`, `POST /auth/logout`, `GET /auth/session`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/consent`
- **Student:** `PUT /student/onboarding`, `PUT /student/profile`, `GET /student/dashboard`, `GET /student/readiness`, `POST /student/readiness/recalculate`, `GET /student/notifications`, `PATCH /student/notifications/:id/read`
- **Prep Hub:** `GET /prep/modules`, `GET /prep/modules/:slug`, `POST /prep/lessons/:lessonId/complete`, `GET /prep/companies`
- **Assessments:** `POST /assessments/generate`, `GET /assessments/history`, `GET /assessments/:id`, `POST /assessments/:id/submit`
- **Interviews:** `POST /interviews/start`, `POST /interviews/:id/answer`, `GET /interviews/history`, `GET /interviews/:id`
- **Resumes:** `POST /resumes/analyze`, `POST /resumes/summary`, `GET /resumes/history`, `DELETE /resumes/:id`
- **Roadmap:** `GET /roadmap`, `POST /roadmap/generate`, `PATCH /roadmap/tasks/:taskId`
- **Coding Arena:** `GET /coding/problems`, `GET /coding/problems/:slug`, `POST /coding/problems/:slug/run`, `POST /coding/problems/:slug/submit`, `POST /coding/problems/:slug/hint`
- **Jobs & Mentor:** `GET /jobs`, `GET /jobs/applications`, `POST /jobs/:id/track`, `POST /mentor/chat`
- **Admin:** `GET /admin/analytics`, `GET /admin/students`, `GET /admin/students/:id`, `PATCH /admin/students/:id/status`, CRUD `/admin/content/modules`, `/lessons`, `/questions`, `/coding-problems`, `/admin/jobs`, `GET /admin/reports/export`, `GET /admin/audit-logs`

For full endpoint contracts, see [docs/API_DOCS.md](docs/API_DOCS.md).

---

## Build, Test & Deployment

### Automated Verification
- **Production Build:** `npm run build`
- **Backend & Frontend Unit/Integration Tests (Vitest):** `npm test`
- **Full-Stack Browser E2E (Playwright):**
  ```bash
  PW_USE_WEBSERVER=1 npm run test:e2e
  ```

### Production Deployment Checklist
1. Set `NODE_ENV=production`, a strong random `JWT_SECRET` and `COOKIE_SECRET` (64+ chars), and a production `MONGODB_URI` (MongoDB Atlas).
2. Set `CLIENT_ORIGIN` to the deployed HTTPS frontend URL so `HttpOnly` + `Secure` + `SameSite=Lax` cookies and CORS operate safely.
3. Configure `GEMINI_API_KEY` and an isolated `JUDGE0_API_URL` instance (never execute untrusted student code on the API host).
4. Build both workspaces (`npm run build`), serve `client/dist` via static CDN/reverse proxy (routing `/api/*` to the Express server), and start the API with `npm --prefix server start`.
5. Run `npm --prefix server run seed` once if initial curriculum/admin provisioning is desired, and change the seeded admin password immediately.

---

## Documentation
- [SRS](docs/SRS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema (18 Collections)](docs/DATABASE_SCHEMA.md)
- [API Endpoint Reference](docs/API_DOCS.md)
- [UI Design System & Phased Plan](docs/DESIGN_AND_PLAN.md)
- [Verification & Test Report](docs/TEST_REPORT.md)
- [IncuX AI Demonstration Guide](docs/DEMO_GUIDE.md)
