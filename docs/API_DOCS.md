# IncuX AI CareerForge — API Endpoint Documentation

Base URL: `/api`
Authentication: `HttpOnly` JWT Cookie (`incux_token`) + CSRF double-submit token header (`X-CSRF-Token` verified on state-changing requests when cookie auth is active).

## Health & System
- `GET /api/health` — Returns `{ ok, status, database, aiConfigured, judge0Configured }`.

## Authentication (`/api/auth`)
- `POST /api/auth/student/register` — Student signup (`fullName, email, password`). Never accepts `role: 'admin'`.
- `POST /api/auth/student/login` — Student login (`email, password`).
- `POST /api/auth/admin/login` — Admin-only login (`email, password`). Rejects student accounts with `403`.
- `POST /api/auth/logout` — Clears auth cookie & writes audit log.
- `GET /api/auth/me` — Returns current authenticated user, profile, and readiness summary.
- `POST /api/auth/forgot-password` — Generates time-limited password reset token (returns dev preview token in local dev mode only).
- `POST /api/auth/reset-password` — Resets password using valid token.
- `POST /api/auth/consent` — Updates student's AI data-processing consent.

## Student Onboarding, Dashboard & Readiness (`/api/student`)
- `PUT /api/student/onboarding` — Saves onboarding details and marks `onboardingCompleted = true`.
- `PUT /api/student/profile` — Updates student profile, skills, targets, daily goal.
- `GET /api/student/dashboard` — Aggregates real readiness score, streak, recent attempts, interviews, resumes, saved jobs, daily goals, and chart series.
- `GET /api/student/readiness` — Returns latest deterministic readiness score breakdown + historical trend.
- `POST /api/student/readiness/recalculate` — Recomputes and stores a `ReadinessScore` snapshot.
- `GET /api/student/notifications` / `PATCH /api/student/notifications/:id/read`

## Preparation Hub (`/api/prep`)
- `GET /api/prep/modules` — Lists modules filtered by `category`, `level`, `subject`, `search`.
- `GET /api/prep/modules/:slug` — Returns module with lessons and student's completion state.
- `POST /api/prep/lessons/:lessonId/complete` — Marks lesson completed, updates learning streak, recalculates readiness.
- `GET /api/prep/companies` — Lists company prep tracks (Infosys, TCS, Wipro, Accenture, Capgemini, Deloitte) with clear verified vs AI-practice labeling.

## Assessments (`/api/assessments`)
- `POST /api/assessments/generate` — Generates MCQ assessment via Gemini (or Local Practice Mode) + validates structure.
- `GET /api/assessments/history` — Student's past attempts & topic breakdown.
- `GET /api/assessments/:id` — Fetches assessment questions (without leaking `correctIndex` prior to submission).
- `POST /api/assessments/:id/submit` — Server-side grading, stores `AssessmentAttempt`, triggers readiness update.

## AI Mock Interviews (`/api/interviews`)
- `POST /api/interviews/start` — Checks AI consent, starts session, produces first tailored question.
- `POST /api/interviews/:id/answer` — Evaluates answer (technical accuracy, relevance, clarity, examples), suggests improved answer, generates intelligent follow-up or finalizes `InterviewReport`.
- `GET /api/interviews/history` — Lists student's sessions and reports.
- `GET /api/interviews/:id` — Retrieves full session transcript & report.

## AI Resume Studio (`/api/resumes`)
- `POST /api/resumes/analyze` — Multipart PDF/DOCX upload (`max 5MB`), validates magic bytes, extracts text, runs structure/skill/JD/ATS estimate analysis.
- `GET /api/resumes/history` — Student's private resume analyses.
- `POST /api/resumes/summary` — Generates tailored professional summary.
- `DELETE /api/resumes/:id` — Deletes owned resume record.

## Personalized Career Roadmap (`/api/roadmap`)
- `GET /api/roadmap` — Fetches active roadmap.
- `POST /api/roadmap/generate` — Generates or regenerates roadmap using student skills, gaps, and weekly hours.
- `PATCH /api/roadmap/tasks/:taskId` — Toggles task completion and milestone status.

## Coding Arena (`/api/coding`)
- `GET /api/coding/problems` — Lists problems filtered by topic & difficulty with user solve state.
- `GET /api/coding/problems/:slug` — Problem details, examples, starter code, visible test cases, past submissions.
- `POST /api/coding/problems/:slug/run` — Executes against visible test cases via Judge0 (or clearly labeled Simulated Practice Runner).
- `POST /api/coding/problems/:slug/submit` — Evaluates all test cases, stores `CodingSubmission`, updates coding readiness component.
- `POST /api/coding/problems/:slug/hint` — Returns AI hint or solution explanation.

## Job & Internship Discovery (`/api/jobs`)
- `GET /api/jobs` — Search & filters (`q`, `location`, `workMode`, `employmentType`, `experienceLevel`), enriched with deterministic/AI skill match score and current user application status.
- `POST /api/jobs/:id/track` — Creates/updates `JobApplication` status (`saved`, `applied`, `interview_scheduled`, `selected`, `rejected`).
- `GET /api/jobs/applications` — Student's tracked applications.

## AI Career Mentor (`/api/mentor`)
- `POST /api/mentor/chat` — Context-aware mentoring scoped strictly to authenticated student's progress summary.

## Admin Portal (`/api/admin`) — Requires `role === 'admin'`
- `GET /api/admin/analytics` — Platform KPIs, trends, AI usage stats, application stats.
- `GET /api/admin/students` — Search & filter by college, department, graduation year.
- `GET /api/admin/students/:id` — Deep-dive profile, progress, attempts, authorized interview reports, readiness breakdown.
- `PATCH /api/admin/students/:id/status` — Activate/suspend account (logged to `AuditLog`).
- `GET / POST / PUT / DELETE /api/admin/content/modules`, `/lessons`, `/questions`, `/coding-problems`
- `GET / POST / PUT / DELETE /api/admin/jobs`
- `GET /api/admin/reports/export` — CSV or PDF institutional/student readiness report.
- `GET /api/admin/audit-logs` — Paginated audit log viewer.
