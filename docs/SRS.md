# IncuX AI CareerForge — Software Requirements Specification (SRS)

**Tagline:** Forge Your Skills. Shape Your Future.

## 1. Purpose & Scope
IncuX AI CareerForge is a production-oriented, AI-powered Job Readiness and Career Development Platform built for college students, fresh graduates, and placement cells/administrators. It integrates structured technical/aptitude/communication preparation, AI-generated assessments, interactive AI mock interviews, resume diagnostics, personalized career roadmaps, an isolated coding arena, company-oriented preparation, job discovery, and deterministic Job Readiness Scoring.

## 2. User Roles & Access Boundaries
- **Student (`student`)**: Registers via public student signup, completes onboarding, accesses personalized dashboard, preparation hub, assessments, mock interviews, resume studio, AI roadmap, coding arena, company prep, job discovery, and AI career mentor. Strictly isolated to own records.
- **Administrator (`admin`)**: Provisioned securely (seed CLI / admin provisioning script, never via public signup). Authenticates via dedicated Admin Login portal (`/admin/login`). Manages students, learning content, question banks, coding challenges, interview prompts, company modules, verified job listings, institutional reports (CSV/PDF), AI usage metrics, and audit logs. Never sees raw passwords, secrets, or tokens.

## 3. Functional Requirements Summary
1. **Public Landing Page**: Branded hero, Get Started / Sign In CTAs, platform features, interactive product preview tabs, How It Works, Student vs. Institution benefits, FAQ, footer. Zero fabricated testimonials, placement stats, or partner claims.
2. **Authentication & Session Security**: Separate Student (`/login`, `/register`, `/forgot-password`, `/reset-password`) and Admin (`/admin/login`) portals. `bcryptjs` password hashing, JWT in `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookies, role-based middleware, CSRF protection, rate limiting, Zod validation.
3. **Student Onboarding**: Collects full name, email, college/university, degree & specialization, graduation year, technical skills, preferred programming languages, target role, target companies, and preparation level.
4. **Student Dashboard**: Dynamic metrics computed from MongoDB records (Overall Job Readiness Score, Technical, Aptitude, Mock Interview, Resume Compatibility, Learning Streak, Daily Goals, Recommended Activities, Upcoming Assessments, Recent Activity, Saved Jobs, Recharts visualizations).
5. **Job Preparation Hub**: Technical (Java, Python, C/C++, OOP, DSA, DBMS/SQL, OS, CN, Software Engineering, Web Dev, AI Fundamentals), Aptitude (Quant, Logical, Verbal, Numerical Puzzles, Cryptarithmetic), Communication (Self-intro, GD, Professional English, HR, Behavioral, STAR). Beginner/Intermediate/Advanced levels with lessons, examples, practice questions, and completion tracking.
6. **AI Assessment Center**: Gemini-powered (with transparent Local Practice Mode fallback when API key absent) assessment generator by subject, topic, difficulty, question count, target role, and timed/untimed mode. Server-side grading, countdown timer + auto-submit, explanations, verification disclaimer, full attempt storage.
7. **AI Mock Interview Platform**: Technical, HR, Behavioral, Role-specific, Company-oriented. Consent gate & data-handling disclosure prior to external AI transmission. One question at a time with dynamic follow-ups, text & optional Web Speech API voice input, structured evaluation (technical accuracy, relevance, clarity, examples), improved answer suggestions, admin visibility with audit trail. No facial/protected-attribute inference.
8. **AI Resume Studio**: PDF/DOCX upload (`multer` memory storage + strict magic-byte/MIME/size checks), text extraction (`pdf-parse` / `mammoth`), deterministic + AI-assisted structure analysis, skill extraction, missing keywords, JD comparison, skill gap analysis, improvement suggestions, professional summary generator, private history, explicit disclaimer on estimated ATS score.
9. **Personalized AI Career Roadmap**: Tailored daily/weekly tasks based on target role, skills, assessment/interview performance, skill gaps, and available hours/week. Milestones, completion tracking, customization/regeneration.
10. **Coding Arena**: Split-pane Monaco Editor supporting Java, Python, C++, C, JavaScript. Isolated Judge0 execution service (with sandboxed Docker/remote Judge0 integration and clearly labeled simulated practice runner fallback when Judge0 endpoint is unconfigured — never running arbitrary student code via backend `eval`/`exec`). Test cases, runtime/memory metrics, submission history, AI hints & solution explanations.
11. **Company-Oriented Preparation**: Modules for Infosys, TCS, Wipro, Accenture, Capgemini, Deloitte. Clear labeling separating verified recruitment info from AI-generated practice material.
12. **Job & Internship Discovery**: Search/filter (title, skill, keyword, location, remote/hybrid/onsite, internship/full-time, experience), AI skill match score, Save/Apply/Interview Scheduled/Selected/Rejected tracker, admin-published & authorized external search links (no scraped/fake listings).
13. **AI Career Mentor**: Context-aware assistant scoped strictly to the authenticated student's own non-confidential progress data.
14. **Job Readiness Score**: Deterministic weighted formula (Technical 25%, Coding 20%, Aptitude 15%, Mock Interviews 20%, Communication 10%, Resume 10%) with dynamic weight renormalization for unavailable components so missing evidence is shown as "Not yet assessed" rather than 0%.
15. **Admin Portal**: Analytics, student search/filters, student deep-dive, account status management, full CRUD content management, job management, CSV/PDF reports, AI usage stats, audit logs.

## 4. Non-Functional Requirements
- **Visual Identity**: Dark navy (`#060A16`), electric indigo (`#4F46E5`), violet (`#7C3AED`), crisp slate surfaces, light & dark themes, Inter / Plus Jakarta Sans, accessible WCAG AA contrast, responsive across desktop/tablet/mobile.
- **Security**: Helmet headers, express-rate-limit, XSS sanitization, strict CORS, MongoDB query sanitization, upload validation, request size limits, audit logging.
- **Reliability & Testing**: Vitest unit/integration tests + Playwright E2E tests.
