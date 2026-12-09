import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Flame,
  Target,
  ClipboardCheck,
  Mic,
  FileText,
  Code2,
  Briefcase,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { apiRequest } from '../../lib/api';
import {
  Card,
  Badge,
  StatCard,
  ProgressBar,
  Skeleton,
  EmptyState,
  Button,
} from '../../components/ui/Primitives';

interface DashboardPayload {
  user: { fullName: string; email: string; aiConsentGranted: boolean };
  profile: { targetRole?: string; targetCompanies?: string[]; preparationLevel?: string } | null;
  readiness: {
    overallScore: number | null;
    evaluatedWeightPercent: number;
    components: Record<
      string,
      { score: number | null; weight: number; status: 'available' | 'not_assessed'; evidenceCount: number }
    >;
    recommendations: string[];
  };
  metrics: {
    overallReadiness: number | null;
    evaluatedWeightPercent: number;
    technicalScore: number | null;
    aptitudeScore: number | null;
    mockInterviewScore: number | null;
    communicationScore: number | null;
    codingScore: number | null;
    resumeScore: number | null;
    streakDays: number;
    longestStreakDays: number;
    dailyGoalMinutes: number;
    todayMinutes: number;
    completedLessonsCount: number;
    assessmentsCompleted: number;
    interviewsCompleted: number;
  };
  performanceTrend: Array<{ date: string; score: number; subject: string }>;
  readinessSeries: Array<{ date: string; score: number }>;
  recommendedActivities: Array<{ title: string; href: string; category: string }>;
  recentActivities: Array<{ id: string; type: string; title: string; detail: string; timestamp: string }>;
  savedJobs: Array<{
    applicationId: string;
    status: string;
    job: { _id: string; title: string; company: string; location: string; workMode: string };
  }>;
  roadmapSummary: { targetRole: string; totalTasks: number; completedTasks: number } | null;
}

export function StudentDashboard() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<DashboardPayload>('/student/dashboard')
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-72 lg:col-span-8" />
          <Skeleton className="h-72 lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <EmptyState
        icon={<Award className="h-6 w-6" />}
        title="Unable to load dashboard"
        description="Please refresh to reconnect to the IncuX CareerForge API."
      />
    );
  }

  const m = data.metrics;
  const dailyPct = Math.min(100, Math.round((m.todayMinutes / Math.max(1, m.dailyGoalMinutes)) * 100));
  const fmtScore = (val: number | null) => (val !== null ? `${val}%` : 'Not assessed');

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="relative overflow-hidden border-indigo-500/25 bg-gradient-to-br from-indigo-600/10 via-transparent to-violet-600/10 p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="indigo">
                <Sparkles className="h-3 w-3" /> {data.profile?.targetRole || 'Software Engineer'} Track
              </Badge>
              <Badge variant="violet" className="capitalize">
                {data.profile?.preparationLevel || 'beginner'} level
              </Badge>
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              Welcome back, {data.user.fullName.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {m.overallReadiness !== null
                ? `Your current Job Readiness indicator is ${m.overallReadiness}% across ${m.evaluatedWeightPercent}% of weighted pillars.`
                : 'Complete your first assessment, coding challenge, or resume check to establish your Job Readiness baseline.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/assessments">
              <Button size="sm">
                Start AI Assessment <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link to="/interviews">
              <Button variant="outline" size="sm">
                Mock Interview
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Primary KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Job Readiness Score"
          value={fmtScore(m.overallReadiness)}
          subtitle={
            m.evaluatedWeightPercent > 0
              ? `${m.evaluatedWeightPercent}% weight evaluated`
              : 'Preparation indicator'
          }
          icon={<Award className="h-5 w-5" />}
          accent="indigo"
        />
        <StatCard
          title="Learning Streak"
          value={`${m.streakDays} day${m.streakDays === 1 ? '' : 's'}`}
          subtitle={`Best streak: ${m.longestStreakDays} days`}
          icon={<Flame className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          title="Technical & Aptitude"
          value={fmtScore(m.technicalScore)}
          subtitle={`Aptitude: ${fmtScore(m.aptitudeScore)}`}
          icon={<ClipboardCheck className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          title="Interview & Resume"
          value={fmtScore(m.mockInterviewScore)}
          subtitle={`Resume: ${fmtScore(m.resumeScore)}`}
          icon={<Mic className="h-5 w-5" />}
          accent="violet"
        />
      </div>

      {/* Charts + Daily Goal & Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Assessment Performance Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real score trajectory from your completed assessment attempts
              </p>
            </div>
            <Link to="/assessments" className="text-xs font-semibold text-indigo-500 hover:text-indigo-400">
              View all
            </Link>
          </div>

          {data.performanceTrend.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.performanceTrend}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B1120',
                      borderColor: '#1E293B',
                      borderRadius: '12px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#6366F1"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={<ClipboardCheck className="h-5 w-5" />}
              title="No assessment history yet"
              description="Complete an assessment in the AI Assessment Center to visualize your performance curve."
              action={
                <Link to="/assessments">
                  <Button size="sm">Take Diagnostic</Button>
                </Link>
              }
            />
          )}
        </Card>

        <div className="space-y-6 lg:col-span-4">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Daily Learning Goal</h2>
              <Clock className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="mt-2 text-2xl font-display font-bold text-slate-900 dark:text-white">
              {m.todayMinutes} <span className="text-sm font-normal text-slate-500">/ {m.dailyGoalMinutes} min</span>
            </p>
            <ProgressBar value={dailyPct} className="mt-3" />
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {m.completedLessonsCount} lessons completed overall · {m.assessmentsCompleted} assessments
            </p>
            {data.roadmapSummary && (
              <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2.5 text-xs dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">
                  Roadmap: {data.roadmapSummary.completedTasks}/{data.roadmapSummary.totalTasks} tasks
                </span>
                <Link to="/roadmap" className="font-semibold text-indigo-500 hover:text-indigo-400">
                  Open
                </Link>
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Skill Readiness Pillars</h2>
              <Link to="/readiness" className="text-xs font-semibold text-indigo-500">Details</Link>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Technical (25%)', comp: data.readiness.components.technical },
                { label: 'Coding (20%)', comp: data.readiness.components.coding },
                { label: 'Mock Interview (20%)', comp: data.readiness.components.mockInterview },
                { label: 'Aptitude (15%)', comp: data.readiness.components.aptitude },
                { label: 'Communication (10%)', comp: data.readiness.components.communication },
                { label: 'Resume (10%)', comp: data.readiness.components.resume },
              ].map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {item.comp.status === 'available' ? `${item.comp.score}%` : 'Not assessed'}
                    </span>
                  </div>
                  <ProgressBar value={item.comp.score ?? 0} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Recommendations, Recent Activities & Saved Jobs */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <div className="mb-3 flex items-center gap-2">
            <Target className="h-4 w-4 text-indigo-500" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Recommended Next Steps
            </h2>
          </div>
          <div className="space-y-2.5">
            {data.recommendedActivities.map((act) => (
              <Link
                key={act.title}
                to={act.href}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs transition hover:border-indigo-500/40 dark:border-slate-800"
              >
                <div>
                  <span className="font-semibold text-indigo-500">{act.category}</span>
                  <p className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">{act.title}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Recent Activity</h2>
            <Code2 className="h-4 w-4 text-violet-500" />
          </div>
          {data.recentActivities.length > 0 ? (
            <div className="space-y-3">
              {data.recentActivities.map((act) => (
                <div key={act.id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{act.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{act.detail}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No recorded practice events yet. Complete a lesson, quiz, or coding problem to log progress.
            </p>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Tracked Opportunities</h2>
            <Link to="/jobs" className="text-xs font-semibold text-indigo-500">Browse Jobs</Link>
          </div>
          {data.savedJobs.length > 0 ? (
            <div className="space-y-2.5">
              {data.savedJobs.map((item) => (
                <div
                  key={item.applicationId}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3 dark:border-slate-800"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {item.job.title}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {item.job.company} · {item.job.location}
                    </p>
                  </div>
                  <Badge variant="indigo" className="capitalize">
                    {item.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Save or track internships and graduate roles in Job Discovery.
              </p>
              <Link to="/jobs">
                <Button variant="outline" size="sm">
                  <Briefcase className="h-3.5 w-3.5" /> Explore Openings
                </Button>
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
