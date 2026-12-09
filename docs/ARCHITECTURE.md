# IncuX AI CareerForge — System Architecture & Folder Structure

## 1. High-Level Architecture

```
+-------------------------------------------------------------------+
|                        Client (React + Vite)                      |
|  TypeScript, Tailwind CSS, shadcn-style UI, Framer Motion,        |
|  Recharts, Monaco Editor, Lucide Icons, Zod Client Validation     |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST JSON (HttpOnly JWT Cookie + CSRF Header)
                                  v
+-------------------------------------------------------------------+
|                     API Gateway / Express.js                      |
|  Helmet, CORS, Rate Limiter, Cookie Parser, Body Size Limits,     |
|  Sanitization, Auth & RBAC Middleware, Zod Request Validation     |
+--------+----------------+-----------------+---------------+-------+
         |                |                 |               |
         v                v                 v               v
+--------------+  +---------------+  +------------+  +--------------+
|  Domain      |  | Deterministic |  | Gemini AI  |  | Isolated     |
|  Services    |  | Readiness &   |  | Orchestr.  |  | Judge0       |
|  (Auth, Hub, |  | Assessment    |  | (JSON      |  | Execution    |
|  Jobs, Admin)|  | Grader        |  | Schema +   |  | Client       |
|              |  |               |  | Timeout +  |  | (Remote API) |
|              |  |               |  | Fallback)  |  |              |
+------+-------+  +-------+-------+  +------------+  +--------------+
       |                  |
       v                  v
+-------------------------------------------------------------------+
|                   MongoDB Atlas / Mongoose ODM                    |
|  18 Indexed Collections, Ownership Scoping, AuditLogs             |
+-------------------------------------------------------------------+
```

## 2. Security & Isolation Boundaries
- **Authentication**: Dual login endpoints (`/api/auth/student/login`, `/api/auth/admin/login`) issuing signed JWTs in `HttpOnly` cookies. Admin registration is disabled on all public routes; admins are provisioned via `server/src/scripts/seed.ts` or CLI.
- **AI Privacy & Consent**: `consentRecords` / student consent flag must be acknowledged before sending interview responses or resume content to Gemini. When `GEMINI_API_KEY` is absent or AI consent is declined, the system runs in **Local Practice Mode** with deterministic local generators/evaluators and clear UI badges.
- **Code Execution Isolation**: Student source code is never executed inside the Node.js process (`eval`, `vm`, `child_process` are strictly prohibited for student submissions). Requests route exclusively to a configured Judge0 instance (`JUDGE0_API_URL`) or, when unconfigured, a clearly labeled **Simulated Practice Runner** using static test-case structural validation & sample trace output.

## 3. Complete Folder Structure

```text
incux-ai-careerforge/
├── package.json                      # Workspace root scripts (dev, build, test)
├── README.md                         # Setup, env, architecture, API & testing guide
├── .env.example                      # Environment template
├── docs/
│   ├── SRS.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_DOCS.md
│   ├── UI_DESIGN_SYSTEM.md
│   ├── IMPLEMENTATION_PLAN.md
│   └── TESTING_STRATEGY.md
├── client/                           # React + TypeScript + Vite Frontend
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── postcss.config.js
│   ├── playwright.config.ts
│   ├── tests/
│   │   ├── unit/                     # Vitest frontend unit tests
│   │   └── e2e/                      # Playwright end-to-end specs
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css                 # Theme tokens (light & dark), typography
│       ├── lib/
│       │   ├── api.ts                # Typed fetch wrapper with credentials & CSRF
│       │   ├── cn.ts
│       │   └── validators.ts         # Shared Zod schemas
│       ├── context/
│       │   ├── AuthContext.tsx
│       │   ├── ThemeContext.tsx
│       │   └── ToastContext.tsx
│       ├── components/
│       │   ├── ui/                   # Reusable design system primitives
│       │   ├── brand/                # Custom SVG IncuX logo & illustrations
│       │   ├── layout/               # AppShell, Sidebar, Topbar, MobileNav
│       │   └── charts/               # Recharts wrappers
│       └── pages/
│           ├── public/               # LandingPage, StudentAuth, AdminLogin, ResetPassword
│           ├── student/              # Onboarding, Dashboard, PrepHub, Assessments,
│           │                         # MockInterview, ResumeStudio, Roadmap,
│           │                         # CodingArena, Companies, Jobs, Mentor, Readiness, Profile
│           └── admin/                # AdminDashboard, AdminStudents, AdminContent,
│                                     # AdminJobs, AdminReports, AdminAudit
└── server/                           # Node.js + Express + TypeScript Backend
    ├── package.json
    ├── tsconfig.json
    ├── vitest.config.ts
    ├── tests/                        # Vitest + Supertest + mongodb-memory-server
    └── src/
        ├── index.ts                  # Server bootstrap & MongoDB connection
        ├── app.ts                    # Express app factory (testable)
        ├── config/
        │   ├── env.ts                # Zod-validated environment configuration
        │   └── db.ts                 # Mongoose connection & memory fallback for dev/test
        ├── models/                   # 18 Mongoose schemas
        ├── middleware/               # auth, rbac, csrf, rateLimit, validate, errorHandler, audit
        ├── services/                 # geminiService, judge0Service, readinessService,
        │                             # resumeParserService, reportService, mailService
        ├── routes/                   # auth, student, admin, prep, assessments,
        │                             # interviews, resumes, roadmap, coding, companies, jobs, mentor
        └── scripts/
            └── seed.ts               # Synthetic curriculum, problems, companies, jobs, demo users
```
