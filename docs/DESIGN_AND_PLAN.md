# IncuX AI CareerForge — UI Design System, Phased Plan & Testing Strategy

## 1. Visual Identity & Design Tokens
- **Brand**: IncuX AI CareerForge — *Forge Your Skills. Shape Your Future.*
- **Logo**: Custom geometric anvil/spark monogram SVG combining an ascending forge spark inside a faceted hexagonal shield.
- **Color Palette**:
  - **Dark Mode (Default SaaS Workspace)**:
    - Canvas: `#060A16` (Deep Midnight Navy)
    - Surface 1: `#0B1120` (Elevated Navy)
    - Surface 2: `#11192E` (Card / Panel)
    - Border: `rgba(148, 163, 184, 0.14)`
    - Primary Accent: `#4F46E5` (Electric Indigo) -> `#6366F1`
    - Secondary Accent: `#7C3AED` (Vibrant Violet) -> `#8B5CF6`
    - Success: `#10B981`, Warning: `#F59E0B`, Danger: `#EF4444`, Info: `#06B6D4`
    - Text Primary: `#F8FAFC`, Text Muted: `#94A3B8`
  - **Light Mode (Crisp Editorial SaaS)**:
    - Canvas: `#F8FAFC`
    - Surface 1: `#FFFFFF`
    - Surface 2: `#F1F5F9`
    - Border: `#E2E8F0`
    - Text Primary: `#0F172A`, Text Muted: `#475569`
    - Primary Accent: `#4338CA`, Secondary Accent: `#6D28D9`
- **Typography**: `Plus Jakarta Sans` for headings/display (`font-display`) and `Inter` for body/UI (`font-sans`), `JetBrains Mono` for code/metrics (`font-mono`).
- **Component Primitives (`client/src/components/ui/`)**:
  - `Button`, `Card`, `Badge`, `Input`, `Select`, `Textarea`, `Modal`, `Skeleton`, `EmptyState`, `ProgressBar`, `Tabs`, `Tooltip`, `StatCard`, `ToastViewport`.
- **Layout Rules**:
  - Consistent 264px collapsible desktop sidebar + 64px top bar with theme toggle, notifications, readiness pill, and user menu.
  - Responsive drawer navigation on mobile (`<1024px`) with bottom/compact spacing and zero horizontal overflow.

## 2. Phased Implementation Plan
1. **Phase 1**: Monorepo workspace setup, Express + MongoDB + JWT/CSRF security core, seed script, custom design system, Landing Page, Student & Admin Auth, Onboarding, Student Dashboard, Admin Dashboard.
2. **Phase 2**: Preparation Hub (Technical, Aptitude, Communication across 3 levels), Question Bank, AI Assessment Center (timed/untimed, auto-submit, server-side grading, verification notice, history), Progress Reporting.
3. **Phase 3**: Gemini Service (structured JSON validation + Local Practice Mode), AI Mock Interview Platform (consent gate, follow-up questions, optional voice input, evaluation reports, admin visibility), Deterministic Job Readiness Score engine.
4. **Phase 4**: AI Resume Studio (PDF/DOCX extraction, ATS estimate + disclaimer, JD comparison, summary generator), Personalized AI Career Roadmap (daily/weekly tasks, regeneration), AI Career Mentor.
5. **Phase 5**: Coding Arena (Monaco split-pane, Judge0 isolated runner + Simulated Practice fallback, AI hints), Company-Oriented Prep (Infosys, TCS, Wipro, Accenture, Capgemini, Deloitte), Job & Internship Discovery + Application Tracker.
6. **Phase 6**: Security hardening, Admin Content/Job/Audit/CSV+PDF exports, Vitest backend + frontend unit/integration tests, Playwright E2E + responsive visual browser QA, README documentation.

## 3. Testing Strategy
- **Backend (`server/tests/`)**: Vitest + Supertest + `mongodb-memory-server` testing auth boundaries (student cannot register/access admin), deterministic readiness scoring (missing components vs zero), assessment grading, resume validation, coding submission storage, and admin RBAC.
- **Frontend (`client/tests/unit/`)**: Vitest + Testing Library for core UI logic and readiness formatting.
- **End-to-End (`client/tests/e2e/`)**: Playwright running against live Express + Vite stack: landing page, student registration -> onboarding -> dashboard, assessment attempt, coding arena, admin login -> analytics/exports, plus mobile (`375x812`) & tablet (`768x1024`) viewport checks and zero console error assertions.
