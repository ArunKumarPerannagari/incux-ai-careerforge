import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Code2,
  FileText,
  Mic,
  Award,
  CheckCircle2,
  ChevronDown,
  Shield,
  Sparkles,
  Sun,
  Moon,
  GraduationCap,
  Building2,
} from 'lucide-react';
import { IncuXLogo, HeroBlueprintIllustration } from '../../components/brand/IncuXLogo';
import { Button, Card, Badge } from '../../components/ui/Primitives';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

const PREVIEW_TABS = [
  {
    id: 'readiness',
    label: 'Readiness Engine',
    title: 'Deterministic Multi-Signal Readiness Scoring',
    description:
      'Combines technical assessments (25%), coding performance (20%), mock interviews (20%), aptitude (15%), communication (10%), and resume compatibility (10%). Unassessed categories remain transparently marked rather than scored as zero.',
    highlights: ['Dynamic weight renormalization', 'Historical score trajectory', 'Actionable next-step targets'],
  },
  {
    id: 'interview',
    label: 'AI Mock Interviewer',
    title: 'Adaptive Technical, HR & Behavioral Practice',
    description:
      'Presents one question at a time, generates context-aware follow-ups, evaluates technical accuracy and clarity, and suggests improved STAR-method responses after explicit AI consent.',
    highlights: ['Text or optional voice input', 'Per-question feedback & rewrites', 'Zero facial/trait profiling'],
  },
  {
    id: 'coding',
    label: 'Coding Arena',
    title: 'Split-Pane Monaco Workspace & Isolated Runner',
    description:
      'Practice DSA in Python, JavaScript, Java, C++, and C with constraints, visible & hidden test cases, AI hints, and isolated Judge0 container support.',
    highlights: ['5-language Monaco editor', 'Submission & runtime history', 'Never runs student code on backend'],
  },
  {
    id: 'resume',
    label: 'AI Resume Studio',
    title: 'Private PDF/DOCX Parsing & JD Keyword Alignment',
    description:
      'Extracts resume structure, detects missing job-description keywords, highlights skill gaps, and drafts tailored professional summaries with clear estimation disclaimers.',
    highlights: ['Strict PDF/DOCX validation', 'Side-by-side JD comparison', 'Private student document storage'],
  },
];

const FAQS = [
  {
    q: 'How is the Job Readiness Score calculated?',
    a: 'It uses deterministic backend weighting across Technical Assessments (25%), Coding Arena (20%), Mock Interviews (20%), Aptitude (15%), Communication (10%), and Resume Compatibility (10%). Components you have not attempted yet are marked "Not yet assessed" and excluded from the denominator until completed.',
  },
  {
    q: 'What happens if a Gemini API key or Judge0 server is not configured?',
    a: 'IncuX AI CareerForge cleanly enters clearly labeled Local Practice Mode and Simulated Practice Runner mode using curated question banks, deterministic evaluators, and non-executing structural checks so every workflow remains testable locally.',
  },
  {
    q: 'How is student privacy protected during AI Mock Interviews and Resume checks?',
    a: 'Students must review our data-handling disclosure and grant explicit consent before responses are routed to external AI services. We never infer personality or employability from facial expressions or protected characteristics.',
  },
  {
    q: 'Can students register as administrators?',
    a: 'No. Public registration strictly creates student accounts. Administrator accounts are provisioned securely by the institution and authenticate through the dedicated Admin Portal.',
  },
];

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [activePreview, setActivePreview] = useState(PREVIEW_TABS[0].id);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const preview = PREVIEW_TABS.find((t) => t.id === activePreview) || PREVIEW_TABS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#050814] dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#050814]/85">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <IncuXLogo size={34} />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
            <a href="#features" className="hover:text-indigo-500 transition">Features</a>
            <a href="#preview" className="hover:text-indigo-500 transition">Product Preview</a>
            <a href="#how-it-works" className="hover:text-indigo-500 transition">How It Works</a>
            <a href="#faq" className="hover:text-indigo-500 transition">FAQ</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>
            {user ? (
              <Link to={user.role === 'admin' ? '/admin' : '/dashboard'}>
                <Button size="sm">Open Workspace</Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline-block">
                  <Button variant="ghost" size="sm">Sign In</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">
                    Get Started <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-grid-pattern">
        <div className="pointer-events-none absolute inset-x-0 -top-40 -z-0 mx-auto h-96 max-w-3xl rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 space-y-6"
          >
            <Badge variant="indigo" className="px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Job Readiness Platform
            </Badge>
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Forge Your Skills.{' '}
              <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-400 bg-clip-text text-transparent">
                Shape Your Future.
              </span>
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              IncuX AI CareerForge unifies structured technical & aptitude preparation, Gemini-assisted assessments, mock interviews, resume diagnostics, coding practice, and transparent career readiness tracking in one disciplined workspace.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/register">
                <Button size="lg">
                  Get Started Free <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg">
                  Student Sign In
                </Button>
              </Link>
              <Link to="/admin/login">
                <Button variant="ghost" size="lg">
                  Admin Portal
                </Button>
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Role-isolated Student & Admin Portals
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-indigo-500" /> Consent-first AI Privacy Controls
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="rounded-3xl border border-indigo-500/20 bg-slate-900/5 p-2 shadow-glow dark:bg-slate-900/40">
              <HeroBlueprintIllustration />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Platform Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="violet">Platform Capabilities</Badge>
          <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">
            Everything required to move from campus learning to offer-ready
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            Every module writes directly to your unified student profile and readiness engine—no fragmented spreadsheets or disconnected prep tools.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: <BookOpen className="h-5 w-5" />, title: 'Structured Prep Hub', desc: 'Beginner, intermediate, and advanced tracks across Java, Python, C/C++, DSA, DBMS, OS, CN, Aptitude, and STAR communication.' },
            { icon: <ClipboardCheck className="h-5 w-5" />, title: 'AI Assessment Engine', desc: 'Generate timed or untimed topic drills, auto-submit on expiry, grade server-side, and review detailed explanations.' },
            { icon: <Mic className="h-5 w-5" />, title: 'AI Mock Interviews', desc: 'One-by-one technical, HR, and behavioral questions with follow-ups, optional voice input, and answer improvement coaching.' },
            { icon: <FileText className="h-5 w-5" />, title: 'AI Resume Studio', desc: 'Upload PDF/DOCX resumes privately for structure checks, skill extraction, JD comparison, and estimated compatibility insights.' },
            { icon: <Code2 className="h-5 w-5" />, title: 'Isolated Coding Arena', desc: 'Monaco split-pane IDE supporting 5 languages, test case verification, AI hints, and isolated Judge0 execution.' },
            { icon: <Award className="h-5 w-5" />, title: 'Readiness & Job Tracker', desc: 'Deterministic multi-pillar readiness score paired with company prep tracks, skill-matched jobs, and application status tracking.' },
          ].map((feat) => (
            <Card key={feat.title} className="group transition hover:-translate-y-0.5 hover:border-indigo-500/40">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                {feat.icon}
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">{feat.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{feat.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Interactive Product Preview */}
      <section id="preview" className="border-y border-slate-200 bg-white/60 py-20 dark:border-slate-800/80 dark:bg-[#090E1E]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <Badge variant="indigo">Interactive Preview</Badge>
              <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-white">
                Explore the core CareerForge engines
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {PREVIEW_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePreview(tab.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    activePreview === tab.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <Card className="mt-8 grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <Badge variant="violet">{preview.label}</Badge>
              <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{preview.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                {preview.description}
              </p>
              <ul className="space-y-2 pt-2">
                {preview.highlights.map((h) => (
                  <li key={h} className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-slate-100 dark:border-slate-800 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 text-xs text-slate-400">
                <span className="font-mono">incux-engine://{preview.id}</span>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-400">Live Architecture</span>
              </div>
              <div className="mt-4 space-y-3 font-mono text-xs">
                <div className="rounded-lg bg-slate-900 p-3 text-indigo-300">
                  status: verified_pipeline
                </div>
                <div className="rounded-lg bg-slate-900 p-3 text-slate-300">
                  ownership: strict_jwt_http_only_cookie
                </div>
                <div className="rounded-lg bg-slate-900 p-3 text-violet-300">
                  scoring: deterministic_backend_logic
                </div>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <Badge variant="indigo">Workflow</Badge>
          <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-white">How It Works</h2>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: '01', title: 'Create Profile & Goals', desc: 'Share your degree, target role, languages, and target companies during onboarding.' },
            { step: '02', title: 'Learn & Diagnose Gaps', desc: 'Study curated modules and take AI-assisted assessments to establish verified baselines.' },
            { step: '03', title: 'Practice Interviews & Code', desc: 'Complete mock interviews, Coding Arena challenges, and Resume Studio diagnostics.' },
            { step: '04', title: 'Track Readiness & Apply', desc: 'Follow your personalized weekly roadmap and apply to skill-matched opportunities.' },
          ].map((item) => (
            <Card key={item.step} className="relative overflow-hidden">
              <span className="font-display text-3xl font-extrabold text-indigo-500/25">{item.step}</span>
              <h3 className="mt-2 font-display text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{item.desc}</p>
            </Card>
          ))}
        </div>

        {/* Benefits for Students and Institutions */}
        <div className="mt-16 grid gap-6 lg:grid-cols-2">
          <Card className="border-indigo-500/25 p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                <GraduationCap className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">For Students & Fresh Graduates</h3>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" /> Personalized weekly roadmaps grounded in real assessment and coding signals.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" /> Instant feedback on technical accuracy, answer clarity, and resume structure.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" /> Clear distinction between practice material and verified recruitment info.</li>
            </ul>
          </Card>

          <Card className="border-violet-500/25 p-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                <Building2 className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">For Placement Cells & Institutions</h3>
            </div>
            <ul className="mt-5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" /> Dedicated role-protected Admin Portal with cohort filters by college, department, and year.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" /> Manage curated modules, question banks, company tracks, and verified job postings.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" /> Export CSV & PDF readiness reports with built-in access audit trails.</li>
            </ul>
          </Card>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <Badge variant="violet">FAQ</Badge>
          <h2 className="mt-3 font-display text-3xl font-bold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
        </div>
        <div className="mt-8 space-y-3">
          {FAQS.map((item, idx) => (
            <Card key={item.q} className="p-0 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-slate-900 dark:text-white"
              >
                <span>{item.q}</span>
                <ChevronDown className={`h-4 w-4 text-slate-400 transition ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && (
                <div className="border-t border-slate-200 px-5 py-3.5 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  {item.a}
                </div>
              )}
            </Card>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-10 dark:border-slate-800/80 dark:bg-[#090E1E]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <IncuXLogo size={28} />
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Forge Your Skills. Shape Your Future.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
            <Link to="/login" className="hover:text-indigo-500">Student Login</Link>
            <Link to="/register" className="hover:text-indigo-500">Student Registration</Link>
            <Link to="/admin/login" className="hover:text-indigo-500">Admin Portal</Link>
            <Link to="/forgot-password" className="hover:text-indigo-500">Reset Password</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
