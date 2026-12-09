# IncuX AI CareerForge — Stakeholder Demonstration Guide

**Presenter Audience:** IncuX AI Leadership, Placement Directors, and Engineering Reviewers  
**Tagline:** *Forge Your Skills. Shape Your Future.*

---

## 1. Pre-Demo Checklist
1. Ensure dependencies are installed and start the stack:
   ```bash
   npm run dev
   ```
2. Verify `http://localhost:5000/api/health` returns `ok: true` and note whether `aiMode` is `gemini` or `local_practice` and `codeExecutionMode` is `judge0` or `simulated_practice` so capabilities are presented accurately.
3. Open `http://localhost:5173` in a clean browser window.

---

## 2. Guided Demonstration Flow (12–15 Minutes)

### Part A — Public Brand & Trust Posture (2 min)
1. **Landing Page (`/`):**
   - Highlight the deep midnight navy & electric indigo/violet visual system, theme toggle (dark/light), and zero fabricated testimonials or fake placement claims.
   - Click through the **Interactive Product Preview** tabs (`Readiness Engine`, `AI Mock Interviewer`, `Coding Arena`, `AI Resume Studio`).
   - Point out the explicit separation between **Student Portal** (`/login`) and **Admin Portal** (`/admin/login`).

### Part B — Student Onboarding & Dashboard (2 min)
1. Navigate to **Student Sign In** (`/login`) and click **Fill Demo Student** (`aarav.sharma@example.edu`).
2. **Student Dashboard (`/dashboard`):**
   - Point out that every metric comes directly from MongoDB records: **Job Readiness Score**, **Learning Streak**, **Assessment Performance Trend** chart, **Skill Readiness Pillars** (showing `"Not assessed"` for untouched pillars instead of `0%`), and **Recommended Next Steps**.

### Part C — Preparation Hub & AI Assessment Center (3 min)
1. **Prep Hub (`/prep`):** Filter by category (`Technical`, `Aptitude`, `Communication`) and difficulty, open a module, view applied code/STAR examples, answer a Concept Check question, and click **Mark Complete** to update the streak.
2. **AI Assessments (`/assessments`):**
   - Generate a 5-question timed assessment.
   - Highlight the active mode badge (`Gemini Generated` vs `Local Practice Mode`) and the AI verification disclaimer.
   - Submit the assessment, inspect topic accuracy breakdown pills and explanations, and demonstrate reopening a past attempt from **Assessment History** via **Review**.

### Part D — Consent-First AI Mock Interview & Resume Studio (3 min)
1. **Mock Interviews (`/interviews`):**
   - Show the **Data Handling & Ethical AI Notice** consent gate (no facial or protected-attribute profiling).
   - Start a 3- or 4-question session, submit a structured STAR/technical answer, view real-time coaching feedback and suggested improved framing, and show past session review/resume.
2. **Resume Studio (`/resume`):**
   - Demonstrate both tabs: **Resume Analyzer & JD Match** (strict PDF/DOCX magic-byte validation + estimated ATS disclaimer) and **Professional Summary Generator**.

### Part E — Coding Arena, Company Prep & Job Discovery (2 min)
1. **Coding Arena (`/coding`):**
   - Show the split-pane Monaco Editor supporting Python, JavaScript, Java, C++, and C.
   - Point out the explicit runner badge (**Live Judge0 Container** vs **Simulated Practice Runner**—never executing arbitrary student code on the API server).
   - Click **Run Tests**, **Submit**, and **AI Hint**.
2. **Company Prep (`/companies`) & Job Discovery (`/jobs`):**
   - Show company tracks with explicit separation between general verified notes and practice prompts (including interactive MCQs).
   - In Job Discovery, highlight skill-match percentages, the source transparency notice (`Admin Verified` vs `External Search`), status tracking, and the **My Applications** notes tab.

### Part F — Placement Administrator Command Center (3 min)
1. Sign out and open `/admin/login`, then click **Fill Demo Admin** (`admin@incux.ai`).
2. **Overview Analytics (`/admin`):** Show cohort KPIs, category bar chart, top skills, and application funnel.
3. **Student Management (`/admin/students`):** Filter by college/department/year and click **Inspect** on a student to show authorized access to assessment attempts, interview reports, coding submissions, lesson streak progress, and job applications.
4. **Content Bank (`/admin/content`) & Jobs (`/admin/jobs`):** Show tabs for Modules & Lessons, Curated Question Bank, and Coding Arena problems, plus verified job publishing/pausing.
5. **Reports & Audit (`/admin/reports`):** Show date-range filtering, CSV/PDF institutional readiness exports, and the security audit log trail.
